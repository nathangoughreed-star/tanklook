// P7 feasibility probe: which WebGL adapter does headless Edge pick under each launch flag / context powerPreference?
// Light (about:blank, one tiny WebGL context per case). Output: data/w2/p7-probe.json. Harness only, no app code.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CASES = [
  { id: 'default', flags: [] },
  { id: 'force_high_performance_gpu', flags: ['--force_high_performance_gpu'] },
  { id: 'force_low_power_gpu', flags: ['--force_low_power_gpu'] },
  { id: 'angle-d3d11', flags: ['--use-angle=d3d11'] },
  { id: 'angle-d3d11-high', flags: ['--use-angle=d3d11', '--force_high_performance_gpu'] },
];
const JS = pp => `(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2', ${pp ? `{ powerPreference: '${pp}' }` : '{}'}); if (!g) return { error: 'no webgl2' }; const x = g.getExtension('WEBGL_debug_renderer_info'); return { renderer: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : null, attr: g.getContextAttributes().powerPreference }; })()`;
async function run(c) {
  const profile = mkdtempSync(join(tmpdir(), 'p7probe-')); let ws, proc;
  const out = { id: c.id, flags: c.flags, results: {} };
  try {
    proc = spawn(exe, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--ignore-gpu-blocklist', ...c.flags, 'about:blank'], { stdio: 'ignore' });
    const file = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 300 && !existsSync(file); i++) await sleep(100);
    const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
    ws = new WebSocket(`ws://127.0.0.1:${port}${path}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); };
    const send = (method, params = {}, sessionId) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
    const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
    await sleep(500);
    for (const pp of [null, 'high-performance', 'low-power']) {
      const r = await send('Runtime.evaluate', { expression: JS(pp), returnByValue: true }, sessionId); out.results[pp ?? 'none'] = r.result?.result?.value ?? r;
    }
  } catch (e) { out.error = String(e); } finally {
    try { ws?.close(); proc?.kill(); execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${profile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' }); } catch {}
    await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch {}
  }
  return out;
}
const all = []; for (const c of CASES) { const r = await run(c); all.push(r); console.log(c.id, JSON.stringify(r.results), r.error ?? ''); }
const adapters = execFileSync('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion | ConvertTo-Json -Compress'], { encoding: 'utf8' }).trim();
mkdirSync('research/programs/perf-campaign/data/w2', { recursive: true });
writeFileSync('research/programs/perf-campaign/data/w2/p7-probe.json', JSON.stringify({ at: new Date().toISOString(), adapters: JSON.parse(adapters), cases: all }, null, 1));
