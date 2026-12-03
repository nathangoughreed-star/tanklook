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
export const STATE_KEYS = ['ready', 'executing', 'background', 'chatgpt-review', 'nathan-decision', 'dependency', 'capacity', 'unverified', 'backlog', 'finished', 'abandoned', 'superseded'];
// execution state -> dashboard category (bucket). Exactly the owner's eleven categories.
export const CATEGORY = { ready: 'ready', executing: 'executing', background: 'background', 'chatgpt-review': 'chatgpt', 'nathan-decision': 'me', dependency: 'dependency', capacity: 'capacity', unverified: 'unknown', backlog: 'backlog', finished: 'finished', abandoned: 'abandoned', superseded: 'abandoned' };
export const BUCKET_LABEL = { ready: 'Ready to execute', executing: 'Actively executing', background: 'Background job running', chatgpt: 'Waiting on ChatGPT review', me: 'Waiting on my decision', dependency: 'Waiting on a dependency', capacity: 'Waiting for development capacity', unknown: 'Unverified historical', backlog: 'Backlog/not approved', finished: 'Finished', abandoned: 'Abandoned or superseded' };
export const BUCKET_ORDER = ['me', 'ready', 'executing', 'background', 'chatgpt', 'dependency', 'capacity', 'unknown', 'backlog', 'finished', 'abandoned'];
const NEEDS_ACTION = ['nathan', 'chatgpt', 'claude', 'system'];

/** Accept {requests:{...}}, {entries:{...}} or a plain id-keyed object; skip underscore/metadata keys. Returns {entries, updated}. */
export function parseCurrent(json) {
  const body = json && typeof json === 'object' ? (json.requests || json.entries || json) : {};
  const entries = {};
  for (const [k, v] of Object.entries(body)) if (!k.startsWith('_') && v && typeof v === 'object' && !Array.isArray(v) && /^[A-Z][\w#-]*$/.test(k)) entries[k] = v;
  return { entries, updated: json?.updated || json?._updated || null };
}

/** Returns a list of problems; empty = valid. A problem never throws: the row falls back to Unverified historical. */
export function validateEntry(e) {
  const p = [];
  if (!STAGES.includes(e.stage)) p.push(`stage "${e.stage}" is not one of ${STAGES.join('|')}`);
  if (!NEXT.includes(e.next)) p.push(`next "${e.next}" is not one of ${NEXT.join('|')}`);
  if (!STATE_KEYS.includes(e.state)) p.push(`state "${e.state}" is not one of ${STATE_KEYS.join('|')}`);
  if (NEEDS_ACTION.includes(e.next) && !String(e.action || '').trim()) p.push('action is required when next is nathan/chatgpt/claude/system');
  if (e.state === 'chatgpt-review' && !(Array.isArray(e.evidence) && e.evidence.length)) p.push('state chatgpt-review needs evidence of an open review request (issue/PR packet), not a past mention');
  if (e.state === 'nathan-decision' && e.next !== 'nathan') p.push('state nathan-decision requires next=nathan');
  if (e.state === 'nathan-decision' && !['blocking', 'optional'].includes(e.decision)) p.push('nathan-decision needs decision = blocking|optional');
  if (e.decision && e.state !== 'nathan-decision') p.push('decision is only for state nathan-decision');
  return p;
}

const parseVerified = v => { const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(String(v || '')); return m ? Date.parse(`${m[1]}T${m[2] || '00:00'}:00Z`) : NaN; };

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
