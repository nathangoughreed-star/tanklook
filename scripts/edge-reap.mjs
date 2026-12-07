// Headless Edge cleanup for bench / screenshot scripts (C35 2026-12-07, after 32 orphaned bench browsers held 56.6 GB and filled C:).
// Library:  import { killProfile, reapOnExit } from './edge-reap.mjs';
//   killProfile(profile)  synchronously ends every msedge.exe whose command line contains that --user-data-dir (exact substring, no
//                         wildcard or escaping games: the old inline `-like '*C:\\\\Users...*'` pattern doubled the backslashes and never matched).
//   reapOnExit(profile)   also ends it when this node process exits, throws, or gets Ctrl-C / SIGTERM (a finally block does not run then).
// CLI:      node scripts/edge-reap.mjs [--hours 2] [--dry]
//   ends headless msedge.exe started more than --hours ago whose --user-data-dir is under the temp folder (only throwaway bench profiles,
//   never the user's own Edge). Run it after any bench session, or whenever a stopped chat may have left browsers behind.
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ps = cmd => spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', cmd], { encoding: 'utf8', windowsHide: true });
const lit = s => `'${String(s).replace(/'/g, "''")}'`;

export function killProfile(profile) {
  if (!profile || process.platform !== 'win32') return 0;
  const r = ps(`$p=${lit(profile)}; $n=0; Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($p) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; $n++ }; $n`);
  return Number((r.stdout || '0').trim()) || 0;
}

const owned = new Set();
let hooked = false;
export function reapOnExit(profile) {
  owned.add(profile);
  if (hooked) return;
  hooked = true;
  const all = () => { for (const p of owned) killProfile(p); owned.clear(); };
  process.on('exit', all);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sig, () => { all(); process.exit(130); });
  process.on('uncaughtException', e => { console.error(e); all(); process.exit(1); });
  process.on('unhandledRejection', e => { console.error(e); all(); process.exit(1); });
}

export function reapStale(hours = 2, dry = false) {
  if (process.platform !== 'win32') return [];
  const r = ps(`$t=${lit(tmpdir())}; $cut=(Get-Date).AddHours(-${Number(hours)}); Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $c = $_.CommandLine; $c -and $c -match '--headless' -and ($c.Contains('--user-data-dir=' + $t) -or $c.Contains('--user-data-dir="' + $t)) } | Where-Object { $_.CreationDate -lt $cut } | ForEach-Object { $m = [regex]::Match($_.CommandLine, '--user-data-dir="?([^" ]+)'); '{0}\t{1}\t{2}' -f $_.ProcessId, $_.CreationDate.ToString('s'), $m.Groups[1].Value }`);
  const rows = (r.stdout || '').trim().split(/\r?\n/).filter(Boolean).map(l => { const [pid, since, profile] = l.split('\t'); return { pid: +pid, since, profile }; });
  if (!dry) for (const x of rows) ps(`Stop-Process -Id ${x.pid} -Force -ErrorAction SilentlyContinue`);
  return rows;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2), i = a.indexOf('--hours');
  const rows = reapStale(i < 0 ? 2 : +a[i + 1], a.includes('--dry'));
  const profiles = [...new Set(rows.map(r => r.profile))];
  console.log(`edge-reap: ${a.includes('--dry') ? 'would end' : 'ended'} ${rows.length} headless msedge process(es) in ${profiles.length} temp profile(s)${profiles.length ? ': ' + profiles.join(', ') : ''}`);
}
