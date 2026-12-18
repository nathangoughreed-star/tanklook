// Keeps research/chatgpt/current.json honest and exports observed repo facts for the Control Center. Run FIRST in every `check`.
//   node scripts/current-sync.mjs           report only
//   node scripts/current-sync.mjs --write   also advance git-derivable facts and stamp `synced`
//   node scripts/current-sync.mjs --json    machine-readable observations (never writes); used by the Control Center refresh
// Principle (Nathan 2026-12-04): facts git, the deploy, the queue or GitHub can prove are DERIVED here and never hand-kept;
// hand-kept facts get short freshness limits and a breach is reported, never silently trusted. An unavailable source is reported
// as UNKNOWN, never as confirmed absence. Local-only facts (session transcript activity, processes, session ids) belong to the
// Control Center, not this public-repo script. Decision logic lives in current-sync-lib.mjs (unit-tested).
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { STAGE, REVIEW_PR_COMMENTS, reviewVerdict, lifecycle, freshnessFlag, usableBranches, isDuplicateRequeue, suffixSha, fetchStatus, bindQueueEntries, queueNamesIn } from './current-sync-lib.mjs';
import { commentFromGithub, readPackets, classifyLegacy, buildExchanges, scopeRounds } from './lib/exchange.mjs';

const WRITE = process.argv.includes('--write') && !process.argv.includes('--json');
const JSON_OUT = process.argv.includes('--json');
const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
// F3 (SWP audit 2026-12-17): `ok` means the fetch SUCCEEDED; an old origin/main that merely exists is `cached` (shown, never trusted as current). Same for the queue refs.
const sources = { git: fetchStatus({ fetched: git('fetch -q origin main') !== null, haveRef: git('rev-parse origin/main') !== null }), queue: 'failed', live: 'failed', github: 'failed' };
sources.queue = fetchStatus({ fetched: git('fetch -q --prune origin "+refs/heads/ready/*:refs/remotes/origin/ready/*" "+refs/heads/failed/*:refs/remotes/origin/failed/*"') !== null, haveRef: sources.git !== 'failed' });
const fresh = sources.git === 'ok' && sources.queue === 'ok'; // only a fresh read may advance a stage or call a queue entry absent
const REPO = 'nathangoughreed-star/tanklook';
const exists = sha => git(`cat-file -t ${sha}`) === 'commit';
const canon = sha => { if (!/^[0-9a-f]{7,40}$|^origin\/(ready|failed)\/[\w.-]+$/.test(sha || '')) return null; const full = git(`rev-parse --verify --quiet ${sha}`); return full && /^[0-9a-f]{40}$/.test(full) && exists(full) ? full : null; }; // full commit id; an ambiguous or unknown prefix gives null (no ^{commit}: cmd.exe eats the caret)
const tipOf = n => (readyNames.includes(n) ? canon(`origin/ready/${n}`) : failedNames.includes(n) ? canon(`origin/failed/${n}`) : null);
const mergeOf = n => { const m = (git(`log origin/main --format=%H%x09%s -F --grep="ready/${n}"`) || '').split('\n').map(l => l.split('\t')).find(([, subj]) => subj && new RegExp(`merge ready/${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(subj)); return m ? m[0] : null; };
const isAnc = (a, b) => git(`merge-base --is-ancestor ${a} ${b} && echo y`) === 'y';
const onMain = sha => isAnc(sha, 'origin/main');
let live = null;
try { const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) { live = await r.json(); sources.live = 'ok'; } } catch { /* stays failed */ }
const onLive = sha => !!live && exists(live.sha) && isAnc(sha, live.sha);

// completed reviews: ONLY comments on the designated review PR, with the app provenance GitHub records (performed_via_github_app)
const comments = [];
try {
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues/${REVIEW_PR_COMMENTS}/comments?per_page=100`, { headers: { 'User-Agent': 'tanklook-sync', Accept: 'application/vnd.github+json' } });
  if (r.ok) {
    sources.github = 'ok';
    for (const c of await r.json()) comments.push(commentFromGithub(c, REVIEW_PR_COMMENTS)); // the ONE shared parser (scripts/lib/exchange.mjs): quoted markers are invisible
  }
} catch { /* stays failed */ }

// packet evidence from the review branch: legacy review-submit.sh packets (to classify legacy markers) and typed exchange packets (the requests)
git('fetch -q origin review/wi1-pilot');
const { legacyPackets, requests: exchangeRequests } = readPackets(git);
const legacyReviews = comments.flatMap(c => c.markers.map(m => ({ ...m, comment: c.id, created: c.created, app: c.app, ...classifyLegacy(m, legacyPackets) })));

const CP = 'research/chatgpt/current.json', LP = 'research/chatgpt/lanes.json';
const cur = JSON.parse(readFileSync(CP, 'utf8')), lanes = JSON.parse(readFileSync(LP, 'utf8'));
const now = Date.now();
const lines = c => (git(c) || '').replace(/"/g, '').split('\n').filter(Boolean);
const readyNames = lines('for-each-ref --format="%(refname:short)" refs/remotes/origin/ready/').map(r => r.replace('origin/ready/', ''));
const failedNames = lines('for-each-ref --format="%(refname:short)" refs/remotes/origin/failed/').map(r => r.replace('origin/failed/', ''));
const sfx = suffixSha; // 7-40 hex digits; every use is proved by exists() (cat-file) before it counts
const readyTips = readyNames.map(n => git(`rev-parse origin/ready/${n}`)).filter(Boolean);
// a failed/ entry is historical when the commit its name carries is on main or inside a ready/ entry (the queue's own failed tip is a marker commit)
const supersededFailed = n => { const s = sfx(n); const c = s && exists(s) ? s : git(`rev-parse origin/failed/${n}`); return !c || onMain(c) || readyTips.some(t => isAnc(c, t)); };
// a ready/ entry whose commit is inside ANOTHER ready/ entry is a duplicate of a re-queue
const readyContained = n => { const s = sfx(n); return !!s && exists(s) && isDuplicateRequeue(s, { onMain: onMain(s), containedInOtherReady: readyNames.some(o => o !== n && sfx(o) && exists(sfx(o)) && sfx(o) !== s && isAnc(s, sfx(o))) }); };
const dogfoodIds = (cur.entries.R296?.action || '').match(/R\d+/g) || [];

const advanced = [], flags = [];
const flag = (kind, text) => flags.push({ kind, text });
for (const [id, e] of Object.entries(cur.entries)) {
  const text = JSON.stringify([e.evidence, e.action, e.note]);
  const allBranches = queueNamesIn(text);
  const branches = usableBranches(allBranches, { failedNames, supersededFailed, readyContainedInOther: readyContained });
  // review 2026-12-17 F1: every required (usable) entry must be bound to a real queue entry or merge record; one unverified entry means no stage is derived from the others
  const bound = fresh ? bindQueueEntries(branches, { canon, tipOf, isAnc, mergeOf }) : { shas: [], unverified: [] };
  let shas = bound.shas;
  if (!shas.length && !branches.length && e.stage === 'merged') shas = [...new Set([...text.matchAll(/\b[0-9a-f]{8,40}\b/g)].map(m => canon(m[0])).filter(Boolean))];
  if (['queued', 'merged'].includes(e.stage) && bound.unverified.length) flag('unknown', `${id}: stage ${e.stage} not re-derived: queue entry ${bound.unverified.map(u => u.name + ' (' + u.why + ')').join('; ')} could not be verified as the recorded change`);
  if (['queued', 'merged'].includes(e.stage) && shas.length && !fresh) flag('unknown', `${id}: stage ${e.stage} not re-derived: git source ${sources.git}, queue refs ${sources.queue} (cached data is shown, never trusted as current)`);
  if (['queued', 'merged'].includes(e.stage) && shas.length && fresh) {
    if (sources.live !== 'ok' && shas.every(onMain)) { /* merged is provable from git; live is UNKNOWN without the deploy */ }
    const target = sources.live === 'ok' && shas.every(onLive) ? 'live' : shas.every(onMain) ? 'merged' : null;
    if (target && STAGE.indexOf(target) > STAGE.indexOf(e.stage)) {
      const { patch, flag: lf } = lifecycle(id, e, target, { dogfoodIds });
      advanced.push(`${id}: stage ${e.stage} -> ${target} (git ${shas.map(s => s.slice(0, 8)).join(',')})${Object.keys(patch).length ? ' ; ' + Object.entries(patch).map(([k, v]) => `${k}=${v}`).join(', ') : ''}`);
      if (lf) flag('discrepancy', lf);
      if (WRITE) Object.assign(e, patch, { stage: target, verified: new Date().toISOString().slice(0, 19) + 'Z' });
    }
  }
  // F3 (review 2026-12-17): a failed/ or requeue conclusion is a CURRENT fact; with cached refs it is unknown, never a definitive instruction
  if (!fresh) { if (allBranches.some(b => failedNames.includes(b))) flag('unknown', `${id}: queue state not re-derived (git ${sources.git}, queue refs ${sources.queue}); last-observed failed/ entry shown, not classified`); } else
  for (const b of allBranches) if (failedNames.includes(b) && !supersededFailed(b)) flag('queue', `${id}: queue entry ${b} is under failed/ and not superseded by a re-queue or by main`);
  if (sources.live !== 'ok' && e.stage === 'merged') flag('unknown', `${id}: live status UNKNOWN (deploy version.json unreachable); not advanced`);
  if (e.next === 'chatgpt' || e.state === 'chatgpt-review') {
    for (const p of new Set([...text.matchAll(/research\/[\w.\-/]+\.md/g)].map(m => m[0]))) {
      const blob = git(`rev-parse origin/main:${p}`);
      const implShas = [...text.matchAll(/\b[0-9a-f]{8,40}\b/g)].map(m => m[0]).filter(exists);
      const v = reviewVerdict(comments, { report: p, currentBlob: blob, currentRevisionBlob: rev => git(`rev-parse ${rev}:${p}`), implShas, sources, related: (a, b) => exists(a) && exists(b) && (isAnc(a, b) || isAnc(b, a)), legacyPackets });
      if (v.status === 'complete') flag('discrepancy', `${id}: ChatGPT review of ${p} COMPLETE for the current revision (PR#3 comment ${v.id}, ${v.created}) but the entry still waits on ChatGPT`);
      else if (v.status === 'outdated') flag('info', `${id}: a review of ${p} exists (comment ${v.id}) but it does not match the current revision/implementation: ${v.why}; still waiting`);
      else if (v.status === 'ambiguous') flag('info', `${id}: a legacy review marker for ${p} exists (comment ${v.id}) but no review-submit.sh result packet ties it to a request: AMBIGUOUS, counts for nothing; still waiting`);
      else if (v.status === 'unknown') flag('unknown', `${id}: review state of ${p} UNKNOWN: ${v.why}`);
    }
  }
  if (e.state === 'ready') flag('rule', `${id}: state READY with no lane or hold (start the lane or set capacity/dependency + blocker): idle ${Math.round((now - Date.parse(e.ready_since || e.verified)) / 3.6e6)} h`);
  const ff = freshnessFlag(id, e.state, e.verified, now, 'entry'); if (ff) flags.push(ff);
  if (e.stage === 'queued' && !allBranches.length) flag('rule', `${id}: stage queued but no ready/ branch recorded`);
}
// OBSERVED local facts (never committed; the Control Center joins them with session activity): live dependency watchers and the heavy-job lock.
const alivePid = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
const observed = { watchers: [], heavy: null };
try {
  for (const f of readdirSync(tmpdir())) {
    if (/^gb-dep-watch-.*\.lock$/.test(f)) { const [pid, since, kind, ref, lane] = readFileSync(join(tmpdir(), f), 'utf8').trim().split(' '); observed.watchers.push({ key: f.slice(13, -5), pid: Number(pid), alive: alivePid(Number(pid)), since, kind: kind || 'unknown', ref: ref || null, lane: lane && lane !== '-' ? lane : null }); }
    if (f === 'gb-heavy.lock') { const pid = Number((readFileSync(join(tmpdir(), f), 'utf8').match(/\d+/) || [])[0]); observed.heavy = { pid, alive: !!pid && alivePid(pid) }; }
  }
} catch { /* tmpdir unreadable: observations stay empty (unknown, not absent) */ }
// MISSED TRANSITION: a review packet on PR #3 with no ChatGPT marker yet and no live watcher registered for its report = nothing will wake the lane
const packets = (git('ls-tree --name-only origin/review/wi1-pilot research/chatgpt/') || '').split('\n').filter(p => /review-packet/.test(p));
if (sources.github === 'ok') for (const pk of packets) {
  const body = git('show origin/review/wi1-pilot:' + pk) || ''; const rep = (body.match(/Report: `([^`]+)`/) || [])[1];
  if (!rep) continue;
  const reviewed = comments.some(c => c.markers.some(m => m.report === rep));
  const watched = observed.watchers.some(w => w.alive && w.ref === rep);
  if (!reviewed && !watched) flag('missed-transition', `packet ${pk.split('/').pop()}: no ChatGPT review yet and no live watcher registered for ${rep} on this machine (nothing will wake the lane when the review arrives)`);
}
if (fresh) for (const n of failedNames.filter(n => /^state-/.test(n))) if (!supersededFailed(n)) flag('queue', `operational-state update failed/${n} did not land (re-run state-set --wait)`);
// typed exchanges (research|investigation|plan|result|verification): state per request; observational only (never sends or triggers)
const exchanges = buildExchanges({ requests: exchangeRequests, comments, legacy: legacyReviews, nowMs: now, liveKeys: observed.watchers.filter(w => w.alive && w.kind === 'exchange').map(w => w.ref) });
for (const e of exchanges) {
  const watched = observed.watchers.some(w => w.alive && w.kind === 'exchange' && w.ref === e.key);
  if (sources.github === 'ok' && e.status === 'sent' && !watched) flag('missed-transition', `exchange ${e.key} seq ${e.seq}: sent, no reply yet and no live watcher registered on this machine (nothing will wake the owner when it arrives)`);
  if (e.headerFlags?.length) flag('info', `exchange ${e.key} seq ${e.seq}: request header FLAGGED (${e.headerFlags.join(', ')}): a route or procedure was defaulted rather than supplied`);
  if (e.status === 'blocked') flag('info', `exchange ${e.key} seq ${e.seq}: BLOCKED (${e.reason})`);
  if (e.status === 'response') flag('info', `exchange ${e.key} seq ${e.seq}: a reply exists but does not validate (${e.reason})`);
}
for (const [scope, r] of Object.entries(scopeRounds(exchanges))) if (r.exceeds) flag('info', `exchange scope ${scope}: more than one targeted verification (one review plus one correction, then stop or ask)`);
for (const c of comments) if (c.app && c.malformed?.length) flag('info', `PR#3 comment ${c.id}: ${c.malformed.length} malformed swp-exchange marker(s) ignored (${c.malformed[0].reason})`);
// (c)/(d): legacy packets past the window with no reply are BLOCKED (visible row, no automatic resend); a marker VARIANT (chatgpt-review:) is historical evidence of a review only
const variantReports = new Set(comments.flatMap(c => (c.variants || []).map(v => v.report).filter(Boolean)));
for (const v of comments.flatMap(c => (c.variants || []).map(x => ({ ...x, comment: c.id })))) flag('info', `PR#3 comment ${v.comment}: marker variant "chatgpt-review:" for ${v.report || '?'} recorded as HISTORICAL; it clears no gate`);
const unansweredLegacy = legacyPackets.filter(p => p.structured && p.at && now - Date.parse(p.at) > 240 * 60000 && !comments.some(c => c.markers.some(m => m.report === p.report)) && !variantReports.has(p.report));
if (sources.github === 'ok' && unansweredLegacy.length) flag('info', `${unansweredLegacy.length} legacy review packet(s) have no review marker and are past the 240 min window: BLOCKED, not resent automatically (${unansweredLegacy.slice(0, 5).map(p => p.file.split('/').pop()).join(', ')}${unansweredLegacy.length > 5 ? ', ...' : ''}); the owner decides, one packet at a time`);
if (!fresh) flag('unknown', `review verdicts and 'current revision' comparisons use the LAST-OBSERVED origin/main (git ${sources.git}, queue refs ${sources.queue}); they describe an earlier moment, not now`);
const seen = new Set(), uniq = flags.filter(f => !seen.has(f.text) && seen.add(f.text));
if (WRITE) { cur.synced = new Date().toISOString(); writeFileSync(CP, JSON.stringify(cur, null, 2) + '\n'); }
if (JSON_OUT) {
  console.log(JSON.stringify({ generated: new Date().toISOString(), sources, main: git('rev-parse origin/main'), mainDate: git('log -1 --format=%cI origin/main'), live: live ? { sha: live.sha, n: live.n } : null,
    observed, queue: { fresh, observed: fresh ? 'fetched this run' : 'last observed (cached), not current', ready: readyNames, failed: failedNames.map(n => ({ name: n, superseded: fresh ? supersededFailed(n) : null })) },
    reviews: legacyReviews, exchanges, blockedLegacyPackets: sources.github === 'ok' ? unansweredLegacy.map(p => ({ packet: p.file, report: p.report, submitted: p.at })) : null, advanced, flags: uniq }, null, 2));
} else {
  console.log(`current-sync: ${Object.keys(cur.entries).length} entries, ${lanes.lanes.length} registered lanes, ${advanced.length} git-derived advances${WRITE ? ' (written)' : ' (not written; use --write)'}, ${uniq.length} flags; sources git=${sources.git} live=${sources.live} github=${sources.github}`);
  for (const a of advanced) console.log('  ADVANCE ' + a);
  for (const f of uniq) console.log(`  FLAG [${f.kind}] ${f.text}`);
}
