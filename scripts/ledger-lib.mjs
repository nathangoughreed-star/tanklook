// Shared, PURE parsing + classification for research/requests.md, decisions.md, lanes.json and research/chatgpt/current.json (no git, no network, no fs).
// Used by scripts/ledger-snapshot.mjs (the YourArium adapter: `node scripts/status.mjs --json`) and test/controlcenter.test.ts.
//
// SCHEMA VARIATIONS found in research/requests.md (inspected 2026-12-03), parsed for IDs, asks, evidence and history ONLY, never for status:
//   open8   | R# | asked | ask | chat | branch/sha | merged | live check | next |      (main "## Open" table)
//   openN   same with a stray unescaped pipe (9-10 cells): approximate
//   closed4 | R# | ask | live build | screenshot |                                       ("## Closed" table)
//   short   | R# | date | ask text ... | [lane] | [status] |   rows appended after the Closed table (free-form)
//   waiting | W# | question | asked | recommendation |                                  ("## Waiting on Nathan")
//   Also: open-shaped rows inside the Closed section; duplicate ids (a current.json key "R282#2" addresses the second occurrence).

export const REPO = 'https://github.com/nathangoughreed-star/tanklook';

export const cell = s => String(s ?? '').replace(/\s+/g, ' ').trim();

/** Split a markdown table line on pipes that are not inside backticks. Returns trimmed cells without the outer empties. */
export function splitCells(line) {
  const out = []; let cur = '', tick = false;
  for (const ch of line) {
    if (ch === '`') tick = !tick;
    if (ch === '|' && !tick) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  if (out.length && out[0].trim() === '') out.shift();
  if (out.length && out[out.length - 1].trim() === '') out.pop();
  return out.map(cell);
}

export function parseRequests(md) {
  const lines = md.split('\n');
  const requests = [], waiting = [], errors = [], seen = new Map();
  let section = 'top';
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    const h = /^## (.*)/.exec(line);
    if (h) { section = /^Closed/i.test(h[1]) ? 'closed' : /^Waiting/i.test(h[1]) ? 'waiting' : /^Open/i.test(h[1]) ? 'open' : 'other'; return; }
    if (!line.startsWith('|')) return;
    const c = splitCells(line);
    const id = c[0] || '';
    if (/^W\d+$/.test(id)) { waiting.push({ id, question: c[1] || '', asked: c[2] || '', recommendation: c.slice(3).join(' | '), line: i + 1 }); return; }
    if (!/^R[\w-]+$/.test(id) || id === 'R') return; // header / separator rows
    const base = { id, line: i + 1, section, quality: 'ok', cells: c.length };
    let r;
    if (c.length === 4 && (section === 'closed' || /^\d{3,5}$|^-$/.test(c[2]))) {
      r = { ...base, shape: 'closed4', asked: '', ask: c[1], chat: '', shaCol: '', merged: '', liveCol: c[2] ? 'live build ' + c[2] : '', next: c[3], evidenceText: c[3] };
    } else if (c.length >= 8) {
      const last5 = c.slice(-5);
      const extra = c.length > 8;
      r = { ...base, shape: extra ? 'openN' : 'open8', quality: extra ? 'approximate (stray pipe in a cell)' : 'ok', asked: c[1], ask: extra ? c.slice(2, c.length - 5).join(' | ') : c[2], chat: last5[0], shaCol: last5[1], merged: last5[2], liveCol: last5[3], next: last5[4] };
    } else {
      // short free-form row: id, date, ask..., [lane], [status]
      const rest = c.slice(2);
      const status = rest.length >= 3 ? rest[rest.length - 1] : '';
      const lane = rest.length >= 3 && /^[A-Za-z0-9-]{2,24}( \([^)]*\))?$/.test(rest[rest.length - 2]) ? rest[rest.length - 2] : '';
      const askParts = rest.slice(0, rest.length - (status ? 1 : 0) - (lane ? 1 : 0));
      const askText = askParts.join(' | ');
      const inlineStatus = /Status: ([^]*)$/.exec(askText);
      r = { ...base, shape: 'short', quality: 'free-form row (no fixed columns)', asked: c[1] || '', ask: askText, chat: lane, shaCol: '', merged: '', liveCol: '', next: status || (inlineStatus ? inlineStatus[1] : ''), evidenceText: askText };
    }
    r.evidenceText = r.evidenceText ?? [r.ask, r.shaCol, r.merged, r.liveCol, r.next].join(' ');
    const n = (seen.get(id) || 0) + 1; seen.set(id, n);
    if (n > 1) { r.quality += (r.quality === 'ok' ? '' : '; ') + `duplicate id (occurrence ${n}; kept separate)`; r.key = `${id}#${n}`; } else r.key = id;
    requests.push(r);
  });
  for (const [id, n] of seen) if (n > 1) errors.push(`duplicate request id ${id} appears ${n} times in requests.md (kept as separate entries, not merged)`);
  return { requests, waiting, errors };
}

export function parseDecisions(md) {
  return md.split('\n').filter(l => /^\|\s*\d{2}-\d{2}\s*\|/.test(l)).map(l => {
    const c = splitCells(l);
    return { date: c[0], words: c[1] || '', scope: c[2] || '', source: c[3] || '', status: c[4] || '' };
  });
}

export const shasIn = s => [...String(s || '').matchAll(/(?<![0-9a-z])[0-9a-f]{7,40}(?![0-9a-z])/g)].map(m => m[0]).filter(x => /\d/.test(x));

export function evidenceLinks(text, shas = []) {
  const out = [], seen = new Set();
  const add = (label, url) => { if (!seen.has(url)) { seen.add(url); out.push({ label, url }); } };
  for (const s of shas) add(s.slice(0, 8), `${REPO}/commit/${s}`);
  for (const m of String(text).matchAll(/gh#(\d+)/g)) add('gh#' + m[1], `${REPO}/issues/${m[1]}`);
  for (const m of String(text).matchAll(/\b((?:research|scripts|src|test|prompts|scratch)\/[\w./-]*[\w-]\.(?:png|jpe?g|webp|md|json|mjs|ts|js|py))\b/g)) add(m[1], `${REPO}/blob/main/${m[1]}`);
  return out.slice(0, 12);
}

// lane-state vocabulary (coordinator-reported in lanes.json `state`, with a `verified` timestamp); not process monitoring
export const LANE_STATES = ['executing', 'background-job', 'dependency-blocked', 'idle-actionable', 'idle-none'];

/** Lane check: verify shas named in a lane's text against git; compare a MERGED claim to git. */
export function checkLane(l, ctx) {
  const text = `${l.status || ''} ${l.unpushed || ''}`;
  const shas = shasIn(text);
  const known = shas.filter(ctx.has);
  const claimsMerged = /\bmerged\b/i.test(l.status || '') && !/not merged/i.test(l.status || '');
  const verified = known.length ? { onMain: known.map(s => [s.slice(0, 8), ctx.isOnMain(s)]), live: ctx.liveKnown ? known.map(s => [s.slice(0, 8), ctx.isLive(s)]) : null } : null;
  const disc = [];
  if (claimsMerged && known.length && !known.some(ctx.isOnMain)) disc.push('lane says MERGED but no listed sha is on origin/main');
  if (claimsMerged && !known.length) disc.push('lane says merged but names no verifiable sha');
  if (l.state && !LANE_STATES.includes(l.state)) disc.push(`lane state "${l.state}" is not in the vocabulary (${LANE_STATES.join(', ')})`);
  return { id: l.id, title: l.title, owner: l.owner, status: l.status, unpushed: l.unpushed, state: l.state || null, stateVerifiedAt: l.verified || null, reportedBy: 'coordinator (lanes.json, hand-edited)', gitVerification: verified ? 'verified by git for the listed shas' : 'not verifiable (no sha in the lane text)', verified, discrepancies: disc };
}


// ---------------------------------------------------------------------------------------------------------------------------
// CURRENT STATE (Nathan 2026-12-03 correctness phase; research/workflow.md "Current-state fields")
// A request's current status comes ONLY from its entry in research/chatgpt/current.json. There is NO regex over historical ask/notes
// text that can put a row in an actionable category: a row without a valid entry is "Unverified historical". Old notes stay visible in
// the row detail as history, never as status. Stage, next party, execution state and blocker are separate fields.
// Entry: { stage, next, action, state, decision, blocker, verified, evidence[] }.
export const STAGES = ['proposed', 'approved', 'implementing', 'verifying', 'queued', 'merged', 'live', 'closed', 'held', 'abandoned', 'superseded'];
export const NEXT = ['nathan', 'chatgpt', 'claude', 'system', 'none', 'unknown'];
export const STATE_KEYS = ['ready', 'executing', 'background', 'background-job', 'chatgpt-review', 'nathan-decision', 'dependency', 'dependency-blocked', 'capacity', 'unverified', 'backlog', 'finished', 'abandoned', 'superseded'];
// execution state -> dashboard category (bucket). Exactly the owner's eleven categories.
export const CATEGORY = { ready: 'ready', executing: 'executing', background: 'background', 'background-job': 'background', 'dependency-blocked': 'dependency', 'chatgpt-review': 'chatgpt', 'nathan-decision': 'me', dependency: 'dependency', capacity: 'capacity', unverified: 'unknown', backlog: 'backlog', finished: 'finished', abandoned: 'abandoned', superseded: 'abandoned' };
export const BUCKET_LABEL = { ready: 'Ready to execute', executing: 'Actively executing', background: 'Background job running', chatgpt: 'Waiting on ChatGPT review', me: 'Waiting on my decision', dependency: 'Waiting on a dependency', capacity: 'Waiting for development capacity', unknown: 'Unverified historical', backlog: 'Backlog/not approved', finished: 'Finished', abandoned: 'Abandoned or superseded' };
export const BUCKET_ORDER = ['me', 'ready', 'executing', 'background', 'chatgpt', 'dependency', 'capacity', 'unknown', 'backlog', 'finished', 'abandoned'];
const NEEDS_ACTION = ['nathan', 'chatgpt', 'claude', 'system'];

/** Accept {requests:{...}}, {entries:{...}} or a plain id-keyed object; skip underscore/metadata keys. Returns {entries, updated, unreadable}.
 *  `unreadable` lists what could not be kept as an entry ({id, problem}); it is never silently dropped (R391). */
export function parseCurrent(json) {
  const body = json && typeof json === 'object' ? (json.requests || json.entries || json) : {};
  const entries = {}, unreadable = [];
  for (const [k, v] of Object.entries(body)) {
    if (k.startsWith('_')) continue;
    if (!/^[A-Z][\w#-]*$/.test(k)) { if (/^[A-Za-z]\w*$/.test(k) && json?.entries && v && typeof v === 'object' && !Array.isArray(v)) unreadable.push({ id: k, problem: 'entry key is not an id (expected R<n> or W<n>)' }); continue; }
    if (v && typeof v === 'object' && !Array.isArray(v)) entries[k] = v;
    else if (json?.entries || json?.requests) unreadable.push({ id: k, problem: 'entry is not an object' });
  }
  return { entries, updated: json?.updated || json?._updated || null, unreadable };
}

const parseVerified = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '')); return m ? Date.parse(`${m[1]}T${m[2] || '00:00'}:00Z`) : NaN; };

/** THE validator (R391): used when saving (state-lib) and when reading (classifyCurrent, account). Returns problems; [] = readable.
 *  A problem never throws: a bad entry keeps its id and the problem stays visible; the other rows are untouched. */
export function validateEntry(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return ['entry is not an object'];
  const p = [];
  if (!STAGES.includes(e.stage)) p.push(`stage "${e.stage}" is not one of ${STAGES.join('|')}`);
  if (!NEXT.includes(e.next)) p.push(`next "${e.next}" is not one of ${NEXT.join('|')}`);
  if (!STATE_KEYS.includes(e.state)) p.push(`state "${e.state}" is not one of ${STATE_KEYS.join('|')}`);
  if (NEEDS_ACTION.includes(e.next) && !String(e.action || '').trim()) p.push('action is required when next is nathan/chatgpt/claude/system');
  if (e.state === 'chatgpt-review' && !(Array.isArray(e.evidence) && e.evidence.length)) p.push('state chatgpt-review needs evidence of an open review request (issue/PR packet), not a past mention');
  if (e.state === 'nathan-decision' && e.next !== 'nathan') p.push('state nathan-decision requires next=nathan');
  if (e.state === 'nathan-decision' && !['blocking', 'optional'].includes(e.decision)) p.push('nathan-decision needs decision = blocking|optional');
  if (e.decision && e.state !== 'nathan-decision') p.push('decision is only for state nathan-decision');
  if (e.next === 'nathan' && e.state && !['nathan-decision', 'backlog', 'finished', 'unverified'].includes(e.state)) p.push(`next=nathan with state ${e.state} (an owner decision must be state nathan-decision)`);
  if (e.evidence !== undefined && !Array.isArray(e.evidence)) p.push('evidence must be an array');
  // an unparsable `verified` is NOT a validity problem: it stays a visible flag in classifyCurrent (old shape stays readable)
  return p;
}


/**
 * Classify one parsed request from its current.json entry. ctx = { has, isOnMain, isLive, liveKnown, now }.
 * Git facts never decide the category; they only produce discrepancies against what the entry claims.
 */
export function classifyCurrent(r, entry, ctx = {}) {
  const res = { stage: 'unverified historical', actor: 'unknown', state: 'unverified', bucket: 'unknown', blocker: null, nextAction: '', decision: null, verified: null, hasEntry: false, flags: [], discrepancies: [], shas: [], sha: '', entryEvidence: [] };
  const shas = shasIn([r.shaCol, r.merged, r.liveCol].join(' ')).filter(s => ctx.has?.(s));
  res.shas = shas; res.sha = shas[shas.length - 1] || '';
  if (r.quality !== 'ok') res.flags.push('row format: ' + r.quality);
  if (!entry) { res.flags.push('no current-state entry in current.json: unverified historical (old notes are history, not status)'); return res; }
  const problems = validateEntry(entry);
  if (problems.length) { res.flags.push('current.json entry is invalid, row treated as unverified historical: ' + problems.join('; ')); return res; }
  res.hasEntry = true; res.stage = entry.stage; res.actor = entry.next; res.state = entry.state; res.bucket = CATEGORY[entry.state];
  res.blocker = entry.blocker || null; res.nextAction = entry.action || ''; res.decision = entry.decision || null; res.verified = entry.verified || null;
  res.entryEvidence = Array.isArray(entry.evidence) ? entry.evidence.map(String) : [];
  // consistency checks only (never override the entry)
  if (['finished', 'abandoned', 'superseded'].includes(entry.state) && entry.next !== 'none') res.flags.push(`state ${entry.state} but next is ${entry.next}`);
  if (['ready', 'executing', 'background'].includes(entry.state) && ['none', 'unknown'].includes(entry.next)) res.flags.push(`state ${entry.state} but next party is ${entry.next}`);
  if (['dependency', 'capacity'].includes(entry.state) && !entry.blocker) res.flags.push(`state ${entry.state} but no blocker text recorded`);
  const vt = parseVerified(entry.verified);
  if (Number.isNaN(vt)) res.flags.push('entry has no parsable verified timestamp');
  else if (ctx.now && ctx.now - vt > 3 * 86400000) res.flags.push(`entry last verified ${Math.floor((ctx.now - vt) / 86400000)} days ago`);
  if (shas.length) {
    if (entry.stage === 'merged' && !shas.some(s => ctx.isOnMain?.(s))) res.discrepancies.push('current.json says merged; none of the shas in the ledger row is on origin/main (may be rewritten or squashed)');
    if (entry.stage === 'live' && ctx.liveKnown && !shas.some(s => ctx.isLive?.(s))) res.discrepancies.push('current.json says live; none of the shas in the ledger row is an ancestor of the live build');
  }
  return res;
}

/** One short NON-STATUS hint from the old ledger shape, for the row detail only. */
export function ledgerHint(r) {
  if (r.shape === 'closed4') return 'Historical: the old "Closed" table lists this row as seen on live.';
  if (/\bCLOSED\b/.test([r.merged, r.liveCol, r.next].join(' '))) return 'Historical: old notes contain the word CLOSED.';
  return '';
}

/** Decisions list: ONLY entries with next=nathan (state nathan-decision). W-table questions without an entry are reconciliation, not decisions. */
export function buildDecisions(requests, waiting = [], entries = {}) {
  const decisions = requests.filter(r => r.actor === 'nathan' && r.bucket === 'me').map(r => ({
    id: r.key, question: r.ask, asked: r.asked, recommendation: '', source: 'current.json (next = nathan)', next: r.nextAction, blocker: r.blocker,
    kind: r.decision === 'blocking' ? 'blocking approved development' : 'optional proposal', verified: r.verified, evidence: r.evidence,
  }));
  const ids = new Set(requests.map(r => r.id));
  const recon = waiting.filter(w => !entries[w.id]).map(w => ({ id: w.id, notes: [`"Waiting on Nathan" table question ${w.id} has no current.json entry, so it is not listed as a decision: ${w.question.slice(0, 120)}`] }));
  return { decisions, recon, orphanEntries: Object.keys(entries).filter(k => !k.startsWith('W') && !ids.has(k.replace(/#\d+$/, ''))) };
}


// ---------------------------------------------------------------------------------------------------------------------------
// COMMITMENT ACCOUNTING (R391, revision 4: research/audits/accounting-rule-plan-2026-12-15.md)
// ONE pure, read-only rule: every known commitment gets a disposition, the quality of its evidence, a reason and a reference to the
// existing record. If the evidence does not support a disposition the answer is "unaccounted". Silence is never completion and never
// failure; "cannot observe" is never "not active". No I/O and no clock in here: time arrives as evidence.now (ISO), and every age is
// computed from evidence timestamps on each call. The dashboard calls account() again with the same evidence, a fresh `now` and its own
// `sessions`; scripts/accounting-evidence.mjs gathers the evidence from git and the records.
export const ACCOUNTING_LIMITS = { recentHours: 48, deferralDays: 14, start: '2026-12-15', sessionFreshMinutes: 10, checkDays: 7 }; // settings, not proof of anything
export const GROUPS = ['neglected', 'check', 'deferred', 'no-evidence'];
const GENERIC_REASON = /^(capacity|no capacity|waiting|busy|later|backlog|todo|tbd|none|n\/a|low priority|not now)\.?$/i;
const PLACE = /priority \d+|\d+ of \d+|\border\b|\bafter\b|batched with|\bbehind\b|next in|\btier\b/i;
const DONE_STATES = ['finished', 'abandoned', 'superseded'];
const LIVE_EVIDENCE = /\blive\b[^|]{0,25}\b\d{4}\b|\bbuild \d{4}[^|]{0,40}\blive\b|closed live|live check[^|]{0,20}(ok|pass|done)|screens\/[^|]*live/i;

/** Does the row itself record a live check? Only its closing cells count (a numbered live build, or live words in merged/live/next), never the ask text. */
export const rowShowsLive = r => !!r && (/^live build \d{3,5}\b/.test(r.liveCol || '') || LIVE_EVIDENCE.test([r.merged, r.liveCol, r.next].join(' ')));
const ms = t => { const n = typeof t === 'number' ? t : Date.parse(t); return Number.isFinite(n) ? n : NaN; };
const clip = (s, n = 140) => { s = cell(s); return s.length > n ? s.slice(0, n - 3) + '...' : s; };
const ago = (nowMs, t) => { const d = (nowMs - ms(t)) / 86400000; return d >= 2 ? `${Math.floor(d)} days ago` : `${Math.max(0, Math.round(d * 24))} h ago`; };

/** Date a row was logged from its "asked" cell (MM-DD, or ISO); the year is inferred from `nowMs`. NaN when not readable. */
export function rowDate(asked, nowMs) {
  const t = String(asked || '').trim(); let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = /^(\d{2})-(\d{2})/.exec(t); if (!m || !Number.isFinite(nowMs)) return NaN;
  const y = new Date(nowMs).getUTCFullYear(); let d = Date.UTC(y, +m[1] - 1, +m[2]);
  if (d > nowMs + 86400000) d = Date.UTC(y - 1, +m[1] - 1, +m[2]);
  return d;
}

/** Ids that more than one record claims (a repeated row, or a row saying another id was reused or renumbered). Map id -> reasons.
 *  Commits and failed branches name only an id, so for these ids they are never attached to a record by guess (R275). */
export function idConflicts(requests) {
  const out = new Map(), add = (id, why) => { out.set(id, [...(out.get(id) || []), why]); };
  const count = new Map(); for (const r of requests) count.set(r.id, (count.get(r.id) || 0) + 1);
  for (const [id, n] of count) if (n > 1) add(id, `${id} appears in ${n} rows of requests.md`);
  for (const r of requests) {
    const t = String(r.ask || '');
    for (const m of t.matchAll(/(?:\(was|renumbered[^)]{0,40}?from a duplicate)\s+(R\d+)\b/gi)) if (m[1] !== r.id) add(m[1], `${r.id} says ${m[1]} was reused or renumbered`);
    for (const m of t.matchAll(/\b(R\d+)\b[^.;|]{0,40}\b(?:a number then reused|reused for)\b/gi)) if (m[1] !== r.id) add(m[1], `${r.id} says ${m[1]} was reused`);
  }
  return out;
}

/** What the observed sessions are worth for ONE commitment. sessions = {observedAt, linked:[{id,title,basis,lane,runtime,lastActivityAt}]} or absent.
 *  Absent = cannot observe. The sender includes `sessions` only when a chat is linked (lanes.json) and the observation is fresh; an empty `linked`,
 *  an unreadable or future observedAt, or one older than L.sessionFreshMinutes is NOT an observation (R391 R4: never proof of inactivity).
 *  A lane link says the LANE is busy, not that it is busy with this commitment: it proves activity only when the lane carries exactly this one
 *  open commitment (evidence.laneShare.count === 1). All linked chats idle/stale = a negative observation at observedAt; any working chat = positive. */
export function observeSessions(sessions, laneShare, nowMs = NaN, L = ACCOUNTING_LIMITS) {
  if (!sessions || !Array.isArray(sessions.linked)) return { seen: false, active: false, note: '' };
  const at = ms(sessions.observedAt);
  if (!Number.isFinite(at)) return { seen: false, active: false, note: 'the session observation has no readable time, so it is not used' };
  if (Number.isFinite(nowMs)) {
    const min = (nowMs - at) / 60000;
    if (min < -1) return { seen: false, active: false, note: 'the session observation is dated after evidence.now, so it is not used' };
    if (min > L.sessionFreshMinutes) return { seen: false, active: false, stale: true, note: `the session observation is ${Math.round(min)} min old (limit ${L.sessionFreshMinutes}), so it is not used` };
  }
  const list = sessions.linked;
  if (!list.length) return { seen: false, active: false, none: true, note: 'no chat is linked to this commitment: that is "cannot observe", never proof of inactivity' };
  const direct = list.filter(x => x.basis !== 'lane' && x.runtime === 'working');
  if (direct.length) return { seen: true, active: true, at: direct[0].lastActivityAt || sessions.observedAt, note: `a linked session is working (${clip(direct[0].title || direct[0].id, 60)})` };
  const lane = list.filter(x => x.basis === 'lane' && x.runtime === 'working');
  if (lane.length) {
    const n = laneShare?.count;
    if (n === 1) return { seen: true, active: true, at: lane[0].lastActivityAt || sessions.observedAt, note: `lane ${lane[0].lane} is working and carries only this open commitment (it may still be on something not recorded)` };
    return { seen: false, active: false, note: `lane ${lane[0].lane} is working, but it carries ${n > 1 ? n + ' open commitments' : 'an unknown number of commitments'}, so a busy lane is not proof for this one` };
  }
  const states = [...new Set(list.map(x => x.runtime || 'unknown'))];
  return { seen: true, active: false, at: sessions.observedAt, note: `linked ${states.join('/')} at ${sessions.observedAt}: that is inactivity or unknown, not a finding that the work is done or stuck` };
}

/** Is a capacity deferral valid (authorized, owed, credible reason, a place in the order, re-confirmed within the limit)? */
export function deferralCheck(e, nowMs, L = ACCOUNTING_LIMITS) {
  const reason = cell(e.blocker || e.reason || '');
  if (!reason || reason.length < 12 || GENERIC_REASON.test(reason)) return { valid: false, why: 'no credible reason recorded (blocker is empty or generic)', reason };
  if (!(e.tier != null && e.tier !== '') && !e.objective && !PLACE.test(reason)) return { valid: false, why: 'a reason but no place in the order (no tier, objective or priority)', reason };
  const v = parseVerified(e.verified); if (Number.isNaN(v)) return { valid: false, why: 'deferral has no readable re-confirmation date', reason };
  const days = (nowMs - v) / 86400000;
  if (days > L.deferralDays) return { valid: false, stale: true, why: `deferral last re-confirmed ${Math.floor(days)} days ago (limit ${L.deferralDays})`, reason };
  return { valid: true, reason, since: e.verified };
}

/** account(commitment, evidence) -> { id, disposition, group, evidence, reason, record, since }. PURE.
 *  commitment: { id, key?, lane? }  (one per RECORD: a reused id is two commitments)
 *  evidence: { now(ISO), row?, entry?, conflict?:[why], commits?:[{sha,at,subject,work}], failed?:[{ref,sha,at,subject,content:'on-main'|'in-ready'|'not-on-main'|'unknown',titleOnMain}],
 *              discrepancies?:[text], sessions?, laneShare?:{lane,count}, standing?:{id,state}, openQuestion?:bool, readErrors?:[{source,problem}], limits?,
 *              negativeCheck?:{id,path,date,scope} (a recorded check that THIS id is not started/active), closure?:{successors:{id:{exists,ambiguous}}, evidenceShas:[{sha,onMain,namesId}]},
 *              decisions?:[{date,status}] (decisions.md rows naming this id), orphan?:bool (current.json entry with no row), carriedBy?, shas?, watchers? }
 *  row.kind 'decision' | 'submission' | 'universe' marks a commitment the universe pass found with no record (R391 R1); it is always a check.
 *  disposition: completed | cancelled | superseded | active | waiting | deferred | not-authorized | unaccounted
 *  group: neglected | check | deferred | no-evidence | null.  evidence quality: verified | observed | reported | none | conflicting */
export function account(commitment, ev = {}) {
  const id = commitment.id, key = commitment.key || id, L = { ...ACCOUNTING_LIMITS, ...(ev.limits || {}) };
  const nowMs = ms(ev.now), row = ev.row || null, entry = ev.entry && typeof ev.entry === 'object' ? ev.entry : null;
  const problems = entry ? (entry.__unreadable ? [entry.__unreadable] : validateEntry(entry)) : [], ok = !!entry && !problems.length;
  const state = ok ? entry.state : null, stage = ok ? entry.stage : null;
  const record = row?.record || [row ? `research/requests.md ${row.key || id}` : null, entry ? `research/chatgpt/current.json ${key}` : null].filter(Boolean).join('; ') || `research/requests.md ${id}`;
  const gitErrs = (ev.readErrors || []).filter(e => /^git(:|$)/.test(e.source)), gitDown = gitErrs.length > 0; // any failed git read: no conclusion that needs git is confirmed
  const conflict = ev.conflict || [], rawCommits = ev.commits || [], rawFailed = ev.failed || [];
  const commits = conflict.length ? [] : rawCommits, failed = conflict.length ? [] : rawFailed;
  const unattached = conflict.length ? rawCommits.length + rawFailed.length : 0;
  const extra = [];
  const item = (disposition, group, evidence, reason, since = null) => {
    if (disposition === 'unaccounted' && !group) group = 'check'; // an unknown record is never shown as nothing-to-show
    if (ev.orphan && !row) { extra.push(`current.json entry ${key} has no row in requests.md or the Waiting table (reconcile it)`); if (!group || group === 'no-evidence' || group === 'deferred') group = 'check'; }
    if (gitDown && disposition === 'completed') { extra.push(`git could not be fully read (${[...new Set(gitErrs.map(e => e.source))].join(', ')}), so stranded or unlanded work cannot be excluded`); group = 'check'; evidence = 'conflicting'; }
    // overlays that apply to every answer: an unreadable entry and an id conflict stay visible, whatever else is known
    if (entry && problems.length) { extra.push(`status entry ${key} is unreadable (${clip(problems.join('; '), 160)})`); if (!group || group === 'no-evidence' || group === 'deferred') group = 'check'; if (evidence === 'none') evidence = 'conflicting'; }
    if (unattached) { extra.push(`${unattached} commit(s) or failed branch(es) name ${id}, which more than one record uses (${clip(conflict.join('; '), 90)}); they are not attached to any record by guess`); if (!group || group === 'no-evidence' || group === 'deferred') group = 'check'; evidence = 'conflicting'; }
    if (disposition === 'completed' && group) disposition = 'unaccounted'; // completed means group null: a completed record with a problem is not completed
    return { id: key, disposition, group, evidence, reason: clip([reason, ...extra].filter(Boolean).join('; '), 420), record, since };
  };
  if (!Number.isFinite(nowMs)) return item('unaccounted', 'check', 'none', 'no usable evidence.now: nothing can be dated, so nothing is concluded');
  // 0. the universe pass found a commitment with no record, or a source it could not read: always a check, never silence (R391 R1)
  if (row && ['decision', 'submission', 'universe'].includes(row.kind)) return item('unaccounted', 'check', row.kind === 'universe' ? 'none' : 'reported', row.reason, row.at || null);
  const entryEvidence = ok && Array.isArray(entry.evidence) ? entry.evidence.map(String) : [];
  const dateOf = t => ms(t);
  const startMs = Date.parse(L.start + 'T00:00:00Z');
  const verifiedMs = ok ? parseVerified(entry.verified) : NaN;
  const isNew = ok && Number.isFinite(verifiedMs) && verifiedMs >= startMs; // new or changed since the rule started: needs a specific basis; older closures stay "reported"
  // R4: Confirmed neglected needs a recorded negative check that names THIS id, with a date and a scope (not merely a link to an audit file)
  const nc = ev.negativeCheck || null, ncMs = nc ? ms(nc.date) : NaN;
  const ncOwn = !!nc && (nc.id === id || nc.id === key) && !!cell(nc.path) && cell(nc.scope).length >= 8 && Number.isFinite(ncMs) && ncMs <= nowMs + 60000;
  const ncStale = ncOwn && (nowMs - ncMs) / 86400000 > L.checkDays;
  const negOk = ncOwn && !ncStale;
  const ncText = nc ? `${nc.path}, ${nc.date}: ${clip(nc.scope, 70)}` : '';
  const rowMs = rowDate(row?.asked || (/^\d{2}-\d{2}$/.test(row?.ask || '') ? row.ask : ''), nowMs); // a row misfiled in a 4-cell table carries its date in the ask cell
  const loggedSince = Number.isFinite(rowMs) && rowMs >= startMs;
  const obs = observeSessions(ev.sessions, ev.laneShare, nowMs, L);
  const open = failed.filter(f => f.content === 'not-on-main');
  const missing = open.filter(f => !f.titleOnMain), titleOnly = open.filter(f => f.titleOnMain), queued = failed.filter(f => f.content === 'in-ready'), unknownF = failed.filter(f => f.content === 'unknown');
  const newestFailed = open.reduce((m, f) => Math.max(m, dateOf(f.at) || 0), 0);
  const newer = commits.filter(c => c.work && dateOf(c.at) > newestFailed);
  const recentAll = commits.filter(c => c.work && (nowMs - dateOf(c.at)) / 3.6e6 < L.recentHours).sort((a, b) => dateOf(b.at) - dateOf(a.at));
  // a recent commit is progress, but it does not hide a check: not when a recorded negative check is dated after it, and not when a fresh observation of idle chats is newer than it
  const recent = recentAll.filter(c => !(negOk && dateOf(c.at) <= ncMs) && !(obs.seen && !obs.active && ms(obs.at) > dateOf(c.at)));
  const codeOpen = open.filter(f => f.work !== false); // a failed commit with no code in it is a records merge, not built work
  const builtNote = open.length ? `${codeOpen.length ? 'built work' : 'records'} not on main (${[...new Set(open.map(f => f.ref))].slice(0, 2).join(', ')}${newer.length ? `; ${newer.length} newer commit(s) for ${id} do not contain it` : ''})` : '';
  // R3: the owner's decision is recorded: a quoted owner decision in the note, or a confirmed decisions.md row that names this id
  const noteText = ok ? [entry.note, entry.action, entry.reason].filter(Boolean).join(' ') : '';
  const ownerWords = (/"[^"]{10,}"/.test(noteText) && /nathan/i.test(noteText)) || (ev.decisions || []).some(d => !/unconfirmed|relayed/i.test(String(d.status || '')));
  const idRe = new RegExp('\\b' + id.replace(/#\d+$/, '') + '\\b');
  const idPath = x => /^[\w./-]+\.[a-z]{2,4}$/i.test(x) && idRe.test(x); // a file path that names this request
  const noNewWork = !commits.some(c => c.work && dateOf(c.at) > ncMs);

  // 1. his words or a successor close it; superseded is not completed
  if (ok && (state === 'superseded' || state === 'abandoned')) {
    const succ = [...new Set(noteText.match(/\bR\d+\b/g) || [])].filter(x => x !== id), kind = state === 'superseded' ? 'superseded' : 'cancelled';
    if (!isNew) { // an old closure stays as reported
      if (succ.length || /nathan|"/i.test(noteText)) return item(kind, null, 'reported', `marked ${state}${succ.length ? `; successor ${succ.join(', ')} is accounted for on its own row` : ''}: ${clip(noteText, 100)}`, entry.verified);
      return item('unaccounted', 'check', 'reported', `marked ${state} but no successor is named and none of his words are recorded`, entry.verified);
    }
    const sv = ev.closure?.successors || {}, goodSucc = succ.filter(x => sv[x]?.exists && !sv[x].ambiguous);
    if (goodSucc.length) return item(kind, null, 'reported', `marked ${state}; successor ${goodSucc.join(', ')} has its own record and is accounted for there: ${clip(noteText, 100)}`, entry.verified);
    if (ownerWords) return item(kind, null, 'reported', `marked ${state} on his recorded decision: ${clip(noteText, 100)}`, entry.verified);
    return item('unaccounted', 'check', 'reported', `marked ${state} but ${succ.length ? `the named successor ${succ.join(', ')} has no unambiguous record` : 'no successor is named'} and no quoted decision of his or decisions.md row names this request`, entry.verified);
  }
  // 2. a standing objective is accounted for by its work items, not by itself (R312)
  if (ok && ev.standing?.state === 'active' && ['capacity', 'ready', 'executing'].includes(state)) return item('active', null, 'reported', `standing objective ${ev.standing.id} is active; its items are accounted for on their own rows, so it is never "neglected"`, entry.verified);
  // 2b. his own hold: he parked it on purpose, so built-but-unlanded work does not make it a discrepancy; a hand-set hold with no recorded decision of his is a claim to check
  if (ok && state === 'backlog' && stage === 'held') {
    if (isNew && !ownerWords) return item('unaccounted', 'check', 'reported', `marked held but no quoted decision of his and no decisions.md row names this request${entry.note ? ': ' + clip(entry.note, 80) : ''}`, entry.verified);
    return item('deferred', null, 'reported', `held${entry.note ? ': ' + clip(entry.note, 100) : ' (hand-set hold)'}; he parked it, so it is not an owed commitment${builtNote ? '; ' + builtNote : ''}`, entry.verified);
  }
  // 3. observed work
  if (obs.active) return item('active', null, 'observed', `${obs.note}${builtNote ? '; ' + builtNote : ''}`, obs.at || null);
  if (ev.watchers && ev.watchers.some(w => w.alive)) return item('active', null, 'observed', 'continues by itself: a dependency watcher is alive (it may not wake the chat)', null);
  // 4. a valid deferral keeps authorized work in the order (built-but-unlanded work is still named)
  const def = ok && state === 'capacity' && entry.next === 'claude' ? deferralCheck(entry, nowMs, L) : null;
  if (def?.valid) return item('deferred', 'deferred', 'reported', `${clip(def.reason, 150)}; re-confirmed ${ago(nowMs, def.since)}${builtNote ? '; ' + builtNote : ''}`, def.since);
  // 4b. queued CODE continues by itself, but only after an open question and a valid deferral: a queued records commit adds nothing; queued is queued, not proof of anything running
  const codeQueued = queued.filter(f => f.work !== false);
  if (ok && state === 'nathan-decision' && codeQueued.length) return item('waiting', null, 'reported', `question to him, still open: ${clip(entry.question || entry.action, 120)}; owner nathan; queued code ${codeQueued[0].ref} is inside a queued entry`, entry.verified);
  if (codeQueued.length && !missing.length) return item('active', null, 'observed', `continues by itself: ${codeQueued[0].ref} is inside a queued entry (queued, not landed)`, codeQueued[0].at || null);
  // 5. built work that is not on main stays open until its content lands or it is superseded
  const authorizedStage = ok && ['approved', 'implementing', 'verifying', 'queued', 'merged'].includes(stage);
  const owed = ok && entry.next === 'claude' && ['capacity', 'ready'].includes(state) && authorizedStage;
  // Confirmed neglected: owed, a recorded negative check for THIS id (dated, scoped, fresh), nothing newer than that check, readable git, no valid or stale deferral.
  // Sessions never confirm it: absent or empty `linked` is "cannot observe"; a positive observation already returned above.
  const confirmable = owed && negOk && noNewWork && !gitDown && !(def && (def.valid || def.stale)); // a stale deferral is re-checked, not declared neglected
  const whyNot = !owed ? '' : gitDown ? 'git cannot be fully read, so nothing is confirmed' : !nc ? 'no recorded check naming this request' : !ncOwn ? `the recorded check (${nc.path}) does not name this request with a date and scope` : ncStale ? `the recorded check is ${ago(nowMs, nc.date)}, older than ${L.checkDays} days` : !noNewWork ? 'a code commit is newer than the recorded check' : '';
  if (missing.length || titleOnly.length || unknownF.length) {
    if (ok && state === 'nathan-decision') return item('waiting', 'check', 'reported', `question to him, still open: ${clip(entry.question || entry.action, 120)}; owner nathan; also ${missing.length ? builtNote : unknownF.length ? 'a failed branch that could not be compared with main' : 'a same-title match on main that is not proof'}`, entry.verified); // an open question is never hidden by a failed branch
    const why = missing.length ? builtNote : titleOnly.length ? `the same title is on main but the content is not proven (${[...new Set(titleOnly.map(f => f.ref))].slice(0, 2).join(', ')}); a matching title is not a landing` : `a failed branch (${[...new Set(unknownF.map(f => f.ref))].slice(0, 2).join(', ')}) could not be compared with main (patch ids unreadable): neither landed nor stranded is known`;
    if (missing.some(f => f.work !== false) && confirmable) return item('unaccounted', 'neglected', 'observed', `${why}; owed to him and checked by a coordinator (${ncText}); ${def ? def.why : 'no deferral'}`, entry.verified);
    return item('unaccounted', 'check', missing.length ? 'observed' : 'conflicting', why);
  }
  if (ev.discrepancies?.length) return item('unaccounted', 'check', 'conflicting', `records contradict git: ${clip(ev.discrepancies.join('; '), 200)}`, ok ? entry.verified : null);
  // 6. entry-based answers
  if (ok && state === 'finished') {
    const live = rowShowsLive(row) || LIVE_EVIDENCE.test(`${entry.note || ''} ${entry.action || ''}`);
    const cl = ev.closure || {};
    const shaBasis = (cl.evidenceShas || []).find(x => x.onMain && x.namesId) || (ev.carriedBy ? { sha: ev.carriedBy } : null) || (ev.shas || []).find(x => x.onMain);
    const pathBasis = entryEvidence.find(idPath);
    const basis = shaBasis ? `commit ${String(shaBasis.sha).slice(0, 8)} on main` : rowShowsLive(row) ? 'the row records a live check' : pathBasis ? `record ${clip(pathBasis, 60)} names this request` : '';
    if (!isNew ? (entryEvidence.length || live) : !!basis) return item('completed', null, ev.shas?.some(s => s.onLive === true) ? 'observed' : 'reported', `closed${isNew ? ' on ' + basis : entryEvidence.length ? ' with evidence ' + clip(entryEvidence[0], 70) : ''}${live ? '; the record shows a live check' : ''}${ev.carriedBy ? `; the row names an old branch sha, and ${String(ev.carriedBy).slice(0, 8)} from the entry's evidence (on main) carries the delivery` : ''}${ev.liveUnknown ? '; the deployed version could not be read, so this rests on the record, not on a live observation' : ''} (built, landed, live and accepted are separate facts; this is the record, not a part-by-part check)`, entry.verified);
    if (!isNew) return item('unaccounted', 'check', 'none', 'closed with no evidence and no live check on the row', entry.verified);
    return item('unaccounted', 'check', 'reported', `marked finished but nothing specific closes it: ${entryEvidence.length ? 'the evidence (' + clip(entryEvidence.join(', '), 70) + ') is not a commit on main that names this request, a live check on the row, or a record that names it' : 'no evidence'}`, entry.verified);
  }
  if (recent.length && !(ok && ['superseded', 'abandoned'].includes(state))) return item('active', null, 'observed', `recent progress: code commit ${recent[0].sha.slice(0, 8)} ${ago(nowMs, recent[0].at)} (a commit is progress, not proof anyone is working now)${obs.note ? '; ' + obs.note : ''}`, recent[0].at);
  if (ok) {
    const v = verifiedMs, days = (nowMs - v) / 86400000, hours = days * 24;
    if (state === 'nathan-decision') return item('waiting', null, 'reported', `question to him, still open: ${clip(entry.question || entry.action, 150)}; owner nathan`, entry.verified);
    if (['dependency', 'dependency-blocked', 'chatgpt-review'].includes(state)) {
      const reason = cell(entry.blocker || entry.note || ''), next = cell(entry.action || '');
      if (reason && next && !(days > L.deferralDays)) return item('waiting', null, 'reported', `${clip(reason, 120)}; owner ${entry.next}; next check: ${clip(next, 70)}`, entry.verified);
      return item('unaccounted', 'check', 'reported', `waiting state with ${!reason ? 'no named dependency' : !next ? 'no next check' : `a record ${Math.floor(days)} days old (limit ${L.deferralDays})`}`, entry.verified);
    }
    if (['background', 'background-job'].includes(state)) {
      if (days > L.deferralDays) return item('unaccounted', 'check', 'reported', `reported as a background job but the record is ${Math.floor(days)} days old`, entry.verified);
      if (ev.watchers && !ev.watchers.some(w => w.alive)) return item('unaccounted', 'check', 'conflicting', 'reported as a background job, but no job or watcher is observed running', entry.verified);
      if (hours > L.recentHours) return item('unaccounted', 'check', 'reported', `reported as a background job ${ago(nowMs, entry.verified)}; no process, watcher or session is observed, so it is only a claim`, entry.verified);
      return item('active', null, 'reported', `continues by itself (reported background job, record ${ago(nowMs, entry.verified)}); no process observed from here`, entry.verified);
    }
    if (state === 'executing') {
      if (obs.seen && !obs.active && hours > 2) return item('unaccounted', 'check', 'conflicting', `reported executing ${ago(nowMs, entry.verified)}, but ${obs.note}`, entry.verified);
      if (hours <= L.recentHours) return item('active', null, 'reported', `reported executing ${ago(nowMs, entry.verified)}; no session evidence here, so activity cannot be observed${obs.note ? '; ' + obs.note : ''}`, entry.verified);
      return item('unaccounted', 'check', 'reported', `reported executing ${ago(nowMs, entry.verified)}; nothing observed, no commits in ${L.recentHours} h, and sessions ${obs.seen ? 'show no work' : 'cannot be observed here'}`, entry.verified);
    }
    if (['capacity', 'ready'].includes(state)) {
      const why = def ? def.why : state === 'ready' ? 'state ready with no lane and no hold' : 'not a valid deferral';
      if (confirmable) return item('unaccounted', 'neglected', 'reported', `owed to him, not started, not active, no valid deferral (${why}); negative check recorded (${ncText})${obs.seen ? '; ' + obs.note : ''}`, entry.verified);
      if (owed) return item('unaccounted', 'check', 'reported', `owed to him with no valid deferral (${why}); not confirmed neglected: ${whyNot}${obs.note ? '; ' + obs.note : ''}`, entry.verified);
      return item('unaccounted', 'check', 'reported', `${state} with next=${entry.next} at stage ${stage}: ${why}`, entry.verified);
    }
    if (state === 'backlog') {
      return item('not-authorized', null, 'reported', 'a proposal or backlog item that is not authorized; never counted as neglected', entry.verified);
    }
  }
  // 7. no usable entry: the row and git are all there is. Silence is neither completion nor failure.
  if (ev.openQuestion) return item('waiting', null, 'reported', 'a question to him is still open in the Waiting table (the status record cannot say otherwise)', null);
  if (row?.kind === 'waiting') return item('waiting', null, 'reported', `question to him: ${clip(row.question, 120)}; owner nathan`, Number.isFinite(rowMs) ? new Date(rowMs).toISOString() : null);
  if (rowShowsLive(row)) return item('completed', null, 'reported', 'the row records a live check (no status entry; recorded only)', null);
  const since = Number.isFinite(rowMs) ? new Date(rowMs).toISOString() : null;
  if (loggedSince) return item('unaccounted', 'check', 'none', `logged ${row.asked || row.ask} (on or after ${L.start}) with ${entry ? 'no usable status' : 'no status entry'}, no landed work and no deferral: it needs an owner and an action or a valid deferral`, since);
  return item('unaccounted', 'no-evidence', 'none', `no status entry and no evidence either way${entry ? ' (entry is unverified historical)' : ''}`, since);
}

/** The exact object the dashboard reads. items = account() results; meta = { sourceTime, sourceRevision, readErrors:[{source,problem,lastGoodAt}] }. */
export function projectAccounting(items, meta = {}) {
  const counts = Object.fromEntries(GROUPS.map(g => [g, 0]));
  for (const i of items) if (i.group && g_ok(i.group)) counts[i.group]++;
  return { sourceTime: meta.sourceTime ?? null, sourceRevision: meta.sourceRevision ?? null, upstreamRevision: meta.upstreamRevision ?? null, readErrors: (meta.readErrors || []).map(e => ({ source: e.source, problem: e.problem, lastGoodAt: e.lastGoodAt ?? null })), counts, items };
}
const g_ok = g => GROUPS.includes(g);
