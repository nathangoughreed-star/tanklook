// ONE shared parser and matcher for the SWP review/communication exchange contract (R381-R384, PR15 proposal, IMP1).
// Used by scripts/current-sync-lib.mjs, scripts/current-sync.mjs, scripts/dep-watch.mjs and scripts/review-submit.sh (via the CLI at the bottom).
// PURE except the clearly marked git helpers, which take an injected `git` function. No network, no fs.
//
// Marker grammar (one HTML comment on a line of its own, outside code spans, code fences and quote blocks):
//   <!-- swp-exchange v=1 [role=request] job=<job> type=<type> request=<id> seq=<n> binds=<key>:<rev>[,<key>:<rev>...]
//        [report=<repo path>] [supersedes=<request>:<seq>] [timeout=<min>] [attempt=1|2] [landed=<sha>] verdict=<accept|action|info> -->
// A marker without `role` (or role=response) is a RESPONSE and needs a verdict (research replies are always `info`); role=request marks the request itself and never counts.
// Types and header per WORKFLOW 3a (QA-17): research, investigation, plan-review, result-review, verification.
// Request identity = job + type + request id (never the path). `report=` is informational public material only.
// The legacy `<!-- yourarium-review report= revision= implementation= -->` marker is still read, but a legacy marker is never
// proven to be a result review by its shas alone: it is `historical-identified` only when independent packet evidence ties it
// to a result request submitted by review-submit.sh, otherwise `ambiguous` (recorded and surfaced, satisfies no new gate).

export const TYPES = ['research', 'investigation', 'plan-review', 'result-review', 'verification'];
export const BIND_KEYS = {
  research: ['brief'],
  investigation: ['brief', 'baseline'],
  'plan-review': ['plan', 'base'],
  'result-review': ['report', 'impl'],
  verification: ['findings', 'correction', 'of'],
};
const NONSHA = { findings: /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/, of: /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/ }; // identifiers, matched exactly (not revisions)
export const VERDICTS = ['accept', 'action', 'info']; // accept; action = material findings; info (a research reply is always info)
export const DEFAULT_TIMEOUT_MIN = 240;
export const MIN_SHA = 12;
const ATTRS = ['v', 'role', 'job', 'type', 'request', 'seq', 'binds', 'report', 'supersedes', 'timeout', 'attempt', 'landed', 'verdict'];
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const SHA_RE = /^[0-9a-f]{12,40}$/;
const SHA40_RE = /^[0-9a-f]{40}$/; // typed revisions are FULL shas, matched only when equal (3a, QA-R2 R2-03)
const SUP_RE = /^([A-Za-z0-9][A-Za-z0-9._-]{0,63}):([1-9]\d{0,3})$/; // supersedes=<request>:<seq> is the ONLY form
const PATH_RE = /^(?![\\/])(?!.*\.\.)(?![A-Za-z]:)[\w./-]{1,200}$/;

export const requestKey = (job, type, request) => `${job}/${type}/${request}`;
export const shaEq = (a, b) => typeof a === 'string' && SHA40_RE.test(a) && a === b;
export const shaMatch = (a, b) => typeof a === 'string' && typeof b === 'string' && SHA_RE.test(a) && SHA_RE.test(b) && (a.startsWith(b) || b.startsWith(a));

// ---------- text scanning: what a reader can actually see as a reply ----------
/** Lines of a comment/packet body that are NOT inside a code fence, a quote block, an indented code block, and with inline code spans removed. */
export function visibleLines(body) {
  const out = []; let fence = null; // fence = {ch, len} of the OPENING run: only a run of the same character, at least as long, with nothing after it, closes it
  for (const raw of String(body || '').split(/\r?\n/)) {
    if (fence) { const c = raw.match(/^\s*(`{3,}|~{3,})\s*$/); if (c && c[1][0] === fence.ch && c[1].length >= fence.len) fence = null; continue; }
    const f = raw.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (f && !(f[1][0] === '`' && f[2].includes('`'))) { fence = { ch: f[1][0], len: f[1].length }; continue; } // a backtick fence's info string holds no backtick (else it is an inline span)
    if (/^\s*>/.test(raw) || /^( {4}|\t)/.test(raw)) continue;
    out.push(raw.replace(/(`+)[\s\S]*?\1/g, ''));
  }
  return out;
}
const LEGACY_RE = /<!--\s*yourarium-review\s+report=(\S+)\s+revision=(\S+)\s+implementation=(\S+)\s*-->/g;
const LINE_RE = /^\s*<!--\s*swp-exchange\s+([^>]*?)\s*-->\s*$/;

function parseAttrs(s) {
  const a = {}; for (const tok of s.split(/\s+/).filter(Boolean)) {
    const i = tok.indexOf('='); if (i < 1) return { error: `attribute without value: ${tok.slice(0, 40)}` };
    const k = tok.slice(0, i), v = tok.slice(i + 1);
    if (!ATTRS.includes(k)) return { error: `unknown attribute ${k}` };
    if (k in a) return { error: `duplicate attribute ${k}` };
    a[k] = v;
  } return { attrs: a };
}
export function parseBinds(s) {
  const b = {}; for (const part of String(s || '').split(',')) {
    const i = part.indexOf(':'); if (i < 1) return { error: 'bind without key:sha' };
    const k = part.slice(0, i), raw = part.slice(i + 1), v = NONSHA[k] ? raw : raw.toLowerCase();
    if (k in b) return { error: `duplicate bind ${k}` };
    if (NONSHA[k]) { if (!NONSHA[k].test(v)) return { error: `bind ${k} is not a valid identifier` }; b[k] = v; continue; }
    if (!SHA40_RE.test(v)) return { error: `bind ${k} is not a full 40-character hex revision` };
    b[k] = v;
  } return { binds: b };
}
/** Validate and normalise one marker's attributes. -> {ok:true, marker} | {ok:false, reason} */
export function validateMarker(a) {
  if (a.v !== '1') return { ok: false, reason: 'unsupported or missing v (need v=1)' };
  if (a.role === undefined) a = { ...a, role: 'response' }; // WORKFLOW 3a Reply-Marker carries no role: a marker without role is a response
  if (a.role !== 'request' && a.role !== 'response') return { ok: false, reason: 'role must be request or response' };
  if (!TYPES.includes(a.type)) return { ok: false, reason: `unknown type ${a.type}` };
  if (!ID_RE.test(a.job || '')) return { ok: false, reason: 'bad or missing job' };
  if (!ID_RE.test(a.request || '')) return { ok: false, reason: 'bad or missing request id' };
  if (!/^[1-9]\d{0,3}$/.test(a.seq || '')) return { ok: false, reason: 'seq must be a positive integer' };
  if (!a.binds) return { ok: false, reason: 'missing binds' };
  const pb = parseBinds(a.binds); if (pb.error) return { ok: false, reason: pb.error };
  const want = BIND_KEYS[a.type], have = Object.keys(pb.binds);
  const missing = want.filter(k => !have.includes(k)), extra = have.filter(k => !want.includes(k));
  if (missing.length) return { ok: false, reason: `missing bind ${missing.join(',')} for type ${a.type}` };
  if (extra.length) return { ok: false, reason: `extra bind ${extra.join(',')} for type ${a.type}` };
  if (a.report !== undefined && !PATH_RE.test(a.report)) return { ok: false, reason: 'report must be a relative repo path' };
  if (a.timeout !== undefined && !/^\d{1,5}$/.test(a.timeout)) return { ok: false, reason: 'bad timeout' };
  if (a.landed !== undefined && (a.type !== 'result-review' || a.role !== 'request' || !SHA40_RE.test(a.landed))) return { ok: false, reason: 'landed is a request-side alias for result requests only (full 40 hex)' };
  if (a.attempt !== undefined && !/^[12]$/.test(a.attempt)) return { ok: false, reason: 'attempt must be 1 or 2' };
  if (a.attempt !== undefined && a.role !== 'request') return { ok: false, reason: 'attempt is request-side only' };
  if (a.supersedes !== undefined && !SUP_RE.test(a.supersedes)) return { ok: false, reason: 'supersedes must be <request>:<seq>' };
  if (a.supersedes !== undefined) { const [sr, ss] = a.supersedes.split(':'); if (sr === a.request && Number(ss) >= Number(a.seq)) return { ok: false, reason: 'a request can only supersede an earlier seq' }; }
  if (a.role === 'request' && Number(a.seq) > 1 && a.supersedes === undefined) return { ok: false, reason: 'a seq above 1 needs supersedes=<request>:<seq>' };
  if (a.role === 'response') { if (!VERDICTS.includes(a.verdict)) return { ok: false, reason: `a response needs verdict=${VERDICTS.join('|')}` }; if (a.type === 'research' && a.verdict !== 'info') return { ok: false, reason: 'a research reply is always info' }; if (a.supersedes !== undefined || a.timeout !== undefined) return { ok: false, reason: 'request-only attribute on a response' }; }
  else if (a.verdict !== undefined) return { ok: false, reason: 'a request carries no verdict' };
  return { ok: true, marker: { role: a.role, job: a.job, type: a.type, request: a.request, seq: Number(a.seq), binds: pb.binds, key: requestKey(a.job, a.type, a.request),
    report: a.report || null, supersedes: a.supersedes === undefined ? null : a.supersedes, supersedesRef: a.supersedes === undefined ? null : { request: a.supersedes.split(':')[0], seq: Number(a.supersedes.split(':')[1]) },
    timeoutMin: a.timeout === undefined ? DEFAULT_TIMEOUT_MIN : Number(a.timeout), attempt: a.attempt === undefined ? 1 : Number(a.attempt), landed: a.landed ? a.landed.toLowerCase() : null, verdict: a.verdict || null } };
}
/** Parse a PR comment or packet body. -> { legacy:[{report,revision,implementation}], exchange:[marker], malformed:[{reason}] }. Quoted/fenced/inline-code markers are invisible. */
export function parseBody(body) {
  const lines = visibleLines(body), text = lines.join('\n');
  const legacy = [...text.matchAll(LEGACY_RE)].map(m => ({ report: m[1], revision: m[2], implementation: m[3] }));
  // marker VARIANTS (e.g. `<!-- chatgpt-review: report=... -->`, NM1 on 12-11): recorded as historical evidence of a review, never a verdict, never clears a gate
  const variants = [...text.matchAll(/<!--\s*chatgpt-review:?\s+([^>]*?)-->/g)].map(m => ({ report: (/report=(\S+)/.exec(m[1]) || [])[1] || null, raw: m[0].slice(0, 200) }));
  const exchange = [], malformed = [], claims = [], notices = [];
  for (const ln of lines) {
    // reviewer MALFORMED-REQUEST NOTICE `<!-- swp-exchange-malformed job= type= request= seq= reason= -->`: never a reply, never a parse error; from the trusted reviewer it stops the automatic retry
    // Only an OWN-LINE notice with every field present and valid (job, type, request, seq, reason) is a notice; a prose-embedded or incomplete one is ignored (never a signal, never malformed).
    if (/swp-exchange-malformed/.test(ln)) { const n = parseNotice(ln); if (n) notices.push(n); continue; }
    // reviewer CLAIM line `<!-- swp-exchange-claim request=<id> seq=<n> -->` (overlapping runs): recorded, never a reply, never malformed, never a verdict
    const cl = /^\s*<!--\s*swp-exchange-claim\s+([^>]*?)-->\s*$/.exec(ln) || /<!--\s*swp-exchange-claim\b/.exec(ln); if (cl) { claims.push(parseClaim(cl[1] || '')); continue; }
    if (!/swp-exchange(?![-\w])/.test(ln) || !/<!--/.test(ln)) continue;
    const named = { request: (/\brequest=([A-Za-z0-9._-]+)/.exec(ln) || [])[1] || null, job: (/\bjob=([A-Za-z0-9._-]+)/.exec(ln) || [])[1] || null, type: (/\btype=([A-Za-z0-9._-]+)/.exec(ln) || [])[1] || null, seq: (/\bseq=(\d+)/.exec(ln) || [])[1] ? Number((/\bseq=(\d+)/.exec(ln) || [])[1]) : null }; // what a malformed marker NAMES, so a failed reply to a request is recognised
    const m = LINE_RE.exec(ln); if (!m) { malformed.push({ reason: 'swp-exchange marker must be on a line of its own', ...named }); continue; }
    const p = parseAttrs(m[1]); if (p.error) { malformed.push({ reason: p.error, ...named }); continue; }
    const v = validateMarker(p.attrs); if (v.ok) exchange.push(v.marker); else malformed.push({ reason: v.reason, ...named });
  }
  return { legacy, variants, exchange, malformed, claims, notices };
}
function parseNotice(ln) {
  const m = /^\s*<!--\s*swp-exchange-malformed\s+([^>]*?)\s*-->\s*$/.exec(ln); if (!m) return null;
  const a = {}; for (const tok of m[1].split(/\s+/).filter(Boolean)) { const i = tok.indexOf('='); if (i < 1) return null; const k = tok.slice(0, i); if (!['job', 'type', 'request', 'seq', 'reason'].includes(k) || k in a) return null; a[k] = tok.slice(i + 1); }
  if (!ID_RE.test(a.job || '') || !TYPES.includes(a.type) || !ID_RE.test(a.request || '') || !/^[1-9]\d{0,3}$/.test(a.seq || '') || !/^[A-Za-z0-9._:-]{1,120}$/.test(a.reason || '')) return null;
  return { job: a.job, type: a.type, request: a.request, seq: Number(a.seq), reason: a.reason };
}
/** A VALID claim (WORKFLOW 3a lifecycle step 2): `<!-- swp-exchange-claim v=1 job= type= request= seq= binds= -->` on its own line. Anything else (old short form, no binds, extra fields)
 *  is recorded as invalid and never counts as the review-active signal. -> {valid, job,type,request,seq,binds} | {valid:false} */
export function parseClaim(attrText) {
  const p = parseAttrs(String(attrText || '').trim()); if (p.error) return { valid: false };
  const a = p.attrs; if (Object.keys(a).some(k => !['v', 'job', 'type', 'request', 'seq', 'attempt', 'binds'].includes(k))) return { valid: false };
  if (!/^[12]$/.test(a.attempt || '')) return { valid: false }; // attempt=1|2 is REQUIRED: a claim counts only for its own attempt
  const v = validateMarker({ ...a, role: 'request', supersedes: undefined }); if (!v.ok && !/needs supersedes/.test(v.reason)) return { valid: false };
  const m = v.ok ? v.marker : { job: a.job, type: a.type, request: a.request, seq: Number(a.seq), binds: parseBinds(a.binds).binds, attempt: Number(a.attempt) }; if (!m.binds) return { valid: false };
  return { valid: true, job: m.job, type: m.type, request: m.request, seq: m.seq, attempt: Number(a.attempt), binds: m.binds };
}
/** The comment object every consumer uses (current-sync, dep-watch). `markers` stays the legacy-shaped list. */
export function commentFromGithub(c, issue) {
  const p = parseBody(c.body || '');
  return { id: c.id, created: c.created_at, issue, app: c.performed_via_github_app?.slug || null, author: c.user?.login || null, body: c.body || '', claims: p.claims, notices: p.notices, markers: p.legacy, variants: p.variants, exchange: p.exchange, malformed: p.malformed };
}

// ---------- building and printing requests ----------
export function formatMarker(m) {
  const parts = ['swp-exchange', 'v=1', ...(m.role === 'request' ? ['role=request'] : []), `job=${m.job}`, `type=${m.type}`, `request=${m.request}`, `seq=${m.seq}`,
    `binds=${BIND_KEYS[m.type].map(k => `${k}:${m.binds[k]}`).join(',')}`];
  if (m.report) parts.push(`report=${m.report}`);
  if (m.supersedes != null) parts.push(`supersedes=${m.supersedes}`);
  if (m.timeoutMin != null && m.timeoutMin !== DEFAULT_TIMEOUT_MIN && m.role === 'request') parts.push(`timeout=${m.timeoutMin}`);
  if (m.attempt > 1) parts.push(`attempt=${m.attempt}`);
  if (m.landed) parts.push(`landed=${m.landed}`);
  if (m.verdict) parts.push(`verdict=${m.verdict}`);
  return `<!-- ${parts.join(' ')} -->`;
}
/** Build and validate a request marker from plain fields; throws on anything the parser would refuse. */
export function buildRequest({ job, type, request, seq = 1, binds, report, supersedes, timeoutMin, attempt = 1, landed }) {
  const bs = typeof binds === 'string' ? binds : Object.entries(binds || {}).map(([k, v]) => `${k}:${v}`).join(',');
  const line = formatMarker({ role: 'request', job, type, request, seq, binds: Object.fromEntries(bs.split(',').filter(Boolean).map(p => p.split(':')).map(([k, v]) => [k, NONSHA[k] ? v : v.toLowerCase()])), report, supersedes, timeoutMin, attempt, landed });
  const p = parseBody(line); if (p.exchange.length !== 1) throw new Error('invalid request: ' + (p.malformed[0]?.reason || 'unparseable'));
  return { marker: p.exchange[0], line };
}
/** The response a reviewer must write: ONE line of its own, with the verdict filled in. Printed in packets inside a code span, which the parser never reads. */
export function responseTemplate(m) {
  return formatMarker({ ...m, role: 'response', verdict: '<VERDICT>', supersedes: null, landed: null, report: null, attempt: 1 }).replace('verdict=<VERDICT>', `verdict=<${m.type === 'research' ? 'info' : VERDICTS.join('|')}>`);
}

// ---------- matching ----------
export const TRUSTED_APPS = ['chatgpt-codex-connector'];
export const TRUSTED_LOGINS = ['nathangoughreed-star']; // the OWNER account: the connector posts as the owner's own login (QA-17 H1: another user's connector passes an app-slug check)
export const REVIEW_PR = 3;
export const REPO = 'nathangoughreed-star/tanklook';
/** A reply is trusted only on channel (PR #3) + app + AUTHOR. */
export const isTrusted = c => c.issue === REVIEW_PR && TRUSTED_APPS.includes(c.app) && typeof c.author === 'string' && TRUSTED_LOGINS.includes(c.author.toLowerCase());
const trusted = isTrusted;
function bindsOk(req, m, { alias = true } = {}) { // alias=false: EXACT binds (a claim never uses the response-only landed alias)
  for (const k of BIND_KEYS[req.type]) {
    const want = req.binds[k], got = m.binds[k];
    if (NONSHA[k]) { if (want !== got) return `bind ${k} differs`; continue; }
    if (!shaEq(want, got)) {
      if (alias && k === 'impl' && req.landed && shaEq(req.landed, got)) continue; // the ONE alias: the explicit queue-merge sha of the same content
      return `bind ${k} differs`;
    }
  }
  return null;
}
/** Does a trusted RESPONSE marker satisfy this request? Same job + type + request id + seq + every bind, from the trusted app on the designated PR.
 *  req = {job,type,request,seq,binds,landed?}. -> {status:'validated',id,created,verdict} | {status:'response',why,id} (a same-key reply that does not validate) | null.
 *  Replies of another type or request id are invisible here: a reply satisfies ONLY its own type. */
export function matchResponse(comments, req, { since = null } = {}) {
  // since (iso, optional): the FIRST delivery time of this request; a reply that predates it is not an answer to this submission. Unknown stays unchecked (never guessed).
  const t0 = since ? Date.parse(since) : NaN;
  let stale = null;
  for (const c of comments) {
    if (!trusted(c)) continue;
    if (!Number.isNaN(t0) && Date.parse(c.created) < t0) continue;
    for (const m of c.exchange || []) {
      if (m.role !== 'response' || m.job !== req.job || m.type !== req.type || m.request !== req.request) continue;
      const why = m.seq !== req.seq ? `reply is for seq ${m.seq}, request is seq ${req.seq}` : bindsOk(req, m);
      if (!why) return { status: 'validated', id: c.id, created: c.created, verdict: m.verdict };
      const s1 = { status: 'response', why, id: c.id, created: c.created, verdict: m.verdict, otherSeq: m.seq !== req.seq };
      if (!stale || (stale.otherSeq && !s1.otherSeq)) stale = s1; // a same-seq failing reply outranks a reply to another seq
    }
  }
  return stale;
}

// ---------- legacy markers ----------
/** Packet evidence from a legacy review packet file as written by review-submit.sh. -> {file,lane,req,report,revision,implementation,structured,submittedBy} */
export function parseLegacyPacket(file, text, commitSubject, at = null) {
  const t = String(text || '');
  const head = /^# (\S+) review packet \((R\d+[^)]*)\), (\d{4}-\d\d-\d\d)/m.exec(t);
  const report = (/- Report: `([^`]+)`/.exec(t) || [])[1], revision = (/- Report revision \(main\): `([0-9a-f]{7,40})`/.exec(t) || [])[1], implementation = (/- Implementation SHA: `([0-9a-f]{7,40})`/.exec(t) || [])[1];
  return { file, lane: head?.[1] || null, req: head?.[2] || null, report, revision, implementation, structured: !!(head && report && revision && implementation), at, submittedBy: /^Review packet:/.test(commitSubject || '') };
}
const loose = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length >= 8 && b.length >= 8 && (a.startsWith(b) || b.startsWith(a));
/** Amendment 1: a legacy marker is NOT a proven result review because its implementation differs from some base sha. It is `historical-identified` only
 *  when a review-submit.sh packet on the review branch names the same report, revision and implementation; otherwise `ambiguous`. */
export function classifyLegacy(m, legacyPackets) {
  const p = (legacyPackets || []).find(p => p.structured && p.submittedBy && p.report === m.report && loose(p.revision, m.revision) && loose(p.implementation, m.implementation));
  return p ? { class: 'historical-identified', evidence: p.file } : { class: 'ambiguous', evidence: null, why: 'no review-submit.sh result packet names this report, revision and implementation' };
}

// ---------- exchange state (exchanges[]) ----------
/** requests: parsed request markers from packets [{...marker, packet, submitted(iso)}], comments: trusted/untrusted PR comments (as commentFromGithub),
 *  legacy: [{report, revision, implementation, class}] -> exchanges[] with status due|sent|response|validated|ambiguous|blocked. */
export function buildExchanges({ requests, comments, legacy = [], nowMs = Date.now(), liveKeys = [] }) {
  const out = [];
  // ONE logical request per (job,type,request,seq): its delivery attempts (1, and at most one automatic retry = 2) are the same request, never a new review
  const logical = [...new Map(requests.map(r => [`${r.key}#${r.seq}`, requests.filter(o => o.key === r.key && o.seq === r.seq).sort((a, b) => (a.attempt || 1) - (b.attempt || 1)).pop()])).values()];
  for (const r of logical) {
    const sameId = requests.filter(o => o.key === r.key);
    const higher = sameId.filter(o => o.seq > r.seq);
    const byRef = requests.find(o => o.job === r.job && o.type === r.type && o !== r && o.supersedesRef && o.supersedesRef.request === r.request && o.supersedesRef.seq === r.seq);
    const superseded = higher.length ? higher.map(o => o.seq).sort((a, b) => a - b)[0] : byRef ? `${byRef.request}#${byRef.seq}` : null;
    const firstSub = requests.filter(o => o.key === r.key && o.seq === r.seq && o.submitted).map(o => o.submitted).sort()[0] || null;
    const m = matchResponse(comments, r, { since: firstSub });
    const stale = m?.status === 'response' && m.otherSeq; // a reply to ANOTHER seq is a diagnostic, never an outcome for this seq (R3-03)
    let status, reason = null, operationalIssue = false;
    if (superseded != null) { status = 'blocked'; reason = `superseded by ${typeof superseded === 'number' ? 'seq ' + superseded : superseded}`; }
    else if (m?.status === 'validated') status = 'validated';
    else if (m && !stale) { status = 'response'; reason = m.why; operationalIssue = true; }
    else if (r.timeoutMin != null && r.submitted && nowMs - Date.parse(r.submitted) > r.timeoutMin * 60000) { status = 'blocked'; 
      if ((r.attempt || 1) >= 2) { reason = `retry (attempt 2) also timed out after ${r.timeoutMin} min: BLOCKED, recorded as an operational issue for the coordinator; no further resend, not escalated to Nathan automatically`; operationalIssue = true; }
      else reason = `timeout after ${r.timeoutMin} min with no reply: blocked (the automatic retry reconciles first, once)`; }
    else {
      const amb = r.report && legacy.find(l => l.class === 'ambiguous' && l.report === r.report);
      status = amb ? 'ambiguous' : 'sent';
      if (amb) reason = 'only an ambiguous legacy marker names this report; it satisfies no typed gate';
      else if (stale) reason = `${m.why} (diagnostic only: this seq is still open)`;
    }
    if (status === 'sent' && !liveKeys.includes(r.key) && !r.submitted) status = 'due';
    const nValid = comments.reduce((n, c) => n + ((c.exchange || []).filter(x => x.role === 'response' && x.job === r.job && x.type === r.type && x.request === r.request && x.seq === r.seq).length && matchResponse([c], r)?.status === 'validated' ? 1 : 0), 0);
    out.push({ job: r.job, type: r.type, request: r.request, key: r.key, seq: r.seq, attempt: r.attempt || 1, headerFlags: (r.headerFlags || sameId.flatMap(o => o.headerFlags || [])), supersedeCheck: r.supersedeCheck || sameId.map(o => o.supersedeCheck).find(Boolean) || null, gate: m?.status === 'validated' ? gateEffect(r.type, m.verdict) : null, operationalIssue, escalateToNathan: false, duplicateReplies: Math.max(0, nValid - 1), status, reason, timeoutMin: r.timeoutMin, binds: r.binds, report: r.report, packet: r.packet || null, submitted: r.submitted || null,
      verdict: m?.status === 'validated' ? m.verdict : null, response: m && !stale ? { comment: m.id, created: m.created, validated: m.status === 'validated' } : null,
      reviewRound: r.type === 'verification' ? { of: r.binds.of, fresh: false } : { fresh: true } });
  }
  return out;
}
/** OR-16: a targeted verification is the review round of the correction, not a fresh cycle. Per scope (the request a verification answers, else itself). */
export function scopeRounds(exchanges) {
  const scopes = {};
  for (const e of exchanges) {
    if (e.status !== 'validated' && e.status !== 'sent') continue;
    const scope = e.type === 'verification' ? e.reviewRound.of : e.request;
    const s = (scopes[scope] ||= { reviews: 0, verifications: 0, exceeds: false });
    if (e.type === 'verification') s.verifications++; else if (e.type === 'plan-review' || e.type === 'result-review') s.reviews++;
    s.exceeds = s.verifications > 1;
  }
  return scopes;
}

// ---------- one in flight, per transport (checked at SUBMISSION) ----------
/** Requests on the review-pr transport that are still open: typed exchanges in state `sent`, plus unanswered legacy packets younger than the timeout.
 *  Blocked (timeout/superseded) and answered requests are not in flight. -> [{kind,key,since}] */
export function inFlight({ requests, comments, legacyPackets = [], nowMs = Date.now(), legacyWindowMin = DEFAULT_TIMEOUT_MIN }) {
  // `sent`, plus an attempt-1 request that timed out but is still inside its recovery window (one claim extension = 2 timeouts from submission) awaiting the single retry: not yet free (R3-03)
  const recovering = e => e.status === 'blocked' && e.attempt === 1 && /^timeout/.test(e.reason || '') && e.submitted && nowMs - Date.parse(e.submitted) <= 2 * (e.timeoutMin ?? DEFAULT_TIMEOUT_MIN) * 60000;
  const out = buildExchanges({ requests, comments, nowMs }).filter(e => e.status === 'sent' || recovering(e)).map(e => ({ kind: 'exchange', key: `${e.key}#${e.seq}`, since: e.submitted }));
  const answered = r => comments.some(c => c.markers.some(m => m.report === r) || (c.variants || []).some(v => v.report === r));
  for (const p of legacyPackets) if (p.structured && p.at && nowMs - Date.parse(p.at) <= legacyWindowMin * 60000 && !answered(p.report)) out.push({ kind: 'legacy', key: p.file, since: p.at });
  return out;
}
export const MAX_COMMENT_PAGES = 50; // 5000 comments: far beyond any real inbox; exceeding it is an error, never a silent truncation
/** ALL PR #3 comments, following pagination to the end. A failed page or an unfinished pagination THROWS: it is never returned as a short or empty list. */
export async function fetchReviewComments(fetchFn = globalThis.fetch) {
  const all = [];
  for (let page = 1; page <= MAX_COMMENT_PAGES; page++) {
    const r = await fetchFn(`https://api.github.com/repos/${REPO}/issues/${REVIEW_PR}/comments?per_page=100&page=${page}`, { headers: { 'User-Agent': 'tanklook-exchange', Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('github ' + r.status);
    const rows = await r.json(); if (!Array.isArray(rows)) throw new Error('github: comments page is not a list');
    all.push(...rows);
    const link = r.headers?.get ? r.headers.get('link') : null;
    const more = link !== null && link !== undefined ? /rel="next"/.test(link) : rows.length >= 100; // no Link header at all: a full page means there may be more
    if (!more) return all.map(c => commentFromGithub(c, REVIEW_PR));
  }
  throw new Error(`github: more than ${MAX_COMMENT_PAGES} pages of comments; pagination not complete`);
}

// ---------- ONE automatic retry, reconciled first (Nathan C3 2026-12-15; WORKFLOW 3a) ----------
/** The only OBSERVABLE sign that a review is running: a VALID claim (see parseClaim), bounded in age. */
export function reviewActive(comments, req, attemptAnnouncedIso, { nowMs = Date.now(), timeoutMin = DEFAULT_TIMEOUT_MIN, attempt = 1 } = {}) {
  // The ONLY signal is a VALID claim (3a): trusted provenance, posted after the request, same job/type/request/seq and EVERY bind EXACTLY (no landed alias: that is response-only),
  // and no older than one timeout at reconcile time, and not dated in the future. The announcement time OF THIS ATTEMPT must be known: unknown means no signal (no fallback to another attempt).
  const t0 = attemptAnnouncedIso ? Date.parse(attemptAnnouncedIso) : NaN; if (Number.isNaN(t0)) return false;
  const SKEW = 5 * 60000;
  return comments.some(c => { const t = Date.parse(c.created); return isTrusted(c) && !Number.isNaN(t) && t > t0 && t <= nowMs + SKEW && nowMs - t <= timeoutMin * 60000
    && (c.claims || []).some(k => k.valid && k.job === req.job && k.type === req.type && k.request === req.request && k.seq === req.seq && k.attempt === attempt && !bindsOk(req, { binds: k.binds }, { alias: false })); });
}
/** Reconcile before any retry. Order: valid reply (answered) -> review active (wait one more timeout) -> superseded seq or newer bound revision -> retry exactly once.
 *  A retry keeps job/type/request/seq/binds and sets attempt 2: never delivered -> resend; delivered but unanswered -> re-announce (no new content). Attempt 2 timing out = BLOCKED. */
export function reconcile({ req, attempt = 1, delivered = true, comments = [], superseded = false, newerRevision = false, active = false, extended = false, revisionCheckable = false, submittedIso = null, readable = true }) { // revision checkability is UNKNOWN unless the caller positively establishes it (path present AND lookup done): Nathan 12-15
  const m = matchResponse(comments, req, { since: submittedIso });
  const supersedeCheck = revisionCheckable ? 'checked (seq and bound revision)' : 'supersede not checked (seq only: no report= path to look up the revision)'; // never recorded as "not superseded" when it could not run (T8g)
  const R = d => ({ ...d, supersedeCheck });
  if (m?.status === 'validated') return R({ action: 'none', state: 'answered', code: 0, escalateToNathan: false });
  if (!readable) return R({ action: 'none', state: 'unreadable', code: 25, operationalIssue: true, escalateToNathan: false, reason: 'a source read (git or GitHub) failed: delivery and revision state are UNKNOWN; nothing resent, nothing cleared (retry the check)' });
  // A reply from the trusted reviewer to THIS request that fails validation (wrong bind or seq, or a malformed marker) STOPS the retry: re-announcing could make the reviewer
  // review the same request twice. It is recorded as an operational issue for the coordinator to read; not escalated to Nathan automatically.
  // Only a reply or notice posted AFTER this seq was first sent, naming this request id, and contradicting none of its job/type/seq counts (a missing field is no contradiction): a reply to an EARLIER seq never blocks recovery.
  const since = submittedIso ? Date.parse(submittedIso) : -Infinity;
  const relevant = (c, x) => isTrusted(c) && Date.parse(c.created) > since && x.request === req.request && (!x.job || x.job === req.job) && (!x.type || x.type === req.type) && (x.seq == null || x.seq === req.seq);
  const notice = comments.find(c => (c.notices || []).some(x => relevant(c, x)));
  if (notice) return R({ action: 'none', state: 'malformed-notice', code: 24, operationalIssue: true, escalateToNathan: false, reason: `the trusted reviewer reported this request as malformed (${notice.notices[0].reason || 'no reason given'}): retry stopped, coordinator to read it (comment ${notice.id})` });
  const badMarker = comments.find(c => (c.malformed || []).some(x => relevant(c, x)));
  const badReply = comments.find(c => (c.exchange || []).some(x => x.role === 'response' && relevant(c, x)));
  if (badReply || badMarker) { const bc = badReply || badMarker, why = badReply ? matchResponse([badReply], req)?.why : badMarker.malformed.find(x => relevant(badMarker, x)).reason; return R({ action: 'none', state: 'reply-invalid', code: 23, operationalIssue: true, escalateToNathan: false, reason: `the trusted reviewer replied to this request but the reply does not validate (${why}): retry stopped, coordinator to read the reply (comment ${bc.id})` }); }
  if (active && !extended) return R({ action: 'wait', state: 'awaiting response', code: 20, escalateToNathan: false });
  if (superseded || newerRevision) return R({ action: 'none', state: 'superseded', code: 4, reason: superseded ? 'a superseding seq exists' : 'a newer bound revision exists', escalateToNathan: false });
  if (attempt >= 2) return R({ action: 'none', state: 'blocked', code: 2, operationalIssue: true, escalateToNathan: false, reason: 'the retry also timed out: blocked, recorded as an operational issue; no further resend' });
  return R({ action: delivered ? 'reannounce' : 'resend', state: 'sent', code: delivered ? 22 : 21, escalateToNathan: false, retry: { job: req.job, type: req.type, request: req.request, seq: req.seq, binds: req.binds, attempt: 2 } });
}
export const PHASE_OF = { research: 'none', investigation: 'investigation', 'plan-review': 'plan', 'result-review': 'result', verification: 'result' };
export const ROUTES = ['direct', 'result', 'plan-and-result', 'investigation']; // SWP routes; `automatic` is a TRANSPORT kind, never a route
const GUESS_ROUTE = { research: 'direct', investigation: 'investigation', 'plan-review': 'plan-and-result', 'result-review': 'plan-and-result', verification: 'direct' };
/** procedureRevision from a job profile (front matter), e.g. ~/.claude/workflow/profiles/yourarium.md. -> string|null */
export function procedureFromProfile(text) { const m = /^\s*procedureRevision:\s*"?([^"\s]+)"?/m.exec(String(text || '')); return m ? m[1] : null; }
/** Header flags: a route that is not a route, and a route or procedure that was DEFAULTED rather than supplied (QA-17 T8d, T8e). */
export function headerFlags({ route, routeDefaulted, procedureDefaulted }) {
  return [!ROUTES.includes(route) && 'route-not-a-route', routeDefaulted && 'route-defaulted', procedureDefaulted && 'procedure-defaulted'].filter(Boolean);
}
/** What a VALID reply proves: receipt only. `accept` may clear the gate once the coordinator checks evidence and policy; `action` never clears it until findings are
 *  disposed; `info` on a gated type clears only when the coordinator records that it answers the questions asked (T8f). A research reply gates nothing. */
export function gateEffect(type, verdict, { checked = false, currency = 'unknown', flags = [], flagsResolved = false, findings = [], gateEvidence = '' } = {}) {
  const no = why => ({ receipt: true, clears: false, why });
  if (type === 'research') return no('research gates nothing; its output is cited evidence');
  if (type === 'verification') return no('a verification never clears a gate: it only closes the findings it names');
  if (!VERDICTS.includes(verdict)) return no(`unsupported verdict ${verdict}`);
  if (!checked) return no('receipt only: the coordinator has not recorded the checks (evidence, policy text, bound revisions)');
  if (currency !== 'current') return no(`bound revisions are ${currency}: an unknown or stale revision never clears a gate`);
  if ((flags || []).length && !flagsResolved) return no(`defaulted header values (${flags.join(', ')}) are not resolved`);
  if (verdict === 'accept') return { receipt: true, clears: true, why: 'accept, with the coordinator record complete' };
  if (verdict === 'action') { const open = (findings || []).filter(f => f !== 'fixed' && f !== 'declined'), ok = (findings || []).length > 0 && !open.length; return ok ? { receipt: true, clears: true, why: 'every action finding is fixed or declined' } : no(open.length ? `action: ${open.length} finding(s) still open or referred to Nathan` : 'action: no finding dispositions recorded'); }
  return String(gateEvidence || '').trim() ? { receipt: true, clears: true, why: 'info with specific gate evidence recorded by the coordinator' } : no('info on a gated type: receipt only until the coordinator records specific gate evidence');
}
/** The standard `SWP-Request: v=1` header every request opens with (WORKFLOW 3a). route and procedure SHOULD be supplied; a default is flagged in the header text. */
export function buildHeader(m, { route, phase, scope, procedure, procedureDefaulted } = {}) {
  const routeDefaulted = !route, r = route || GUESS_ROUTE[m.type], pdef = procedureDefaulted || !procedure;
  const flags = headerFlags({ route: r, routeDefaulted, procedureDefaulted: pdef });
  return ['SWP-Request: v=1', `Job: ${m.job}`, `Type: ${m.type}`, `Request: ${m.request}`,
    `Seq: ${m.seq}    Supersedes: ${m.supersedes == null ? 'none' : m.supersedes}    Attempt: ${m.attempt || 1}`,
    `Route: ${r}    Phase: ${phase || PHASE_OF[m.type]}    Scope: ${scope || m.request}`,
    `Binds: ${BIND_KEYS[m.type].map(k => `${k}:${m.binds[k]}`).join(', ')}`,
    `Procedure: ${procedure || 'UNKNOWN (job profile not readable)'}`, `Timeout: ${m.timeoutMin} minutes    Authority: findings are advice; no scope, acceptance or release`,
    ...(flags.length ? [`Flags: ${flags.join(', ')}`] : []),
    `Reply-Marker: ${responseTemplate(m)}`].join('\n');
}

// ---------- coordinator resumption ----------
/** `Coordinator of record: <name> (since ...)` line of HANDOFF.md. */
export function coordinatorOfRecord(handoffText) {
  const m = /^Coordinator of record:\s*(.+?)(?:\s*\(.*)?\s*$/m.exec(String(handoffText || '')); return m ? m[1].trim() : null;
}
/** What the exit of a typed watcher resumes. A native background-job completion re-invokes the session that LAUNCHED the job (lane or coordinator).
 *  A plan request is a coordinator decision, so its result names the coordinator of record as the owner to act (the launching lane relays once). */
export function resumeInfo({ type, lane, coordinator }) {
  const launcher = lane || null;
  if (type === 'plan-review' || type === 'verification') return { wakes: launcher || 'launching session', owner: coordinator || 'unknown (HANDOFF.md has no Coordinator of record line)', rule: 'coordinator of record owns the plan decision; the launcher forwards the exit JSON once' };
  return { wakes: launcher || 'launching session', owner: launcher || coordinator || 'launching session', rule: 'the launching session acts on the exit' };
}

// ---------- git helpers (injected git) ----------
export const REVIEW_BRANCH = 'origin/review/wi1-pilot';
export const PACKET_DIR = 'research/chatgpt/';
function readLog(git, ref) {
  const out = git(`log --format=%x01%cI%x09%s --name-only ${ref} -- ${PACKET_DIR}`), map = {};
  if (out === null || out === undefined) return { map, ok: false }; // a FAILED read, distinct from an empty log
  for (const blk of out.split('\x01').filter(Boolean)) { const [head, ...files] = blk.split('\n'); const [at, ...s] = head.split('\t'); for (const f of files.map(x => x.trim()).filter(Boolean)) if (!map[f]) map[f] = { at, subject: s.join('\t') }; }
  return { map, ok: true };
}
/** Latest commit (time, subject) per file under the packet dir, from ONE log call. */
export function packetCommits(git, ref = REVIEW_BRANCH) { return readLog(git, ref).map; }
/** -> { legacyPackets, requests, ok }: ok is false when the log or any packet read FAILED (so an empty result is not a checked absence). */
export function readPackets(git, ref = REVIEW_BRANCH) {
  const { map: commits, ok: logOk } = readLog(git, ref), files = Object.keys(commits), legacyPackets = [], requests = []; let ok = logOk;
  for (const f of files) {
    const base = f.split('/').pop();
    const typed = /-exchange-packet-/.test(base), legacy = /review-packet/.test(base);
    if (!typed && !legacy) continue;
    const got = git(`show ${ref}:${f}`); if (got === null || got === undefined) { ok = false; continue; }
    const text = got;
    if (legacy) legacyPackets.push(parseLegacyPacket(f, text, commits[f].subject, commits[f].at));
    if (typed) for (const m of parseBody(text).exchange) if (m.role === 'request') requests.push({ ...m, packet: f, submitted: commits[f].at, headerFlags: ((/^Flags: (.+)$/m.exec(text) || [])[1] || '').split(/,\s*/).filter(Boolean), supersedeCheck: (/^Supersede check: (.+)$/m.exec(text) || [])[1] || null });
  }
  return { legacyPackets, requests, ok };
}

// ---------- CLI for review-submit.sh ----------
//   node scripts/lib/exchange.mjs build-request --job J --type T --request ID --seq N --binds k:v,.. [--report P] [--supersedes X] [--timeout-min N] [--attempt 1|2] [--landed SHA]
//   node scripts/lib/exchange.mjs header <same args> [--route R] [--phase P] [--scope S] [--procedure V]  -> the SWP-Request header text
//   node scripts/lib/exchange.mjs reconcile <job/type/request/seq/binds/attempt/extended/report> -> JSON decision; exit 0 answered, 4 superseded, 2 blocked, 20 wait, 21 resend, 22 re-announce, 23 invalid reply, 24 malformed notice (retry stopped) or 25 unreadable source (unknown, nothing resent)
//        -> prints the request marker line, then the response template line
//   node scripts/lib/exchange.mjs max-seq --job J --type T --request ID      -> prints the highest seq already on the review branch (0 if none)
// Exit: 0 ok, 6 invalid.
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) (async () => {
  const [cmd, ...rest] = process.argv.slice(2); const opt = n => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : undefined; };
  const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
  try {
    if (cmd === 'build-request') {
      const { marker, line } = buildRequest({ job: opt('job'), type: opt('type'), request: opt('request'), seq: Number(opt('seq') || 1), binds: opt('binds'), report: opt('report'), supersedes: opt('supersedes'), timeoutMin: opt('timeout-min') ? Number(opt('timeout-min')) : undefined, attempt: Number(opt('attempt') || 1), landed: opt('landed') });
      console.log(line); console.log(responseTemplate(marker));
    } else if (cmd === 'max-seq') {
      const { requests } = readPackets(git); const key = requestKey(opt('job'), opt('type'), opt('request'));
      console.log(Math.max(0, ...requests.filter(r => r.key === key).map(r => r.seq)));
    } else if (cmd === 'header') {
      const { marker } = buildRequest({ job: opt('job'), type: opt('type'), request: opt('request'), seq: Number(opt('seq') || 1), binds: opt('binds'), report: opt('report'), supersedes: opt('supersedes'), timeoutMin: opt('timeout-min') ? Number(opt('timeout-min')) : undefined, attempt: Number(opt('attempt') || 1), landed: opt('landed') });
      let proc = opt('procedure');
      if (!proc) { const dir = process.env.GB_WORKFLOW_PROFILES || join(homedir(), '.claude', 'workflow', 'profiles'); try { proc = procedureFromProfile(readFileSync(join(dir, `${marker.job}.md`), 'utf8')); } catch { /* unreadable: the header says UNKNOWN and flags procedure-defaulted */ } }
      if (opt('route') && !ROUTES.includes(opt('route'))) { console.error(`route must be one of ${ROUTES.join('|')} ('automatic' is a transport kind, not a route)`); process.exit(6); }
      console.log(buildHeader(marker, { route: opt('route'), phase: opt('phase'), scope: opt('scope'), procedure: proc }));
    } else if (cmd === 'reconcile') {
      const mainFetched = git('fetch -q origin main') !== null, revFetched = git('fetch -q origin review/wi1-pilot') !== null;
      const { requests, ok: packetsOk } = readPackets(git);
      const readable = revFetched && packetsOk; // a failed fetch or packet read is UNKNOWN, never an empty/checked state
      const seqN = Number(opt('seq')), mine0 = requests.filter(r => r.key === requestKey(opt('job'), opt('type'), opt('request')) && r.seq === seqN).sort((a, b) => a.attempt - b.attempt)[0];
      const { marker: req } = buildRequest({ job: opt('job'), type: opt('type'), request: opt('request'), seq: seqN, binds: opt('binds'), landed: opt('landed'), supersedes: seqN > 1 ? (mine0?.supersedes || opt('supersedes') || `${opt('request')}:${seqN - 1}`) : undefined });
      const mine = requests.filter(r => r.key === req.key && r.seq === req.seq), first = mine.sort((a, b) => a.attempt - b.attempt)[0];
      const superseded = requests.some(o => o.job === req.job && o.type === req.type && ((o.request === req.request && o.seq > req.seq) || (o.supersedesRef && o.supersedesRef.request === req.request && o.supersedesRef.seq === req.seq)));
      const docKey = ['brief', 'plan', 'report'].find(k => k in req.binds), rpath = opt('report');
      const head = rpath && docKey && mainFetched ? git(`log -1 --format=%H origin/main -- ${rpath}`) : null; // checkable only after a SUCCESSFUL lookup that found the path; no fallback to the bound revision
      const revisionCheckable = !!(head && SHA40_RE.test(head)), newerRevision = revisionCheckable && !shaMatch(head, req.binds[docKey]);
      const comments = await fetchReviewComments();
      const attemptN = Number(opt('attempt') || 1), announced = mine.find(r => r.attempt === attemptN)?.submitted; // the actual attempt's time, or unknown (no attempt-1 fallback)
      const d = reconcile({ req, submittedIso: first?.submitted, readable, revisionCheckable, attempt: attemptN, delivered: !!first, comments, superseded, newerRevision, active: reviewActive(comments, req, announced, { nowMs: Date.now(), timeoutMin: first?.timeoutMin ?? DEFAULT_TIMEOUT_MIN, attempt: attemptN }), extended: opt('extended') === '1' });
      console.log(JSON.stringify({ key: req.key, seq: req.seq, ...d })); process.exit(d.code);
    } else if (cmd === 'in-flight' || cmd === 'wait-clear') {
      // in-flight: print the open requests (exit 0 when none, 9 when some). wait-clear: poll until none (zero model tokens), or exit 2 = BLOCKED (never submit, never resend).
      const tmo = Number(opt('timeout-min') ?? DEFAULT_TIMEOUT_MIN) * 60000, poll = Math.max(1, Number(opt('poll-s') ?? 120)) * 1000, t0 = Date.now();
      for (;;) {
        if (git('fetch -q origin review/wi1-pilot') === null) throw new Error('git fetch of the review branch failed: transport state unknown, not clear');
        const { requests, legacyPackets, ok: packetsOk } = readPackets(git); if (!packetsOk) throw new Error('review branch packet read failed: transport state unknown, not clear');
        const open = inFlight({ requests, comments: await fetchReviewComments(), legacyPackets });
        if (!open.length) { console.log('[]'); break; }
        if (cmd === 'in-flight') { console.log(JSON.stringify(open)); process.exit(9); }
        if (Date.now() - t0 >= tmo) { console.log(JSON.stringify(open)); process.exit(2); }
        await new Promise(r => setTimeout(r, poll));
      }
    } else { console.error('usage: exchange.mjs build-request|max-seq (see header)'); process.exit(6); }
  } catch (e) { console.error(String(e.message || e)); process.exit(6); }
})();
