// DRY-RUN ONLY / FROZEN (Nathan 2026-12-03). Do not schedule, do not wire to any wake. Known blockers (ChatGPT review, WI1 writeup):
//   1 identity (even owner login + app slug) is not proof: a comment must never wake an agent or authorize work; 2 AI-round counter not persisted,
//   fetched window only; 3 no pagination; 4 cursor uses last created item, not max updated_at; 5 --commit marks IDs seen though nothing dispatched.
// ChatGPT -> Claude feedback poller, DRY RUN ONLY (WI1 Phase 2). Prints what it WOULD wake; wakes nothing, posts nothing.
//   node scripts/gh-feedback.mjs [--commit]     --commit records the seen IDs in the state file (default: read-only)
// No auth (public API, 60 req/h; this uses 2 per run). Offline or rate limited: says so, exits 0.
// Convention (tell ChatGPT): the FIRST LINE of a comment is `ACTION:` (needs a lane), `INFO:` (no reply, no wake), or `ASK:` (needs Nathan).
// No tag = treated as INFO (never wakes). Owner comments reset the AI-round counter. Roles: owner = Nathan; any other author = AI.
// Routing: issue number -> R-row via `gh#N` in research/requests.md -> lane/owner column; no row -> coordinator.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const REPO = 'nathangoughreed-star/tanklook', OWNER = 'nathangoughreed-star', MAX_AI_ROUNDS = 2;
const STATE = process.env.GH_FEEDBACK_STATE || join(homedir(), '.claude', 'gh-feedback-state.json');
const commit = process.argv.includes('--commit');
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { seen: {}, since: null };

const rmap = new Map();
for (const l of readFileSync('research/requests.md', 'utf8').split('\n').filter(l => /^\|\s*R[\w-]+\s*\|/.test(l)))
  for (const m of l.matchAll(/gh#(\d+)/g)) rmap.set(Number(m[1]), l.split('|')[1].trim());

const H = { 'User-Agent': 'tanklook-feedback', Accept: 'application/vnd.github+json' };
async function get(path) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { headers: H });
  if (!r.ok) throw new Error(`API ${r.status}${r.status === 403 || r.status === 429 ? ' (rate limited)' : ''}`);
  return r.json();
}
let comments;
try { comments = await get(`issues/comments?per_page=100&sort=updated&direction=desc${state.since ? '&since=' + state.since : ''}`); }
catch (e) { console.log('gh-feedback: ' + e.message + '; no result, state unchanged'); process.exit(0); }
comments.sort((a, b) => a.created_at.localeCompare(b.created_at));

const tag = b => { const f = (b || '').trim().split('\n')[0].trim().toUpperCase(); return /^ACTION\b/.test(f) ? 'ACTION' : /^ASK\b/.test(f) ? 'ASK' : 'INFO'; };
const threadN = c => Number(c.issue_url.split('/').pop());
const rounds = {};   // issue -> consecutive AI comments since the last owner comment (counted over everything fetched)
const wake = [];
for (const c of comments) {
  const n = threadN(c), ai = c.user.login !== OWNER;
  rounds[n] = ai ? (rounds[n] || 0) + 1 : 0;
  if (state.seen[c.id]) continue;                       // dedup: processed IDs persist across restarts
  const t = tag(c.body);
  let verdict;
  if (!ai) verdict = 'owner comment: resets AI rounds, nothing to wake';
  else if (t === 'INFO') verdict = 'INFO: no wake, no reply';
  else if (t === 'ASK') verdict = 'ASK: queue for Nathan via coordinator (decision), no lane';
  else if (rounds[n] > MAX_AI_ROUNDS) verdict = `ESCALATE to Nathan: ${rounds[n]} consecutive AI comments on gh#${n} without his input (cap ${MAX_AI_ROUNDS})`;
  else verdict = `WAKE ${rmap.has(n) ? 'lane of ' + rmap.get(n) : 'coordinator (no R-row for gh#' + n + ')'}: ACTION -> propose only; ChatGPT feedback does not authorize work`;
  console.log(`[${c.created_at}] gh#${n} comment ${c.id} by ${c.user.login} [${t}]\n   ${verdict}\n   ${c.html_url}`);
  if (/^(WAKE|ESCALATE|ASK)/.test(verdict)) wake.push(c.id);
  state.seen[c.id] = c.created_at;
}
state.since = comments.length ? comments[comments.length - 1].updated_at : state.since;
console.log(`gh-feedback: ${comments.length} comment(s) fetched, ${wake.length} would wake/escalate (dry run; nothing was woken or posted)`);
if (commit) { mkdirSync(dirname(STATE), { recursive: true }); writeFileSync(STATE, JSON.stringify(state)); console.log('state written: ' + STATE); }
else console.log('state NOT written (pass --commit to record these as seen)');
