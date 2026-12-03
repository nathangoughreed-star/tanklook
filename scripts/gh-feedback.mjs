// ChatGPT -> Claude feedback poller, DRY RUN ONLY (WI1 Phase 2). Prints what it WOULD wake; wakes nothing, posts nothing.
//   node scripts/gh-feedback.mjs [--commit]     --commit records the seen IDs in the state file (default: read-only)
// Public API, no auth. One request per run, a 304 (nothing new) costs no rate limit. Offline / rate limited: says so, exits 0.
// CONVENTION: the FIRST LINE of a comment is `ACTION:` (needs a lane), `ASK:` (needs Nathan), or `INFO:` (no wake, no reply). No tag = INFO.
// PROVENANCE (Nathan 2026-12-03): the repo is public, so a tag proves nothing. ChatGPT posts AS the owner's account but VIA the GitHub App
//   'chatgpt-codex-connector' (comment.performed_via_github_app.slug, which only that app can set). So:
//   owner + trusted app = AI (may wake) | owner with no app = Nathan himself (resets the AI-round counter) | anyone else = UNTRUSTED (listed, never wakes).
// DEDUP: processed comment IDs persist in the state file; a review marker `<!-- yourarium-review report= revision= implementation= -->` seen
//   before never wakes twice. LOCK: a lock file stops overlapping runs (stale after 10 min). ANTI-LOOP: more than MAX_AI_ROUNDS consecutive
//   AI ACTION/ASK comments on a thread without a Nathan comment = ESCALATE to Nathan, no lane wake.
// ROUTING: issue/PR number -> `gh#N` R-row in research/requests.md -> that lane; no row -> coordinator. Woken chats only PROPOSE:
//   ChatGPT feedback never authorizes work. Covers issue and PR conversation comments (not inline review comments or review bodies).
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const REPO = 'nathangoughreed-star/tanklook', OWNER = 'nathangoughreed-star', MAX_AI_ROUNDS = 2, TRUSTED_APPS = ['chatgpt-codex-connector'];
const STATE = process.env.GH_FEEDBACK_STATE || join(homedir(), '.claude', 'gh-feedback-state.json');
const commit = process.argv.includes('--commit');
const LOCK = STATE + '.lock';
mkdirSync(dirname(STATE), { recursive: true });
if (existsSync(LOCK) && Date.now() - statSync(LOCK).mtimeMs < 600000) { console.log('gh-feedback: another run holds ' + LOCK + ' (<10 min old); exiting'); process.exit(0); }
writeFileSync(LOCK, String(process.pid));
process.on('exit', () => { try { unlinkSync(LOCK); } catch {} });

const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
state.seen ||= {}; state.reviews ||= {}; state.since ||= null; state.etag ||= null;

const rmap = new Map();
for (const l of readFileSync('research/requests.md', 'utf8').split('\n').filter(l => /^\|\s*R[\w-]+\s*\|/.test(l)))
  for (const m of l.matchAll(/gh#(\d+)/g)) rmap.set(Number(m[1]), l.split('|')[1].trim());

let comments = [], newEtag = null;
try {
  const url = `https://api.github.com/repos/${REPO}/issues/comments?per_page=100&sort=updated&direction=desc${state.since ? '&since=' + state.since : ''}`;
  const r = await fetch(url, { headers: { 'User-Agent': 'tanklook-feedback', Accept: 'application/vnd.github+json', ...(state.etag ? { 'If-None-Match': state.etag } : {}) } });
  const left = r.headers.get('x-ratelimit-remaining');
  if (r.status === 304) { console.log(`gh-feedback: 304 not modified (free); rate limit left ${left}`); await new Promise(r => setTimeout(r, 100)); process.exit(0); }
  if (!r.ok) throw new Error(`API ${r.status}${r.status === 403 || r.status === 429 ? ' (rate limited, resets ' + new Date(r.headers.get('x-ratelimit-reset') * 1000).toISOString() + ')' : ''}`);
  newEtag = r.headers.get('etag'); comments = await r.json();
  if (left !== null && Number(left) < 10) console.log(`gh-feedback: WARNING only ${left} API calls left this hour`);
} catch (e) { console.log('gh-feedback: ' + e.message + '; no result, state unchanged'); process.exit(0); }
comments.sort((a, b) => a.created_at.localeCompare(b.created_at));

const tag = b => { const f = (b || '').trim().split('\n')[0].trim().toUpperCase(); return /^ACTION\b/.test(f) ? 'ACTION' : /^ASK\b/.test(f) ? 'ASK' : 'INFO'; };
const rounds = {}, wake = [];
for (const c of comments) {
  const n = Number(c.issue_url.split('/').pop()), slug = c.performed_via_github_app?.slug;
  const who = c.user.login !== OWNER ? 'untrusted' : slug ? (TRUSTED_APPS.includes(slug) ? 'ai' : 'untrusted') : 'owner';
  const t = tag(c.body);
  if (who === 'ai' && t !== 'INFO') rounds[n] = (rounds[n] || 0) + 1; else if (who === 'owner') rounds[n] = 0;
  if (state.seen[c.id]) continue;
  const mk = /yourarium-review report=(\S+) revision=(\S+) implementation=(\S+)/.exec(c.body || ''), key = mk && mk.slice(1).join('|');
  let verdict;
  if (who === 'untrusted') verdict = `IGNORED: ${c.user.login}${slug ? ' via ' + slug : ''} is not the owner or a trusted app; never wakes`;
  else if (who === 'owner') verdict = 'Nathan himself: resets AI rounds, nothing to wake';
  else if (key && state.reviews[key]) verdict = 'DUPLICATE review of an already-seen report revision + implementation SHA: no wake';
  else if (t === 'INFO') verdict = 'INFO: no wake, no reply';
  else if (t === 'ASK') verdict = 'ASK: queue for Nathan via coordinator (decision), no lane';
  else if (rounds[n] > MAX_AI_ROUNDS) verdict = `ESCALATE to Nathan: ${rounds[n]} consecutive AI comments on gh#${n} without his input (cap ${MAX_AI_ROUNDS})`;
  else verdict = `WAKE ${rmap.has(n) ? 'lane of ' + rmap.get(n) : 'coordinator (no R-row for gh#' + n + ')'}: ACTION -> propose only; ChatGPT feedback does not authorize work`;
  console.log(`[${c.created_at}] gh#${n} comment ${c.id} by ${c.user.login}${slug ? ' via ' + slug : ''} [${who}/${t}]\n   ${verdict}\n   ${c.html_url}`);
  const woke = /^(WAKE|ESCALATE|ASK)/.test(verdict);
  if (woke) { wake.push(c.id); if (key) state.reviews[key] = c.id; }
  state.seen[c.id] = c.created_at;
}
if (comments.length) state.since = comments[comments.length - 1].updated_at;
if (newEtag) state.etag = newEtag;
console.log(`gh-feedback: ${comments.length} comment(s) fetched, ${wake.length} would wake/escalate (dry run; nothing was woken or posted)`);
if (commit) { writeFileSync(STATE, JSON.stringify(state)); console.log('state written: ' + STATE); }
else console.log('state NOT written (pass --commit to record these as seen)');
