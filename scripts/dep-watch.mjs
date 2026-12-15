// Deterministic dependency watcher: run it as a Bash background job (run_in_background) and END THE TURN; when it exits, native
// job completion re-invokes the owning session. Zero AI tokens while waiting. No heavy-job lock is taken.
//   node scripts/dep-watch.mjs review --report <path> --revision <sha> --impl <sha> [--lane <ID>] [--timeout-min 240] [--poll-s 120]
//   node scripts/dep-watch.mjs exchange --job <job> --type <research|investigation|plan|result|verification> --request <id> --seq <n> --binds k:sha,k:sha
//        [--of <request-id>] [--landed <sha>] [--lane <ID>] [--transport review-pr] [--timeout-min 240] [--poll-s 120]   (typed request, scripts/lib/exchange.mjs)
//   node scripts/dep-watch.mjs merged --sha <sha>        (commit reachable from origin/main)
//   node scripts/dep-watch.mjs live   --sha <sha>        (commit contained in the deployed build)
//   node scripts/dep-watch.mjs queue  --entry <ready-name>  (entry lands on main, or turns up under failed/)
// Exit codes (and the last stdout line, JSON): 0 satisfied, 2 timeout, 3 data source failed too long (NOT a negative result),
// 4 dependency can no longer be satisfied (e.g. queue entry failed), 5 duplicate watcher already running for this key, 6 bad usage.
// Matching is exact: review = designated PR #3 + trusted app + report path + revision and implementation shas (prefix match).
// exchange = designated PR #3 + trusted app + a RESPONSE marker (own line, not quoted) of the SAME type, request id and seq with every bind equal;
// a newer seq or a supersedes reference exits 4; one typed request in flight per transport (exit 5); timeout is BLOCKED, never resent.
// The final stdout line of an exchange watcher carries `resume` (who is woken, who owns the decision) so the exit can be read without any model polling.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { REVIEW_PR_COMMENTS, exactReviewMatch } from './current-sync-lib.mjs';
import { commentFromGithub, matchResponse, readPackets, requestKey, coordinatorOfRecord, resumeInfo, buildRequest } from './lib/exchange.mjs';

const [kind, ...rest] = process.argv.slice(2);
const opt = (n, d) => { const i = rest.indexOf('--' + n); return i >= 0 ? rest[i + 1] : d; };
const TIMEOUT_MS = Number(opt('timeout-min', 240)) * 60000, POLL_MS = Math.max(30, Number(opt('poll-s', 120))) * 1000, MAX_FAILS = 8;
let finished = false; // out() is terminal: the first call wins (a satisfied exit must not be followed by a timeout line)
const out = (code, o) => { if (finished) return; finished = true; console.log(JSON.stringify({ kind, ...(kind === 'exchange' ? exchangeFields() : {}), ...o, at: new Date().toISOString() })); cleanup(); process.exitCode = code; setTimeout(() => process.exit(code), 300); };
const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
const REPO = 'nathangoughreed-star/tanklook';

const spec = { review: ['report', 'revision', 'impl'], exchange: ['job', 'type', 'request', 'seq', 'binds'], merged: ['sha'], live: ['sha'], queue: ['entry'] }[kind];
const exchangeFields = () => ({ job: opt('job'), type: opt('type'), request: opt('request'), seq: Number(opt('seq')), attempt: Number(opt('attempt') || 1), key: opt('job') && opt('type') && opt('request') ? requestKey(opt('job'), opt('type'), opt('request')) : null, lane: opt('lane') || null });
if (!spec || spec.some(k => !opt(k))) out(6, { status: 'bad-usage', usage: 'see header of scripts/dep-watch.mjs' });
let xreq = null; // the typed request this watcher waits on (validated by the same parser the replies go through)
if (kind === 'exchange') { try { xreq = buildRequest({ job: opt('job'), type: opt('type'), request: opt('request'), seq: Number(opt('seq')), binds: opt('binds'), landed: opt('landed'), supersedes: Number(opt('seq')) > 1 ? (opt('supersedes') || `${opt('request')}:${Number(opt('seq')) - 1}`) : undefined }).marker; } catch (e) { out(6, { status: 'bad-usage', why: String(e.message) }); } }
const key = createHash('sha1').update(kind + spec.map(k => opt(k)).join('|')).digest('hex').slice(0, 12);
const lock = join(tmpdir(), `gb-dep-watch-${key}.lock`); // single-flight per exact dependency; NOT the heavy-job lock
const transportLock = kind === 'exchange' ? join(tmpdir(), `gb-exchange-transport-${opt('transport', 'review-pr')}.lock`) : null; // ONE typed request in flight per transport
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
function cleanup() { for (const f of [lock, transportLock]) try { if (f && existsSync(f) && readFileSync(f, 'utf8').split(' ')[0] === String(process.pid)) unlinkSync(f); } catch { /* ignore */ } }
if (existsSync(lock) && alive(Number(readFileSync(lock, 'utf8').split(' ')[0]))) { console.log(JSON.stringify({ kind, status: 'duplicate', key })); process.exit(5); }
if (transportLock && existsSync(transportLock)) { // another typed request holds the transport: only a NEW SEQ of the same request may take over (the old watcher then exits 4 on seeing it superseded)
  const [tp, , tkey] = readFileSync(transportLock, 'utf8').trim().split(' ');
  if (alive(Number(tp)) && tkey !== requestKey(opt('job'), opt('type'), opt('request'))) { console.log(JSON.stringify({ kind, status: 'transport-busy', transport: opt('transport', 'review-pr'), heldBy: tkey })); process.exit(5); }
}
const lockRef = kind === 'exchange' ? requestKey(opt('job'), opt('type'), opt('request')) : (opt('report') || opt('sha') || opt('entry') || '-');
writeFileSync(lock, `${process.pid} ${new Date().toISOString()} ${kind} ${lockRef} ${opt('lane') || '-'}`);
if (transportLock) writeFileSync(transportLock, `${process.pid} ${new Date().toISOString()} ${lockRef}`); // read by current-sync (observed watchers)
process.on('SIGINT', () => out(130, { status: 'interrupted' }));

let etag = null, cached = [], fails = 0;
async function reviewComments() { // conditional GET: a 304 does not spend rate limit
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues/${REVIEW_PR_COMMENTS}/comments?per_page=100`, { headers: { 'User-Agent': 'tanklook-dep-watch', Accept: 'application/vnd.github+json', ...(etag ? { 'If-None-Match': etag } : {}) } });
  if (r.status === 304) return cached;
  if (!r.ok) throw new Error('github ' + r.status);
  etag = r.headers.get('etag');
  cached = (await r.json()).map(c => commentFromGithub(c, REVIEW_PR_COMMENTS)); // ONE shared parser: quoted/fenced markers are invisible, typed + legacy markers both read
  return cached;
}
let lastReply = null;
const coordinator = () => coordinatorOfRecord(git('show origin/main:HANDOFF.md') || (existsSync('HANDOFF.md') ? readFileSync('HANDOFF.md', 'utf8') : ''));
async function check() {
  if (kind === 'exchange') {
    git('fetch -q origin review/wi1-pilot');
    const { requests } = readPackets(git);
    const superseded = requests.find(o => o.job === xreq.job && o.type === xreq.type && ((o.request === xreq.request && o.seq > xreq.seq) || (o.supersedesRef && o.supersedesRef.request === xreq.request && o.supersedesRef.seq === xreq.seq)));
    if (superseded) return { done: false, impossible: `superseded by ${superseded.request} seq ${superseded.seq}` };
    const m = matchResponse(await reviewComments(), xreq);
    if (m?.status === 'validated') return { done: true, match: m, verdict: m.verdict, resume: resumeInfo({ type: xreq.type, lane: opt('lane'), coordinator: coordinator() }) };
    lastReply = m; return { done: false };
  }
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
  if (Date.now() - start >= TIMEOUT_MS) out(2, { status: 'timeout', blocked: true, waited_min: Math.round(TIMEOUT_MS / 60000), ...(kind === 'exchange' ? { blocked: true, retryEligible: Number(opt('attempt') || 1) < 2, note: 'BLOCKED. review-submit.sh reconciles and retries ONCE automatically (attempt 2); a second timeout is an operational issue for the coordinator, never resent again, not escalated to Nathan automatically', lastReply, resume: resumeInfo({ type: xreq.type, lane: opt('lane'), coordinator: coordinator() }) } : {}) });
  await new Promise(r => setTimeout(r, POLL_MS));
}
