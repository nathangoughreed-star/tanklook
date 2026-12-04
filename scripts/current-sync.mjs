// Keeps research/chatgpt/current.json and lanes.json honest. Run at the START of every `check` (and by status.mjs consumers).
//   node scripts/current-sync.mjs           report only
//   node scripts/current-sync.mjs --write   also advance git-derivable facts (queued -> merged -> live) and stamp `synced`
// Rules (Nathan 2026-12-04, "resolve the staleness issue"): facts git or the deploy can prove are DERIVED here, never hand-kept;
// everything else (state, next, who is running what) is hand-kept but gets a freshness limit, and a breach is reported so the
// coordinator fixes it in the same check. No network beyond version.json, no scheduler, no new service.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const WRITE = process.argv.includes('--write');
const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
git('fetch -q origin main');
git('fetch -q --prune origin "+refs/heads/ready/*:refs/remotes/origin/ready/*" "+refs/heads/failed/*:refs/remotes/origin/failed/*"');
const onMain = sha => git(`merge-base --is-ancestor ${sha} origin/main && echo y`) === 'y';
const exists = sha => git(`cat-file -t ${sha}`) === 'commit';
let live = null;
try { const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) live = await r.json(); } catch { /* offline: live facts skipped */ }
const onLive = sha => live && exists(live.sha) && git(`merge-base --is-ancestor ${sha} ${live.sha} && echo y`) === 'y';

const CP = 'research/chatgpt/current.json', LP = 'research/chatgpt/lanes.json';
const cur = JSON.parse(readFileSync(CP, 'utf8')), lanes = JSON.parse(readFileSync(LP, 'utf8'));
const now = Date.now(), hours = t => (now - Date.parse(t)) / 3.6e6;
const failedRefs = new Set((git('for-each-ref --format="%(refname:short)" refs/remotes/origin/failed/') || '').replace(/"/g, '').split('\n').filter(Boolean).map(r => r.replace('origin/failed/', '')));
const readyRefs = new Set((git('for-each-ref --format="%(refname:short)" refs/remotes/origin/ready/') || '').replace(/"/g, '').split('\n').filter(Boolean).map(r => r.replace('origin/ready/', '')));

const advanced = [], flags = [], flagSet = new Set();
const STAGE = ['proposed', 'approved', 'implementing', 'verifying', 'queued', 'merged', 'live', 'closed'];
for (const [id, e] of Object.entries(cur.entries)) {
  // (1) derived: shas named in evidence or in a ready/<name>-<sha8> branch name
  const text = JSON.stringify([e.evidence, e.action, e.note]);
  const shas = new Set([...text.matchAll(/\b[0-9a-f]{8,40}\b/g)].map(m => m[0]).filter(exists));
  const branches = [...text.matchAll(/ready\/([\w.-]+)/g)].map(m => m[1]);
  for (const b of branches) { const m = b.match(/-([0-9a-f]{8})$/); if (m && exists(m[1])) shas.add(m[1]); if (failedRefs.has(b)) flags.push(`${id}: queue entry ${b} is under failed/`); }
  const si = STAGE.indexOf(e.stage);
  // only entries recorded as `queued` are derived, from the commit named by their ready/<name>-<sha8> branch: evidence shas on other
  // stages are partial work (e.g. a parked request with a phase-1 commit) and must never auto-advance a stage
  const qshas = new Set(branches.map(b => (b.match(/-([0-9a-f]{8})$/) || [])[1]).filter(x => x && exists(x)));
  if (e.stage === 'queued' && qshas.size) {
    const all = [...qshas];
    const target = all.every(onLive) ? 'live' : all.every(onMain) ? 'merged' : null;
    if (target && STAGE.indexOf(target) > si && !(e.stage === 'merged' && target === 'merged')) {
      advanced.push(`${id}: stage ${e.stage} -> ${target} (git: ${all.map(s => s.slice(0, 8)).join(',')})`);
      if (WRITE) e.stage = target;
    }
  }
  // (2) hand-kept fields get freshness limits
  const age = e.verified ? hours(e.verified) : Infinity;
  if (e.state === 'ready') flags.push(`${id}: state READY with no lane/hold (rule: start the lane or set capacity/dependency + blocker): idle ${Math.round(hours(e.ready_since || e.verified))} h`);
  if (['executing', 'background'].includes(e.state) && age > 12) flags.push(`${id}: ${e.state} but last verified ${Math.round(age)} h ago`);
  if (e.state === 'dependency' && age > 48) flags.push(`${id}: dependency "${e.blocker}" not re-verified for ${Math.round(age)} h`);
  if (e.stage === 'queued' && !branches.some(b => readyRefs.has(b)) && !shas.size) flags.push(`${id}: stage queued but no ready/ branch or sha recorded`);
}
for (const l of lanes.lanes) {
  const age = l.verified ? hours(l.verified.length < 17 ? l.verified + ':00Z' : l.verified) : Infinity;
  if (['executing', 'background-job', 'dependency-blocked'].includes(l.state) && age > 12) flags.push(`lane ${l.id}: ${l.state} but last verified ${Math.round(age)} h ago (update from the session note or list_sessions)`);
}
if (WRITE) { cur.synced = new Date().toISOString(); writeFileSync(CP, JSON.stringify(cur, null, 2) + '\n'); }
const uniq = [...new Set(flags)];
console.log(`current-sync: ${Object.keys(cur.entries).length} entries, ${lanes.lanes.length} lanes, ${advanced.length} git-derived advances${WRITE ? ' (written)' : ' (not written; use --write)'}, ${uniq.length} flags${live ? '' : ' (live unreachable)'}`);
for (const a of advanced) console.log('  ADVANCE ' + a);
for (const f of uniq) console.log('  FLAG ' + f);
