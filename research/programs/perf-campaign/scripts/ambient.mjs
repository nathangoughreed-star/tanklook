// Ambient machine sampler (perf-campaign). Usage:
//   import { startAmbient } from './ambient.mjs'; const a = startAmbient(csvPath); ...; a.mark(); ...; const sum = await a.stop(markMs)
// Wraps `typeperf` (2 s interval): total CPU %, CPU performance % (clock vs base), CPU frequency MHz, GPU Engine 3D utilization
// summed per adapter LUID, thermal-zone temperature. The sampler itself adds a small load (a few tenths of a percent CPU): label as such.
import { spawn, execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
const COUNTERS = ['\\Processor(_Total)\\% Processor Time', '\\Processor Information(_Total)\\% Processor Performance', '\\Processor Information(_Total)\\Processor Frequency',
  '\\GPU Engine(*)\\Utilization Percentage', '\\Thermal Zone Information(*)\\Temperature'];
export function startAmbient(csv, si = 2) {
  const p = spawn('typeperf', [...COUNTERS, '-si', String(si), '-o', csv, '-y'], { stdio: 'ignore', windowsHide: true });
  return {
    pid: p.pid,
    stop() { return new Promise(res => { p.once('exit', () => res()); try { execSync(`taskkill /PID ${p.pid} /T /F`, { stdio: 'ignore' }); } catch { res(); } setTimeout(res, 3000); }); },
  };
}
const q = (a, f) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(f * s.length))].toFixed(2); };
const mean = a => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null);
// summarize(csv, splitMs): rows before splitMs (epoch ms) = ambient before the job, rows after = during the job (ambient + the job's own load)
export function summarize(csv, splitMs) {
  if (!existsSync(csv)) return { error: 'no csv' };
  const lines = readFileSync(csv, 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('","').map(c => c.replace(/^"|"$/g, '')));
  const head = lines[0]; const idx = n => head.findIndex(h => h.includes(n));
  const iCpu = idx('% Processor Time'), iPerf = idx('% Processor Performance'), iFreq = idx('Processor Frequency');
  const gpuCols = head.map((h, i) => [h, i]).filter(([h]) => /GPU Engine/.test(h) && /engtype_3D/i.test(h));
  const tempCols = head.map((h, i) => [h, i]).filter(([h]) => /Thermal Zone.*\\Temperature/.test(h));
  const rows = lines.slice(1).map(r => {
    const t = new Date(r[0].replace(/(\d+)\/(\d+)\/(\d+) /, '$3-$1-$2T')).getTime();
    const byLuid = {};
    for (const [h, i] of gpuCols) { const m = /luid_(0x[0-9a-f]+_0x[0-9a-f]+)/i.exec(h); const k = m ? m[1] : '?'; byLuid[k] = (byLuid[k] ?? 0) + (+r[i] || 0); }
    const temps = tempCols.map(([, i]) => +r[i]).filter(x => x > 0);
    return { t, cpu: +r[iCpu], perf: +r[iPerf], freq: +r[iFreq], gpu: byLuid, temp: temps.length ? Math.max(...temps) : null };
  }).filter(r => isFinite(r.cpu));
  const part = rs => {
    const luids = [...new Set(rs.flatMap(r => Object.keys(r.gpu)))], g = {};
    for (const l of luids) { const v = rs.map(r => r.gpu[l] ?? 0); g[l] = { mean: mean(v), p95: q(v, 0.95), max: q(v, 1) }; }
    const t = rs.map(r => r.temp).filter(x => x != null);
    return { n: rs.length, cpuMean: mean(rs.map(r => r.cpu)), cpuP95: q(rs.map(r => r.cpu), 0.95), cpuMax: q(rs.map(r => r.cpu), 1), perfMeanPct: mean(rs.map(r => r.perf)), freqMeanMHz: mean(rs.map(r => r.freq)), gpu3dByLuid: g, tempMaxRaw: t.length ? q(t, 1) : null, tempMeanRaw: mean(t) };
  };
  return { columns: { gpu3d: gpuCols.length, temp: tempCols.length }, before: part(rows.filter(r => r.t < splitMs)), during: part(rows.filter(r => r.t >= splitMs)) };
}
