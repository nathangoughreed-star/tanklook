// Merged / Live for research/requests.md, computed from git and the deployed version.json, never typed by hand
// (Fable review 2026-11-30). Read-only: prints a table; the coordinator pastes nothing back into requests.md.
//   node scripts/request-status.mjs            open rows that name a sha: LIVE / merged, not live / not on main
//   node scripts/request-status.mjs --all      every row with a sha
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
const all = process.argv.includes('--all');
git('fetch -q origin main');
let live = null;
try { const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) live = await r.json(); } catch { /* offline */ }
const anc = (a, b) => git(`merge-base --is-ancestor ${a} ${b}`) !== null;

const rows = readFileSync('research/requests.md', 'utf8').split('\n').filter(l => /^\|\s*R\d+/.test(l));
const out = { LIVE: [], 'merged, not live': [], 'not on main': [], 'unknown sha': [] };
for (const l of rows) {
  const c = l.split('|').map(s => s.trim());
  const id = c[1], ask = (c[3] || '').slice(0, 60), shaCol = c[5] || '', liveCol = (c[7] || '').toLowerCase();
  if (!all && /\blive\b|closed|done|✅/.test(liveCol)) continue;
  const shas = [...shaCol.matchAll(/\b[0-9a-f]{7,40}\b/g)].map(m => m[0]);
  if (!shas.length) continue;
  const sha = shas[shas.length - 1];
  // (cat-file -t, not -e sha^{commit}: cmd.exe eats the caret on Windows)
  if (git(`cat-file -t ${sha}`) !== 'commit') { out['unknown sha'].push(`${id} ${sha} ${ask}`); continue; }
  const state = live && anc(sha, live.sha) ? 'LIVE' : anc(sha, 'origin/main') ? 'merged, not live' : 'not on main';
  out[state].push(`${id} ${sha.slice(0, 8)} ${ask}`);
}
console.log(live ? `live build ${live.n} (${live.sha})` : 'live build unknown (no version.json yet)');
for (const [k, v] of Object.entries(out)) if (v.length) console.log(`\n${k} (${v.length})\n  ` + v.join('\n  '));
