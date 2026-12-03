// Shared, PURE parsing + classification for research/requests.md, decisions.md and lanes.json (no git, no network, no fs).
// Used by scripts/control-center.mjs (dashboard snapshot) and test/controlcenter.test.ts. scripts/status.mjs is unchanged.
//
// SCHEMA VARIATIONS found in research/requests.md (inspected 2026-12-03):
//   open8   | R# | asked | ask | chat | branch/sha | merged | live check | next |      (254 rows; main "## Open" table)
//   openN   same but a stray unescaped pipe in a cell gives 9-10 cells: id, asked, ask(first) ... last 5 = chat..next (approximate)
//   closed4 | R# | ask | live build | screenshot |                                       ("## Closed" table)
//   short   | R# | date | ask text ... | [lane] | [status] |   rows appended after the Closed table (3-7 cells, free-form)
//   waiting | W# | question | asked | recommendation |                                  ("## Waiting on Nathan")
//   Also: open-shaped rows sitting inside the Closed section (text says CLOSED / LIVE); duplicate ids (R275, R282).
//
// STAGE x NEXT-ACTOR MAPPING, source precedence (first match wins; every call records which rule fired in `why`):
//   1. closed4 row                                   -> stage closed (live+shot)            actor none      bucket finished
//   2. text "CLOSED" in next/live/merged             -> closed (with evidence) or closed-nobuild (false alarm / settled / not pursued...)
//   3. git: sha on live build                        -> live        (actor claude if "check pending", else unknown)
//   4. git: sha on origin/main                       -> merged      actor system (deploy)    bucket system
//   5. git: sha in ready/ or failed/ ref             -> queued (system) | failed (recovered if patch-equivalent on main, else UNKNOWN)
//   6. text says live ("LIVE (build N")             -> live (ledger claim; no sha to verify) flagged
//   7. text says NOT approved / not started          -> backlog                              actor unknown   bucket backlog
//   8. text says waits on / ask / blocked on Nathan  -> stage held|blocked                   actor nathan    bucket me
//   9. sha present but not found in git              -> unverified (missing/unknown sha)      actor unknown
//  10. lane named and lane active in lanes.json      -> implementing (COORDINATOR-REPORTED)  actor claude
//  11. lane named, not in lanes.json                 -> unverified (old lane assignment)     actor unknown   (never "implementing")
//  12. nothing                                       -> unknown
// Actor is never guessed: only explicit words set it (Nathan/ChatGPT/Claude/coordinator), git state sets "system".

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

const NATHAN_RE = /(waits? on nathan|waiting on nathan|awaiting nathan'?s?|ask nathan|blocked on nathan|needs nathan'?s?|nathan to (decide|confirm|review|approve)|for nathan'?s? (review|decision|yes))/i;
const CHATGPT_RE = /(awaiting chatgpt|waits? on chatgpt|waiting on chatgpt|chatgpt (to )?review|for chatgpt review|chatgpt reply)/i;
const CLAUDE_RE = /(\bC\d+ (merges|checks|rechecks|starts)|coordinator (merges|checks|rechecks|to )|live check pending|pending push|recheck\b|lane started|\bbuilt;)/i;
const NOBUILD_RE = /(false alarm|settled by|settled by the|not pursued|abandon|superseded|rejected|no work|stays? as is|won'?t fix|dropped|no change)/i;
const BACKLOG_RE = /(not approved|not started|\bbacklog\b|\bparked\b|status: proposed|\bproposed\b)/i;
const HELD_RE = /\b(held|on hold|paused|shelved)\b/i;
const LIVE_RE = /\bLIVE\b|live at \d+|live at build/;

/** Parse research/requests.md text into {requests, waiting, errors}. Never throws on odd rows; flags them instead. */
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

const BUCKET_FOR = { finished: 'finished', closed_nobuild: 'closed_nobuild', me: 'me', chatgpt: 'chatgpt', claude: 'claude', system: 'system', backlog: 'backlog', unknown: 'unknown' };

/**
 * Classify one parsed request.
 * ctx = { has(sha)->bool, isOnMain(sha)->bool, isLive(sha)->bool, queue(sha)->{kind:'ready'|'failed', ref, recovered:true|false|null}|null,
 *         liveKnown:boolean, lanes:[{id,status}] }  (all git facts injected, so tests need no repo)
 */
export function classify(r, ctx) {
  const res = { stage: 'unknown', actor: 'unknown', bucket: 'unknown', nextAction: '', why: '', discrepancies: [], flags: [], shas: [], sha: '', where: '' };
  const text = r.evidenceText;
  const state = [r.merged, r.liveCol, r.next].join(' ');
  // the ledger is not strict about which column holds the sha: take every sha in sha/merged/live cells, plus shas named after "merged" in the next-step text
  const afterMerged = [...String(r.next).matchAll(/(?<![a-z])(?:merged|landed)(?: as)?[ ]+(?:[(][^)]*?)?((?:[0-9a-f]{7,40}(?![0-9a-z])[, ]*)+)/gi)].flatMap(m => shasIn(m[1]))
    .concat([...String(r.next).matchAll(/(?<![0-9a-z])([0-9a-f]{7,40})(?![0-9a-z])[^;|]{0,40}?(?<![a-z])merged(?![- ]*(?:=|no))/gi)].flatMap(m => shasIn(m[1])));
  const shas = [...new Set([...shasIn([r.shaCol, r.merged, r.liveCol].join(' ')), ...afterMerged])];
  const known = shas.filter(s => ctx.has(s));
  const unknownShas = shas.filter(s => !ctx.has(s) && /[a-f]/.test(s));
  res.shas = known;
  res.sha = known[known.length - 1] || '';
  res.nextAction = r.next && r.next !== '-' ? r.next : '';
  if (unknownShas.length) res.flags.push(`sha not found in local git: ${unknownShas.join(', ')}`);
  if (r.quality !== 'ok') res.flags.push('row format: ' + r.quality);
  // does the row still wait on Nathan? 'answered' = a later dated Nathan answer follows the waiting phrase in the same text
  const waitState = () => {
    const hits = [...state.matchAll(new RegExp(NATHAN_RE.source, 'gi'))];
    if (!hits.length) return 'no';
    const waitAt = Math.max(...hits.map(m => m.index));
    const ans = [...state.matchAll(/Nathan (?:20[0-9]{2}-)?[0-9]{2}-[0-9]{2}[: ]+([^;]{0,60})/g)].filter(m => m.index > waitAt && !/stays waiting|still waiting|waiting/i.test(m[1]));
    return ans.length ? 'answered' : 'yes';
  };
  const ownerWait = waitState();
  const set = (stage, actor, bucket, why) => { if (ownerWait === 'yes' && ['live', 'merged', 'queued', 'built'].includes(stage)) { actor = 'nathan'; bucket = 'me'; why += '; the row text still names Nathan as the next actor (merged is not finished)'; } res.stage = stage; res.actor = actor; res.bucket = BUCKET_FOR[bucket]; res.why = why; return res; };
  const claimsMerged = /\bmerged\b/i.test(state) && !/not merged|never merged/i.test(state);

  // discrepancies: ledger claims vs git
  if (res.sha) {
    const claimsLive = LIVE_RE.test(r.liveCol) || /LIVE \(build/.test(state);
    if (claimsLive && ctx.liveKnown && !ctx.isLive(res.sha) && !res.shas.some(ctx.isLive)) res.discrepancies.push('ledger says LIVE; the listed sha is not an ancestor of the live build');
    if (claimsMerged && !res.shas.some(ctx.isOnMain)) res.discrepancies.push('ledger says merged; the listed sha is not on origin/main (it may have been squashed or rewritten)');
  }

  // 1 closed table
  if (r.shape === 'closed4') return set('closed', 'none', 'finished', 'closed table row: seen on live with a screenshot');
  // 2 explicit CLOSED in state text
  if (/\bCLOSED\b/.test(state) || /\bCLOSED\b/.test(r.next)) {
    if (NOBUILD_RE.test(state)) return set('closed-nobuild', 'none', 'closed_nobuild', 'text says CLOSED with no-build wording (false alarm / settled / not pursued)');
    return set('closed', 'none', 'finished', 'text says CLOSED');
  }
  if (r.shape === 'short' && /\bclosed (at that|on live)\b|\bclosed\b.*\bSB2 done\b/i.test(text)) return set('closed-nobuild', 'none', 'closed_nobuild', 'free-form row says closed at that point (partial; see ask text)');
  // 2b ledger says it was checked on live (row never moved to the Closed table): finished per the ledger's own rule, flagged as a ledger claim
  if (/(?<![a-z])LIVE (?:build )?[0-9]+[^;|]{0,40}?(?:checked|yes|good)|(?<![a-z])LIVE [(]build [0-9]+[^)]*checked/.test(state) && !/not live-checked|live check pending|not yet seen|inconclusive|recheck/i.test(state)) { res.flags.push('ledger claims a live check; row was not moved to the Closed table'); return set('live-checked', 'none', 'finished', 'text records a live check (ledger claim, not re-verified)'); }
  // 3-5 git
  const liveSha = res.shas.find(ctx.isLive);
  const mainSha = res.shas.find(ctx.isOnMain);
  const LC = /not live-checked|live check pending|unit-2 live check not recorded|live check not recorded|not eyeballed/i;
  if (liveSha && ctx.liveKnown) { res.sha = liveSha; const a = CLAUDE_RE.test(state) || LC.test(state) ? 'claude' : 'unknown'; return set('live', a, a, 'sha is an ancestor of the live build (live != closed: the ledger closes a row only on a live screenshot)'); }
  if (mainSha) { res.sha = mainSha; if (!ctx.liveKnown) { res.flags.push('live build unknown (version.json unreachable): merged-vs-live cannot be told'); return set('merged', 'unknown', 'unknown', 'sha is on origin/main; live state unknown'); } return set('merged', 'system', 'system', 'sha is on origin/main but not on the live build: deploy pending'); }
  for (const s of res.shas) {
    const q = ctx.queue(s);
    if (q?.kind === 'ready') { res.where = q.ref; return set('queued', 'system', 'system', 'sha is on a ready/ ref waiting for the merge queue'); }
    if (q?.kind === 'failed') {
      res.where = q.ref;
      if (q.recovered === true) return set('failed-recovered', 'unknown', 'unknown', 'failed/ ref whose patch is equivalent to commits already on main (recovered; not unrecovered work)');
      res.flags.push('failed/ ref: tip is not an ancestor of main and no equivalent patch was found; recovery UNKNOWN (not asserted lost)');
      return set('failed-unknown', 'unknown', 'unknown', 'failed/ ref; recovered-or-not is unknown');
    }
  }
  // 6 ledger-only live claim (no sha)
  if (LIVE_RE.test(r.liveCol) && /\bLIVE \(build|live at \d+/.test(state)) { res.flags.push('live claimed by the ledger text with no verifiable sha'); return set('live', 'unknown', 'unknown', 'ledger says LIVE; not verified against git'); }
  // 7 backlog
  const hasWork = res.shas.length || (r.chat && r.chat !== '-');
  if (BACKLOG_RE.test(state) || BACKLOG_RE.test(text.slice(-300))) {
    if (!/\bapproved\b/i.test(state) || /not approved/i.test(state)) return set('backlog', 'unknown', 'backlog', 'text says not approved / not started / proposed');
  }
  // 8 waits on Nathan
  if (ownerWait === 'answered') { res.discrepancies.push('text says it waits on Nathan, but a later dated Nathan answer is recorded in the same cell; probably already answered'); return set('answer-recorded', 'unknown', 'unknown', 'waiting phrase superseded by a later recorded Nathan answer; needs coordinator confirmation'); }
  if (ownerWait === 'yes' || (r.shape === 'short' && NATHAN_RE.test(r.next))) return set(HELD_RE.test(state) ? 'held' : 'blocked-on-owner', 'nathan', 'me', 'text names Nathan as the next actor');
  if (CHATGPT_RE.test(text)) return set('in-review', 'chatgpt', 'chatgpt', 'text names ChatGPT as the next actor');
  if (HELD_RE.test(state)) return set('held', 'unknown', 'unknown', 'held; ledger does not say who holds it');
  // 9 sha not in git
  if (shas.length && !known.length) return set('unverified', 'unknown', 'unknown', 'sha listed but absent from git (missing or unfetched)');
  // 10/11 lane
  const lane = (ctx.lanes || []).find(l => r.chat && new RegExp('\\b' + l.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(r.chat));
  if (known.length) return set('built', CLAUDE_RE.test(state) ? 'claude' : 'unknown', CLAUDE_RE.test(state) ? 'claude' : 'unknown', 'sha exists in git but is not on main or in the queue');
  if (lane && lane.status && !/^merged|^idle|^done/i.test(lane.status)) { res.flags.push('lane state is coordinator-reported (lanes.json), not verified'); return set('implementing', 'claude', 'claude', 'lane is listed as active in lanes.json (coordinator-reported)'); }
  if (hasWork) { res.flags.push('old lane assignment, lane not active in lanes.json; not treated as implementing'); return set('unverified', CLAUDE_RE.test(state) ? 'claude' : 'unknown', CLAUDE_RE.test(state) ? 'claude' : 'unknown', 'lane named but not active, no sha: historical / unverified'); }
  if (CLAUDE_RE.test(state)) return set('unverified', 'claude', 'claude', 'text names Claude/coordinator as next actor');
  return set('unknown', 'unknown', 'unknown', 'no stage evidence in the row');
}

export const BUCKET_LABEL = { me: 'Waiting on me', chatgpt: 'Waiting on ChatGPT', claude: 'Waiting on Claude', finished: 'Finished', system: 'System / blocked', backlog: 'Backlog / not approved', unknown: 'Unverified / unknown', closed_nobuild: 'Closed, no build' };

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

export function buildDecisions(waiting, requests) {
  const out = waiting.map(w => ({ id: w.id, question: w.question, asked: w.asked, recommendation: w.recommendation, source: 'Waiting on Nathan table', evidence: evidenceLinks(w.question + ' ' + w.recommendation) }));
  for (const r of requests) {
    if (r.bucket === 'me') out.push({ id: r.key, question: r.ask, asked: r.asked, recommendation: '', source: 'request row says it waits on Nathan', next: r.nextAction, evidence: r.evidence });
  }
  return out;
}
