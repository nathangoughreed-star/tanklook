// ONE shared parser and matcher for the SWP review/communication exchange contract (R381-R384, PR15 proposal, IMP1).
// Used by scripts/current-sync-lib.mjs, scripts/current-sync.mjs, scripts/dep-watch.mjs and scripts/review-submit.sh (via the CLI at the bottom).
// PURE except the clearly marked git helpers, which take an injected `git` function. No network, no fs.
//
// Marker grammar (one HTML comment on a line of its own, outside code spans, code fences and quote blocks):
//   <!-- swp-exchange v=1 role=request|response job=<job> type=<type> request=<id> seq=<n> binds=<key>:<sha>[,<key>:<sha>...]
//        [report=<repo path>] [supersedes=<seq|request-id>] [timeout=<min>] [of=<request-id>] [landed=<sha>] [verdict=<v>] -->
// Request identity = job + type + request id (never the path). `report=` is informational public material only.
// The legacy `<!-- yourarium-review report= revision= implementation= -->` marker is still read, but a legacy marker is never
// proven to be a result review by its shas alone: it is `historical-identified` only when independent packet evidence ties it
// to a result request submitted by review-submit.sh, otherwise `ambiguous` (recorded and surfaced, satisfies no new gate).

export const TYPES = ['research', 'investigation', 'plan', 'result', 'verification'];
export const BIND_KEYS = {
  research: ['brief'],
  investigation: ['brief', 'baseline'],
  plan: ['plan', 'base'],
  result: ['report', 'impl'],
  verification: ['correction'],
};
export const VERDICTS = ['approved', 'changes-requested', 'blocked', 'inconclusive'];
export const DEFAULT_TIMEOUT_MIN = 240;
export const MIN_SHA = 12;
const ATTRS = ['v', 'role', 'job', 'type', 'request', 'seq', 'binds', 'report', 'supersedes', 'timeout', 'of', 'landed', 'verdict'];
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const SHA_RE = /^[0-9a-f]{12,40}$/;
const PATH_RE = /^(?![\\/])(?!.*\.\.)(?![A-Za-z]:)[\w./-]{1,200}$/;

export const requestKey = (job, type, request) => `${job}/${type}/${request}`;
export const shaMatch = (a, b) => typeof a === 'string' && typeof b === 'string' && SHA_RE.test(a) && SHA_RE.test(b) && (a.startsWith(b) || b.startsWith(a));

// ---------- text scanning: what a reader can actually see as a reply ----------
/** Lines of a comment/packet body that are NOT inside a code fence, a quote block, an indented code block, and with inline code spans removed. */
export function visibleLines(body) {
  const out = []; let fence = null;
  for (const raw of String(body || '').split(/\r?\n/)) {
    const f = raw.match(/^\s*(`{3,}|~{3,})/);
    if (f) { if (!fence) fence = f[1][0]; else if (f[1][0] === fence) fence = null; continue; }
    if (fence) continue;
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
    const k = part.slice(0, i), v = part.slice(i + 1).toLowerCase();
    if (k in b) return { error: `duplicate bind ${k}` };
    if (!SHA_RE.test(v)) return { error: `bind ${k} is not a hex revision of at least ${MIN_SHA} characters` };
    b[k] = v;
  } return { binds: b };
}
/** Validate and normalise one marker's attributes. -> {ok:true, marker} | {ok:false, reason} */
export function validateMarker(a) {
  if (a.v !== '1') return { ok: false, reason: 'unsupported or missing v (need v=1)' };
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
  if (a.landed !== undefined && (a.type !== 'result' || a.role !== 'request' || !SHA_RE.test(a.landed))) return { ok: false, reason: 'landed is a request-side alias for result requests only (12+ hex)' };
  if (a.of !== undefined && !ID_RE.test(a.of)) return { ok: false, reason: 'bad of' };
  if (a.type === 'verification' && !a.of) return { ok: false, reason: 'verification needs of=<request-id>' };
  if (a.supersedes !== undefined && !(/^[1-9]\d{0,3}$/.test(a.supersedes) || ID_RE.test(a.supersedes))) return { ok: false, reason: 'bad supersedes' };
  if (a.role === 'response') { if (!VERDICTS.includes(a.verdict)) return { ok: false, reason: `a response needs verdict=${VERDICTS.join('|')}` }; if (a.supersedes !== undefined || a.timeout !== undefined) return { ok: false, reason: 'request-only attribute on a response' }; }
  else if (a.verdict !== undefined) return { ok: false, reason: 'a request carries no verdict' };
  return { ok: true, marker: { role: a.role, job: a.job, type: a.type, request: a.request, seq: Number(a.seq), binds: pb.binds, key: requestKey(a.job, a.type, a.request),
    report: a.report || null, supersedes: a.supersedes === undefined ? null : (/^\d+$/.test(a.supersedes) ? Number(a.supersedes) : a.supersedes),
    timeoutMin: a.timeout === undefined ? DEFAULT_TIMEOUT_MIN : Number(a.timeout), of: a.of || null, landed: a.landed ? a.landed.toLowerCase() : null, verdict: a.verdict || null } };
}
/** Parse a PR comment or packet body. -> { legacy:[{report,revision,implementation}], exchange:[marker], malformed:[{reason}] }. Quoted/fenced/inline-code markers are invisible. */
export function parseBody(body) {
  const lines = visibleLines(body), text = lines.join('\n');
  const legacy = [...text.matchAll(LEGACY_RE)].map(m => ({ report: m[1], revision: m[2], implementation: m[3] }));
  // marker VARIANTS (e.g. `<!-- chatgpt-review: report=... -->`, NM1 on 12-11): recorded as historical evidence of a review, never a verdict, never clears a gate
  const variants = [...text.matchAll(/<!--\s*chatgpt-review:?\s+([^>]*?)-->/g)].map(m => ({ report: (/report=(\S+)/.exec(m[1]) || [])[1] || null, raw: m[0].slice(0, 200) }));
  const exchange = [], malformed = [];
  for (const ln of lines) {
    if (!/swp-exchange/.test(ln) || !/<!--/.test(ln)) continue;
    const m = LINE_RE.exec(ln); if (!m) { malformed.push({ reason: 'swp-exchange marker must be on a line of its own' }); continue; }
    const p = parseAttrs(m[1]); if (p.error) { malformed.push({ reason: p.error }); continue; }
    const v = validateMarker(p.attrs); if (v.ok) exchange.push(v.marker); else malformed.push({ reason: v.reason });
  }
  return { legacy, variants, exchange, malformed };
}
/** The comment object every consumer uses (current-sync, dep-watch). `markers` stays the legacy-shaped list. */
export function commentFromGithub(c, issue) {
  const p = parseBody(c.body || '');
  return { id: c.id, created: c.created_at, issue, app: c.performed_via_github_app?.slug || null, author: c.user?.login || null, markers: p.legacy, variants: p.variants, exchange: p.exchange, malformed: p.malformed };
}

// ---------- building and printing requests ----------
export function formatMarker(m) {
  const parts = ['swp-exchange', 'v=1', `role=${m.role}`, `job=${m.job}`, `type=${m.type}`, `request=${m.request}`, `seq=${m.seq}`,
    `binds=${BIND_KEYS[m.type].map(k => `${k}:${m.binds[k]}`).join(',')}`];
  if (m.report) parts.push(`report=${m.report}`);
  if (m.supersedes != null) parts.push(`supersedes=${m.supersedes}`);
  if (m.timeoutMin != null && m.timeoutMin !== DEFAULT_TIMEOUT_MIN && m.role === 'request') parts.push(`timeout=${m.timeoutMin}`);
  if (m.of) parts.push(`of=${m.of}`);
  if (m.landed) parts.push(`landed=${m.landed}`);
  if (m.verdict) parts.push(`verdict=${m.verdict}`);
  return `<!-- ${parts.join(' ')} -->`;
}
/** Build and validate a request marker from plain fields; throws on anything the parser would refuse. */
export function buildRequest({ job, type, request, seq = 1, binds, report, supersedes, timeoutMin, of, landed }) {
  const bs = typeof binds === 'string' ? binds : Object.entries(binds || {}).map(([k, v]) => `${k}:${v}`).join(',');
  const line = formatMarker({ role: 'request', job, type, request, seq, binds: Object.fromEntries(bs.split(',').filter(Boolean).map(p => p.split(':').map((x, i) => i ? x.toLowerCase() : x))), report, supersedes, timeoutMin, of, landed });
  const p = parseBody(line); if (p.exchange.length !== 1) throw new Error('invalid request: ' + (p.malformed[0]?.reason || 'unparseable'));
  return { marker: p.exchange[0], line };
}
/** The response a reviewer must write: ONE line of its own, with the verdict filled in. Printed in packets inside a code span, which the parser never reads. */
export function responseTemplate(m) {
  return formatMarker({ ...m, role: 'response', verdict: '<VERDICT>', supersedes: null, landed: null, report: null }).replace('verdict=<VERDICT>', `verdict=<${VERDICTS.join('|')}>`);
}

// ---------- matching ----------
export const TRUSTED_APPS = ['chatgpt-codex-connector'];
export const TRUSTED_LOGINS = ['nathangoughreed-star']; // the OWNER account: the connector posts as the owner's own login (QA-17 H1: another user's connector passes an app-slug check)
export const REVIEW_PR = 3;
export const REPO = 'nathangoughreed-star/tanklook';
/** A reply is trusted only on channel (PR #3) + app + AUTHOR. */
export const isTrusted = c => c.issue === REVIEW_PR && TRUSTED_APPS.includes(c.app) && typeof c.author === 'string' && TRUSTED_LOGINS.includes(c.author.toLowerCase());
const trusted = isTrusted;
function bindsOk(req, m) {
  for (const k of BIND_KEYS[req.type]) {
    const want = req.binds[k], got = m.binds[k];
    if (!shaMatch(want, got)) {
      if (k === 'impl' && req.landed && shaMatch(req.landed, got)) continue; // the ONE alias: the explicit queue-merge sha of the same content
      return `bind ${k} differs`;
    }
  }
  return null;
}
/** Does a trusted RESPONSE marker satisfy this request? Same job + type + request id + seq + every bind, from the trusted app on the designated PR.
 *  req = {job,type,request,seq,binds,of?,landed?}. -> {status:'validated',id,created,verdict} | {status:'response',why,id} (a same-key reply that does not validate) | null.
 *  Replies of another type or request id are invisible here: a reply satisfies ONLY its own type. */
export function matchResponse(comments, req) {
  let stale = null;
  for (const c of comments) {
    if (!trusted(c)) continue;
    for (const m of c.exchange || []) {
      if (m.role !== 'response' || m.job !== req.job || m.type !== req.type || m.request !== req.request) continue;
      const why = m.seq !== req.seq ? `reply is for seq ${m.seq}, request is seq ${req.seq}` : (req.type === 'verification' && m.of !== req.of ? 'of differs' : bindsOk(req, m));
      if (!why) return { status: 'validated', id: c.id, created: c.created, verdict: m.verdict };
      stale = stale || { status: 'response', why, id: c.id, created: c.created, verdict: m.verdict };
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
  for (const r of requests) {
    const sameId = requests.filter(o => o.key === r.key);
    const higher = sameId.filter(o => o.seq > r.seq);
    const byRef = requests.find(o => o.job === r.job && o.type === r.type && o !== r && o.supersedes === r.request && o.request !== r.request);
    const superseded = higher.length ? higher.map(o => o.seq).sort((a, b) => a - b)[0] : byRef ? `${byRef.request}#${byRef.seq}` : null;
    const m = matchResponse(comments, r);
    let status, reason = null;
    if (superseded != null) { status = 'blocked'; reason = `superseded by ${typeof superseded === 'number' ? 'seq ' + superseded : superseded}`; }
    else if (m?.status === 'validated') status = 'validated';
    else if (m) { status = 'response'; reason = m.why; }
    else if (r.timeoutMin != null && r.submitted && nowMs - Date.parse(r.submitted) > r.timeoutMin * 60000) { status = 'blocked'; reason = `timeout after ${r.timeoutMin} min with no reply (not silently resent)`; }
    else {
      const amb = r.report && legacy.find(l => l.class === 'ambiguous' && l.report === r.report);
      status = amb ? 'ambiguous' : 'sent';
      if (amb) reason = 'only an ambiguous legacy marker names this report; it satisfies no typed gate';
    }
    if (status === 'sent' && !liveKeys.includes(r.key) && !r.submitted) status = 'due';
    out.push({ job: r.job, type: r.type, request: r.request, key: r.key, seq: r.seq, status, reason, binds: r.binds, report: r.report, packet: r.packet || null, submitted: r.submitted || null,
      verdict: m?.status === 'validated' ? m.verdict : null, response: m ? { comment: m.id, created: m.created, validated: m.status === 'validated' } : null,
      reviewRound: r.type === 'verification' ? { of: r.of, fresh: false } : { fresh: true } });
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
    if (e.type === 'verification') s.verifications++; else if (e.type === 'plan' || e.type === 'result') s.reviews++;
    s.exceeds = s.verifications > 1;
  }
  return scopes;
}

// ---------- one in flight, per transport (checked at SUBMISSION) ----------
/** Requests on the review-pr transport that are still open: typed exchanges in state `sent`, plus unanswered legacy packets younger than the timeout.
 *  Blocked (timeout/superseded) and answered requests are not in flight. -> [{kind,key,since}] */
export function inFlight({ requests, comments, legacyPackets = [], nowMs = Date.now(), legacyWindowMin = DEFAULT_TIMEOUT_MIN }) {
  const out = buildExchanges({ requests, comments, nowMs }).filter(e => e.status === 'sent').map(e => ({ kind: 'exchange', key: `${e.key}#${e.seq}`, since: e.submitted }));
  const answered = r => comments.some(c => c.markers.some(m => m.report === r) || (c.variants || []).some(v => v.report === r));
  for (const p of legacyPackets) if (p.structured && p.at && nowMs - Date.parse(p.at) <= legacyWindowMin * 60000 && !answered(p.report)) out.push({ kind: 'legacy', key: p.file, since: p.at });
  return out;
}
export async function fetchReviewComments(fetchFn = globalThis.fetch) {
  const r = await fetchFn(`https://api.github.com/repos/${REPO}/issues/${REVIEW_PR}/comments?per_page=100`, { headers: { 'User-Agent': 'tanklook-exchange', Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error('github ' + r.status);
  return (await r.json()).map(c => commentFromGithub(c, REVIEW_PR));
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
  if (type === 'plan' || type === 'verification') return { wakes: launcher || 'launching session', owner: coordinator || 'unknown (HANDOFF.md has no Coordinator of record line)', rule: 'coordinator of record owns the plan decision; the launcher forwards the exit JSON once' };
  return { wakes: launcher || 'launching session', owner: launcher || coordinator || 'launching session', rule: 'the launching session acts on the exit' };
}

// ---------- git helpers (injected git) ----------
export const REVIEW_BRANCH = 'origin/review/wi1-pilot';
export const PACKET_DIR = 'research/chatgpt/';
/** Latest commit (time, subject) per file under the packet dir, from ONE log call. */
export function packetCommits(git, ref = REVIEW_BRANCH) {
  const out = git(`log --format=%x01%cI%x09%s --name-only ${ref} -- ${PACKET_DIR}`) || '', map = {};
  for (const blk of out.split('\x01').filter(Boolean)) { const [head, ...files] = blk.split('\n'); const [at, ...s] = head.split('\t'); for (const f of files.map(x => x.trim()).filter(Boolean)) if (!map[f]) map[f] = { at, subject: s.join('\t') }; }
  return map;
}
export function readPackets(git, ref = REVIEW_BRANCH) {
  const commits = packetCommits(git, ref), files = Object.keys(commits), legacyPackets = [], requests = [];
  for (const f of files) {
    const base = f.split('/').pop();
    const typed = /-exchange-packet-/.test(base), legacy = /review-packet/.test(base);
    if (!typed && !legacy) continue;
    const text = git(`show ${ref}:${f}`) || '';
    if (legacy) legacyPackets.push(parseLegacyPacket(f, text, commits[f].subject, commits[f].at));
    if (typed) for (const m of parseBody(text).exchange) if (m.role === 'request') requests.push({ ...m, packet: f, submitted: commits[f].at });
  }
  return { legacyPackets, requests };
}

// ---------- CLI for review-submit.sh ----------
//   node scripts/lib/exchange.mjs build-request --job J --type T --request ID --seq N --binds k:v,.. [--report P] [--supersedes X] [--timeout-min N] [--of ID] [--landed SHA]
//        -> prints the request marker line, then the response template line
//   node scripts/lib/exchange.mjs max-seq --job J --type T --request ID      -> prints the highest seq already on the review branch (0 if none)
// Exit: 0 ok, 6 invalid.
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) (async () => {
  const [cmd, ...rest] = process.argv.slice(2); const opt = n => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : undefined; };
  const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
  try {
    if (cmd === 'build-request') {
      const { marker, line } = buildRequest({ job: opt('job'), type: opt('type'), request: opt('request'), seq: Number(opt('seq') || 1), binds: opt('binds'), report: opt('report'), supersedes: opt('supersedes') && (/^\d+$/.test(opt('supersedes')) ? Number(opt('supersedes')) : opt('supersedes')), timeoutMin: opt('timeout-min') ? Number(opt('timeout-min')) : undefined, of: opt('of'), landed: opt('landed') });
      console.log(line); console.log(responseTemplate(marker));
    } else if (cmd === 'max-seq') {
      const { requests } = readPackets(git); const key = requestKey(opt('job'), opt('type'), opt('request'));
      console.log(Math.max(0, ...requests.filter(r => r.key === key).map(r => r.seq)));
    } else if (cmd === 'in-flight' || cmd === 'wait-clear') {
      // in-flight: print the open requests (exit 0 when none, 9 when some). wait-clear: poll until none (zero model tokens), or exit 2 = BLOCKED (never submit, never resend).
      const tmo = Number(opt('timeout-min') ?? DEFAULT_TIMEOUT_MIN) * 60000, poll = Math.max(1, Number(opt('poll-s') ?? 120)) * 1000, t0 = Date.now();
      for (;;) {
        git('fetch -q origin review/wi1-pilot');
        const { requests, legacyPackets } = readPackets(git); const open = inFlight({ requests, comments: await fetchReviewComments(), legacyPackets });
        if (!open.length) { console.log('[]'); break; }
        if (cmd === 'in-flight') { console.log(JSON.stringify(open)); process.exit(9); }
        if (Date.now() - t0 >= tmo) { console.log(JSON.stringify(open)); process.exit(2); }
        await new Promise(r => setTimeout(r, poll));
      }
    } else { console.error('usage: exchange.mjs build-request|max-seq (see header)'); process.exit(6); }
  } catch (e) { console.error(String(e.message || e)); process.exit(6); }
})();
