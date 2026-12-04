// Deterministic dependency watcher: run it as a Bash background job (run_in_background) and END THE TURN; when it exits, native
// job completion re-invokes the owning session. Zero AI tokens while waiting. No heavy-job lock is taken.
//   node scripts/dep-watch.mjs review --report <path> --revision <sha> --impl <sha> [--lane <ID>] [--timeout-min 240] [--poll-s 120]
//   node scripts/dep-watch.mjs merged --sha <sha>        (commit reachable from origin/main)
//   node scripts/dep-watch.mjs live   --sha <sha>        (commit contained in the deployed build)
//   node scripts/dep-watch.mjs queue  --entry <ready-name>  (entry lands on main, or turns up under failed/)
// Exit codes (and the last stdout line, JSON): 0 satisfied, 2 timeout, 3 data source failed too long (NOT a negative result),
// 4 dependency can no longer be satisfied (e.g. queue entry failed), 5 duplicate watcher already running for this key, 6 bad usage.
// Matching is exact: review = designated PR #3 + trusted app + report path + revision and implementation shas (prefix match).
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { REVIEW_PR_COMMENTS, exactReviewMatch } from './current-sync-lib.mjs';

const [kind, ...rest] = process.argv.slice(2);
const opt = (n, d) => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : d; };
const TIMEOUT_MS = Number(opt('timeout-min', 240)) * 60000, POLL_MS = Math.max(30, Number(opt('poll-s', 120))) * 1000, MAX_FAILS = 8;
const out = (code, o) => { console.log(JSON.stringify({ kind, ...o, at: new Date().toISOString() })); cleanup(); process.exitCode = code; setTimeout(() => process.exit(code), 300); };
const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
const REPO = 'nathangoughreed-star/tanklook';

const spec = { review: ['report', 'revision', 'impl'], merged: ['sha'], live: ['sha'], queue: ['entry'] }[kind];
if (!spec || spec.some(k => !opt(k))) out(6, { status: 'bad-usage', usage: 'see header of scripts/dep-watch.mjs' });
const key = createHash('sha1').update(kind + spec.map(k => opt(k)).join('|')).digest('hex').slice(0, 12);
const lock = join(tmpdir(), `gb-dep-watch-${key}.lock`); // single-flight per exact dependency; NOT the heavy-job lock
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
function cleanup() { try { if (existsSync(lock) && readFileSync(lock, 'utf8').split(' ')[0] === String(process.pid)) unlinkSync(lock); } catch { /* ignore */ } }
if (existsSync(lock) && alive(Number(readFileSync(lock, 'utf8').split(' ')[0]))) { console.log(JSON.stringify({ kind, status: 'duplicate', key })); process.exit(5); }
writeFileSync(lock, `${process.pid} ${new Date().toISOString()} ${kind} ${opt('report') || opt('sha') || opt('entry') || '-'} ${opt('lane') || '-'}`); // read by current-sync (observed watchers)
process.on('SIGINT', () => out(130, { status: 'interrupted' }));

let etag = null, cached = [], fails = 0;
async function reviewComments() { // conditional GET: a 304 does not spend rate limit
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues/${REVIEW_PR_COMMENTS}/comments?per_page=100`, { headers: { 'User-Agent': 'tanklook-dep-watch', Accept: 'application/vnd.github+json', ...(etag ? { 'If-None-Match': etag } : {}) } });
  if (r.status === 304) return cached;
  if (!r.ok) throw new Error('github ' + r.status);
  etag = r.headers.get('etag');
  cached = (await r.json()).map(c => ({ id: c.id, created: c.created_at, issue: REVIEW_PR_COMMENTS, app: c.performed_via_github_app?.slug || null,
    markers: [...(c.body || '').matchAll(/<!--\s*yourarium-review\s+report=(\S+)\s+revision=(\S+)\s+implementation=(\S+)\s*-->/g)].map(m => ({ report: m[1], revision: m[2], implementation: m[3] })) }));
  return cached;
}
async function check() {
  if (kind === 'review') { git('fetch -q origin main'); const rel = (a, b) => git(`cat-file -t ${a}`) === 'commit' && git(`cat-file -t ${b}`) === 'commit' && (git(`merge-base --is-ancestor ${a} ${b} && echo y`) === 'y' || git(`merge-base --is-ancestor ${b} ${a} && echo y`) === 'y');
    const m = exactReviewMatch(await reviewComments(), { report: opt('report'), revision: opt('revision'), implementation: opt('impl') }, rel); return m ? { done: true, match: m } : { done: false }; }
  if (kind === 'merged' || kind === 'live' || kind === 'queue') {
    if (git('fetch -q origin main') === null) throw new Error('git fetch failed');
    git('fetch -q --prune origin "+refs/heads/ready/*:refs/remotes/origin/ready/*" "+refs/heads/failed/*:refs/remotes/origin/failed/*"');
    const anc = (a, b) => git(`merge-base --is-ancestor ${a} ${b} && echo y`) === 'y';
    if (kind === 'merged') return { done: anc(opt('sha'), 'origin/main') };
    if (kind === 'live') {
      const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('deploy ' + r.status);
      const v = await r.json(); return { done: git(`cat-file -t ${v.sha}`) === 'commit' && anc(opt('sha'), v.sha), live: v.sha };
    }
    const name = opt('entry'), sfx = (name.match(/-([0-9a-f]{8})$/) || [])[1];
    if (sfx && git(`cat-file -t ${sfx}`) === 'commit' && anc(sfx, 'origin/main')) return { done: true };
    if (git(`rev-parse --verify -q origin/failed/${name}`)) return { done: false, impossible: `queue entry ${name} is under failed/` };
    return { done: false };
  }
}
const start = Date.now();
for (;;) {
  try {
    const r = await check(); fails = 0;
    if (r.done) out(0, { status: 'satisfied', ...r, waited_min: Math.round((Date.now() - start) / 60000) });
    if (r.impossible) out(4, { status: 'impossible', why: r.impossible });
  } catch (e) { if (++fails >= MAX_FAILS) out(3, { status: 'source-failed', why: String(e.message), note: 'data source unavailable; this is NOT evidence the dependency is unmet' }); }
  if (Date.now() - start > TIMEOUT_MS) out(2, { status: 'timeout', waited_min: Math.round(TIMEOUT_MS / 60000) });
  await new Promise(r => setTimeout(r, POLL_MS));
}
