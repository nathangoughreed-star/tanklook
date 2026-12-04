// Keeps research/chatgpt/current.json honest and exports observed repo facts for the Control Center. Run FIRST in every `check`.
//   node scripts/current-sync.mjs           report only
//   node scripts/current-sync.mjs --write   also advance git-derivable facts and stamp `synced`
//   node scripts/current-sync.mjs --json    machine-readable observations (never writes); used by the Control Center refresh
// Principle (Nathan 2026-12-04): facts git, the deploy, the queue or GitHub can prove are DERIVED here and never hand-kept;
// hand-kept facts (state, next, action, lane status) get short freshness limits and a breach is reported, never silently trusted.
// Local-only facts (session transcript activity, processes) belong to the Control Center, not this public-repo script.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const WRITE = process.argv.includes('--write') && !process.argv.includes('--json');
const JSON_OUT = process.argv.includes('--json');
const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
git('fetch -q origin main');
git('fetch -q --prune origin "+refs/heads/ready/*:refs/remotes/origin/ready/*" "+refs/heads/failed/*:refs/remotes/origin/failed/*"');
const REPO = 'nathangoughreed-star/tanklook';
const exists = sha => git(`cat-file -t ${sha}`) === 'commit';
const isAnc = (a, b) => git(`merge-base --is-ancestor ${a} ${b} && echo y`) === 'y';
const onMain = sha => isAnc(sha, 'origin/main');
let live = null;
try { const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) live = await r.json(); } catch { /* offline: live facts skipped */ }
const onLive = sha => !!live && exists(live.sha) && isAnc(sha, live.sha);

// GitHub review completion: marker comments `<!-- yourarium-review report=<path> revision=<sha> implementation=<sha> -->`
const reviews = {}; // report path -> { id, created, url }
try {
  const r = await fetch(`https://api.github.com/repos/${REPO}/issues/comments?sort=created&direction=desc&per_page=100`, { headers: { 'User-Agent': 'tanklook-sync', Accept: 'application/vnd.github+json' } });
  if (r.ok) for (const c of await r.json()) for (const m of (c.body || '').matchAll(/<!--\s*yourarium-review\s+report=(\S+)/g)) if (!reviews[m[1]]) reviews[m[1]] = { id: c.id, created: c.created_at, url: c.html_url };
} catch { /* offline or rate-limited: review reconciliation skipped */ }

const CP = 'research/chatgpt/current.json', LP = 'research/chatgpt/lanes.json';
const cur = JSON.parse(readFileSync(CP, 'utf8')), lanes = JSON.parse(readFileSync(LP, 'utf8'));
const now = Date.now(), hours = t => (now - Date.parse(t)) / 3.6e6;
const lines = c => (git(c) || '').replace(/"/g, '').split('\n').filter(Boolean);
const tip = (kind, n) => git(`rev-parse origin/${kind}/${n}`);
const readyNames = lines('for-each-ref --format="%(refname:short)" refs/remotes/origin/ready/').map(r => r.replace('origin/ready/', ''));
const failedNames = lines('for-each-ref --format="%(refname:short)" refs/remotes/origin/failed/').map(r => r.replace('origin/failed/', ''));
const readyTips = readyNames.map(n => tip('ready', n)).filter(Boolean);
// a failed/ entry is historical when its commit is on main or contained in a ready/ entry or main (superseded by a re-queue)
// the queue's own failed/ tip is a conflict/marker commit outside the lane's lineage, so test the original commit named by the entry's -<sha8> suffix
const superseded = n => { const sfx = (n.match(/-([0-9a-f]{8})$/) || [])[1]; const s = sfx && exists(sfx) ? sfx : tip('failed', n); return !s || onMain(s) || readyTips.some(t => isAnc(s, t)); };

const advanced = [], flags = [];
const STAGE = ['proposed', 'approved', 'implementing', 'verifying', 'queued', 'merged', 'live', 'closed'];
for (const [id, e] of Object.entries(cur.entries)) {
  const text = JSON.stringify([e.evidence, e.action, e.note]);
  const branches = [...text.matchAll(/(?:ready|failed)\/([\w.-]+)/g)].map(m => m[1]);
  const qshas = new Set(branches.map(b => (b.match(/-([0-9a-f]{8})$/) || [])[1]).filter(x => x && exists(x)));
  // queue branch sha tells where a queued/merged request is; evidence shas are used for `merged` only (never for parked/partial stages)
  let shas = [...qshas];
  if (!shas.length && e.stage === 'merged') shas = [...new Set([...text.matchAll(/\b[0-9a-f]{8,40}\b/g)].map(m => m[0]).filter(exists))];
  if (['queued', 'merged'].includes(e.stage) && shas.length) {
    const target = shas.every(onLive) ? 'live' : shas.every(onMain) ? 'merged' : null; // one pass: queued can jump straight to live
    if (target && STAGE.indexOf(target) > STAGE.indexOf(e.stage)) {
      // lifecycle: the actor/state that belonged to the old stage must follow the stage, or the row stays misleading
      let life = '';
      if (e.next === 'system') {
        if (target === 'live') { life = ' ; next system -> none, state -> finished'; if (WRITE) Object.assign(e, { next: 'none', action: 'none', state: 'finished', blocker: null }); }
        else { life = ' ; blocker -> awaiting deploy'; if (WRITE) Object.assign(e, { state: 'dependency', blocker: 'awaiting deploy to live', action: 'deploy lands the merged build' }); }
      } else if (e.next === 'claude' && /verify on live/i.test(e.action || '')) life = ' ; (next claude kept: verify on live)';
      advanced.push(`${id}: stage ${e.stage} -> ${target} (git ${shas.map(s => s.slice(0, 8)).join(',')})${life}`);
      if (WRITE) { e.stage = target; e.verified = new Date().toISOString().slice(0, 19) + 'Z'; }
    }
  }
  for (const b of new Set(branches)) if (failedNames.includes(b) && !superseded(b)) flags.push(`${id}: queue entry ${b} is under failed/ and not superseded`);
  // completed independent review vs a request still waiting on ChatGPT
  if (e.next === 'chatgpt' || e.state === 'chatgpt-review') {
    const paths = [...text.matchAll(/research\/chatgpt\/[\w.\-/]+\.md/g)].map(m => m[0]);
    for (const p of paths) if (reviews[p] && (!e.verified || Date.parse(reviews[p].created) > Date.parse(e.verified))) flags.push(`${id}: ChatGPT review of ${p} COMPLETED (comment ${reviews[p].id}, ${reviews[p].created}) but the entry still waits on ChatGPT`);
  }
  // hand-kept facts get short freshness limits
  const age = e.verified ? hours(e.verified) : Infinity;
  if (e.state === 'ready') flags.push(`${id}: state READY with no lane or hold (start the lane or set capacity/dependency + blocker): idle ${Math.round(hours(e.ready_since || e.verified))} h`);
  if (['executing', 'background'].includes(e.state) && age > 2) flags.push(`${id}: reported ${e.state}, not re-verified for ${age.toFixed(1)} h (limit 2 h)`);
  if (e.state === 'dependency' && age > 12) flags.push(`${id}: dependency "${e.blocker}" not re-verified for ${Math.round(age)} h (limit 12 h)`);
  if (e.stage === 'queued' && !branches.length) flags.push(`${id}: stage queued but no ready/ branch recorded`);
}
for (const l of lanes.lanes) {
  const v = l.verified ? (l.verified.length < 17 ? l.verified + ':00Z' : l.verified) : null;
  const age = v ? hours(v) : Infinity;
  if (['executing', 'background-job', 'dependency-blocked'].includes(l.state) && age > 2) flags.push(`lane ${l.id}: reported ${l.state}, not re-verified for ${age === Infinity ? 'ever' : age.toFixed(1) + ' h'} (limit 2 h)`);
}
const uniq = [...new Set(flags)];
if (WRITE) { cur.synced = new Date().toISOString(); writeFileSync(CP, JSON.stringify(cur, null, 2) + '\n'); }
if (JSON_OUT) {
  console.log(JSON.stringify({ generated: new Date().toISOString(), main: git('rev-parse origin/main'), live: live ? { sha: live.sha, n: live.n } : null,
    queue: { ready: readyNames, failed: failedNames.map(n => ({ name: n, superseded: superseded(n) })) }, reviews, advanced, flags: uniq }, null, 2));
} else {
  console.log(`current-sync: ${Object.keys(cur.entries).length} entries, ${lanes.lanes.length} lanes, ${advanced.length} git-derived advances${WRITE ? ' (written)' : ' (not written; use --write)'}, ${uniq.length} flags${live ? '' : ' (live unreachable)'}, ${Object.keys(reviews).length} completed-review markers`);
  for (const a of advanced) console.log('  ADVANCE ' + a);
  for (const f of uniq) console.log('  FLAG ' + f);
}
