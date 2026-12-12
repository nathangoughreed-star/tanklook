// One-off cleanup of the throwaway browser profiles that screenshot/bench scripts left directly in %TEMP% before QA26 (2026-12-11).
//   node scripts/sweep-legacy-profiles.mjs                 dry run (default): lists counts and a sample, deletes nothing
//   node scripts/sweep-legacy-profiles.mjs --apply         deletes them
//   --hours N   only entries whose newest file is older than N hours (default 2)     --budget-sec N   stop deleting after N seconds (default 600)
// Matches direct children of os.tmpdir() only, by the known legacy prefixes in scripts/lib/legacy-prefixes.mjs, that look like a browser profile
// (Local State / Default / DevToolsActivePort / First Run / empty), are older than --hours, and that no running chrome/msedge references.
// Nothing runs this automatically; the app-owned root (<tmpdir>/gb-profiles) is swept by scripts/lib/temp-profile.mjs instead.
import { readdirSync, statSync, lstatSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { KNOWN_PREFIXES } from './lib/legacy-prefixes.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const apply = args.includes('--apply'), hours = opt('--hours', 2), budgetMs = opt('--budget-sec', 600) * 1000;
const tmp = resolve(tmpdir());
const newest = d => { let m = statSync(d).mtimeMs; try { for (const e of readdirSync(d)) { try { m = Math.max(m, statSync(join(d, e)).mtimeMs); } catch {} } } catch {} return m; };
const looksLikeProfile = d => { try { const e = readdirSync(d); return e.length === 0 || e.includes('Local State') || e.includes('Default') || e.includes('DevToolsActivePort') || e.includes('First Run'); } catch { return false; } };
let browserCmds = '';
try {
  const r = process.platform === 'win32'
    ? spawnSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' OR Name='msedge.exe'\" | ForEach-Object { $_.CommandLine }"], { encoding: 'utf8', maxBuffer: 1 << 28 })
    : spawnSync('ps', ['-eo', 'args='], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(String(r.stderr || r.status));
  browserCmds = r.stdout;
} catch (e) { if (apply) { console.error('cannot list running browsers (' + e.message + '); refusing --apply'); process.exit(2); } console.error('note: could not list running browsers: ' + e.message); }
const cutoff = Date.now() - hours * 3600e3, t0 = Date.now();
let match = 0, removed = 0, skipped = 0; const sample = [];
for (const n of readdirSync(tmp)) {
  if (!KNOWN_PREFIXES.some(p => n.startsWith(p))) continue;
  const d = join(tmp, n);
  try {
    if (dirname(resolve(d)) !== tmp || !lstatSync(d).isDirectory() || newest(d) > cutoff || !looksLikeProfile(d) || browserCmds.includes(d)) { skipped++; continue; }
    match++; if (sample.length < 5) sample.push(n);
    if (apply) { if (Date.now() - t0 > budgetMs) continue; rmSync(d, { recursive: true, force: true, maxRetries: 3, retryDelay: 250 }); if (!existsSync(d)) removed++; }
  } catch { skipped++; }
}
console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', hours, matched: match, removed, skipped, sample }));
if (!apply && match) console.log('re-run with --apply to delete the matched dirs');
