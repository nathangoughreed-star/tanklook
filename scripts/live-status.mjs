// Merged vs live, in one line, without a browser (workflow review 2026-11-30).
// Reads https://tanklook.com/version.json (written by the build, see vite.config.ts) and compares it with origin/main.
//   node scripts/live-status.mjs            -> "live build 3531 (f03540e, 2026-11-30); origin/main build 3533; 2 commits not live yet"
//   node scripts/live-status.mjs <sha>...   -> also says, per sha, whether that commit is live, merged-not-live, or not on main
import { execSync } from 'node:child_process';

const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
git('fetch -q origin main');
const mainN = Number(git('rev-list --count origin/main'));
let live = null;
try {
  const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' });
  if (r.ok) live = await r.json();
} catch { /* offline */ }

if (!live) {
  console.log(`live build unknown (no version.json yet: deploys before 2026-11-30 do not write it); origin/main build ${mainN}`);
} else {
  const behind = mainN - Number(live.n);
  console.log(`live build ${live.n} (${live.sha}, ${live.date}); origin/main build ${mainN}; ${behind > 0 ? behind + ' commit(s) not live yet' : 'everything on main is live'}`);
}
for (const sha of process.argv.slice(2)) {
  const onMain = git(`merge-base --is-ancestor ${sha} origin/main && echo y`) === 'y';
  const isLive = live && git(`merge-base --is-ancestor ${sha} ${live.sha} && echo y`) === 'y';
  console.log(`${sha}: ${isLive ? 'LIVE' : onMain ? 'merged, not live yet' : 'not on main'}`);
}
