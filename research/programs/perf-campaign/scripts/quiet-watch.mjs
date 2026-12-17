// Quiet-window watcher (perf campaign, 12-17 second window). No model polling: run in background, read result file.
// Sample 30 s blocks (typeperf 2 s x15): total CPU %, GPU Engine 3D % summed (all adapters). Quiet = 10 consecutive blocks (5 min)
// with block CPU mean <= CPU_MAX and block GPU3D mean <= GPU_MAX. Gives up after --max-min minutes (default 120).
// Usage: node quiet-watch.mjs <out.json> [--cpu 12] [--gpu 5] [--max-min 120]
import { execFileSync } from 'node:child_process';
import { writeFileSync, appendFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[2]; const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? +process.argv[i + 1] : d; };
const CPU_MAX = arg('--cpu', 12), GPU_MAX = arg('--gpu', 5), MAX_MIN = arg('--max-min', 120), NEED = 10;
const t0 = Date.now(); const log = []; let streak = 0;
const procs = () => { try { const o = execFileSync('powershell', ['-NoProfile', '-Command',
  "Get-Process node,msedge,chrome,vite,python,pythonw -ErrorAction SilentlyContinue | Group-Object Name | ForEach-Object { $_.Name + '=' + $_.Count }"], { encoding: 'utf8' }); return o.trim().split(/\r?\n/).filter(Boolean).join(' '); } catch { return '?'; } };
const sample = () => {
  const d = mkdtempSync(join(tmpdir(), 'qw-')); const csv = join(d, 's.csv');
  execFileSync('typeperf', ['\\Processor(_Total)\\% Processor Time', '\\GPU Engine(*)\\Utilization Percentage', '-si', '2', '-sc', '15', '-o', csv, '-y'], { stdio: 'ignore' });
  const L = readFileSync(csv, 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('","').map(c => c.replace(/^"|"$/g, '')));
  const head = L[0]; const g = head.map((h, i) => [h, i]).filter(([h]) => /engtype_3D/i.test(h)).map(([, i]) => i);
  const rows = L.slice(1); const cpu = rows.map(r => +r[1] || 0); const gpu = rows.map(r => g.reduce((s, i) => s + (+r[i] || 0), 0));
  const m = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  return { cpu: +m(cpu).toFixed(1), cpuMax: +Math.max(...cpu).toFixed(1), gpu3d: +m(gpu).toFixed(1) };
};
const save = (status) => writeFileSync(out, JSON.stringify({ status, startedAt: new Date(t0).toISOString(), now: new Date().toISOString(), thresholds: { CPU_MAX, GPU_MAX, NEED }, streak, log }, null, 1));
save('watching');
while (true) {
  const s = sample(); s.t = new Date().toISOString(); s.procs = procs(); log.push(s);
  streak = (s.cpu <= CPU_MAX && s.gpu3d <= GPU_MAX) ? streak + 1 : 0;
  if (streak >= NEED) { save('QUIET'); process.exit(0); }
  if ((Date.now() - t0) / 60000 > MAX_MIN) { save('TIMEOUT'); process.exit(2); }
  save('watching');
}
