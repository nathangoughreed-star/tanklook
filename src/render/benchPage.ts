// PX1 / R329: on-device bench page. Opened by `?bench=<tank>` (clownnano | planted | blackwater | stress, or any example id); with no `bench` in the address nothing in here is
// loaded and the app is byte-for-byte what it was (boot.tsx only reads the one query parameter). INSTRUMENTATION ONLY: it loads a reference tank, lets the app's own loop run for a
// fixed time (`&secs=` per mode, default 30; `&warm=` default 5; `&mode=swim|orbit|both`, default both; `&edit=1` makes a small scene edit every 5 s; `&soak=1` is `mode=orbit&edit=1&secs=1200`),
// and shows a JSON a tester can copy and send back. Nothing is saved (the tank is never autosaved) and the image is not changed.
// Same definitions as scripts/po1-bench.mjs: a draw is one `viewer.draw()`; a POSE UPDATE is a draw at which the animation clock (`viewer.swayT`) advanced; rAF intervals are what the display shows.
// Goals (research/programs/hardware-targets.md, provisional): typical tanks 30 FPS and p95 frame interval at most 50 ms, stress 20 FPS and 75 ms. Judged on the orbit mode (camera in motion).
import type { Viewer } from './viewer';
import type { Store } from '../scene/store';

interface V { swayT: number; swim: boolean; sway: boolean; swimAuto: boolean; draw(): void; drifters: unknown[]; renderer: { getPixelRatio(): number; domElement: HTMLCanvasElement; info: { render: { calls: number; triangles: number }; autoReset: boolean; reset(): void }; getContext(): WebGL2RenderingContext } }
const pct = (a: number[], f: number) => { const x = a.filter(Number.isFinite).sort((p, q) => p - q); return x.length ? +x[Math.min(x.length - 1, Math.floor(f * x.length))].toFixed(2) : null; };
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const cv = (a: number[]) => { const m = mean(a); return a.length > 1 && m ? +(Math.sqrt(mean(a.map(x => (x - m) ** 2))) / m).toFixed(3) : null; };
const longs = (a: number[], ms: number) => a.filter(g => g > ms).length;
const heapMB = () => { const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; return m ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null; };

export async function runBench(viewer: Viewer, store: Store, q: URLSearchParams) {
  const v = viewer as unknown as V, soak = q.has('soak'), tank = q.get('bench') ?? '';
  const secs = +(q.get('secs') ?? (soak ? 1200 : 30)), warm = +(q.get('warm') ?? 5), mode = soak ? 'orbit' : q.get('mode') ?? 'both', edit = soak || q.has('edit');
  const modes = mode === 'both' ? ['swim', 'orbit'] : [mode === 'orbit' ? 'orbit' : 'swim'];
  const stress = tank === 'stress';
  // the tank fills the whole window and the app's panels and sheets are hidden (still mounted: nothing is removed), so every device draws the same full-viewport canvas
  const css = document.createElement('style'); css.textContent = '#ui2{visibility:hidden!important} #ui2 .vhost{visibility:visible!important;position:fixed!important;inset:0!important;z-index:99000!important;width:auto!important;height:auto!important} dialog,[role=dialog]{display:none!important}'; document.head.append(css);
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;padding:10px 12px;font:13px/1.35 system-ui,sans-serif;color:#fff;background:rgba(10,20,30,.88);max-height:55vh;overflow:auto';
  const status = document.createElement('div'); box.append(status); document.body.append(box);
  const say = (s: string) => { status.textContent = s; };
  const canvas = v.renderer.domElement; let lost = 0, restored = 0;
  canvas.addEventListener('webglcontextlost', () => { lost++; }); canvas.addEventListener('webglcontextrestored', () => { restored++; });
  const gl = v.renderer.getContext(), info = v.renderer.info; info.autoReset = false;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const raf = () => new Promise<number>(r => requestAnimationFrame(r));
  for (let i = 0; i < 1200; i++) { const x = v as unknown as { reveal?: unknown; needsBuild?: boolean }; if (!x.reveal && !x.needsBuild && v.drifters.length > 0) break; say(`Loading the ${tank} tank...`); await raf(); } // the first build (live fish art loads first)
  const results: Record<string, unknown>[] = [], heap0 = heapMB(), t00 = performance.now();
  v.swim = true; v.swimAuto = false; v.sway = true;
  for (const m of modes) {
    const L = { t: [] as number[], sw: [] as number[], cpu: [] as number[], calls: [] as number[], tris: [] as number[], ratio: [] as number[] }, rafs: number[] = []; let rec = false;
    const od = v.draw.bind(v);
    v.draw = function () { if (!rec) return od(); info.reset(); const t = performance.now(); od(); const c = performance.now() - t; L.t.push(t); L.sw.push(v.swayT); L.cpu.push(c); L.calls.push(info.render.calls); L.tris.push(info.render.triangles); L.ratio.push(v.renderer.getPixelRatio()); };
    let dirn = 1, k = 0, last = performance.now(), ed = 0, lastEdit = performance.now(), phase = 'warm-up';
    const tick = setInterval(() => { const done = Math.round((performance.now() - tEnd0) / 1000); say(`Benchmark ${tank}, ${m} mode, ${phase}: ${Math.max(0, done)} s of ${phase === 'warm-up' ? warm : secs} s. Keep this tab in front and leave the device alone.`); }, 500);
    let tEnd0 = performance.now();
    const step = async () => {
      if (m === 'orbit') store.cam(c => { c.az += 1.5 * dirn; if (Math.abs(c.az - 12) > 25) dirn = -dirn; });
      else if (k % 60 === 0) window.dispatchEvent(new Event('pointermove'));
      if (edit && performance.now() - lastEdit > 5000) { lastEdit = performance.now(); ed++; store.update(sc => { const f = sc.tanks[0]?.fish[0]; if (f) f.x += ed % 2 ? 5 : -5; }, { kind: 'scene' }); }
      const n = await raf(); if (rec) rafs.push(n - last); last = n; k++;
    };
    while (performance.now() - tEnd0 < warm * 1000) await step();
    phase = 'measuring'; tEnd0 = performance.now(); rec = true; const t0 = performance.now(), h0 = heapMB();
    while (performance.now() - t0 < secs * 1000) await step();
    rec = false; clearInterval(tick); v.draw = od as typeof v.draw; const span = performance.now() - t0, s = span / 1000;
    const gaps = L.t.slice(1).map((t, i) => t - L.t[i]), pt: number[] = [], dsw: number[] = [];
    for (let i = 1; i < L.t.length; i++) if (L.sw[i] !== L.sw[i - 1]) { pt.push(L.t[i]); dsw.push(L.sw[i] - L.sw[i - 1]); }
    const pg = pt.slice(1).map((t, i) => t - pt[i]), qn = Math.floor(gaps.length / 4), quart = [0, 1, 2, 3].map(i => pct(gaps.slice(i * qn, (i + 1) * qn), 0.5));
    const fps = +(L.t.length / s).toFixed(2), p95 = pct(gaps, 0.95), goalFps = stress ? 20 : 30, goalP95 = stress ? 75 : 50;
    results.push({ mode: m, seconds: +s.toFixed(1), draws: L.t.length, deliveredFps: fps, drawGapMs: { p50: pct(gaps, 0.5), p95, p99: pct(gaps, 0.99), max: pct(gaps, 1) }, long33: longs(gaps, 33.4), long50: longs(gaps, 50), long75: longs(gaps, 75),
      rafGapMs: { p50: pct(rafs, 0.5), p95: pct(rafs, 0.95), p99: pct(rafs, 0.99), max: pct(rafs, 1) }, rafLong33: longs(rafs, 33.4), rafLong50: longs(rafs, 50),
      poseUpdates: pt.length, posesPerSecond: +(pt.length / s).toFixed(2), poseGapMs: { p50: pct(pg, 0.5), p95: pct(pg, 0.95), p99: pct(pg, 0.99), max: pct(pg, 1) }, poseGapCV: cv(pg), animStepMs: { p50: pct(dsw, 0.5), p95: pct(dsw, 0.95) },
      cpuDrawMs: { p50: pct(L.cpu, 0.5), p95: pct(L.cpu, 0.95) }, drawCalls: pct(L.calls, 0.5), triangles: pct(L.tris, 0.5), pixelRatio: { start: L.ratio[0] ?? null, end: L.ratio[L.ratio.length - 1] ?? null, min: Math.min(...L.ratio, 9), median: pct(L.ratio, 0.5) },
      drawGapP50ByQuarter: quart, heapMB: { start: h0, end: heapMB() }, edits: ed,
      goal: m === 'orbit' ? { fps: goalFps, p95Ms: goalP95, meetsFps: fps >= goalFps, meetsP95: p95 != null && p95 <= goalP95 } : 'judged on the orbit mode' });
  }
  const dr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : null;
  const out = { bench: 'tanklook-bench-1', tank, class: stress ? 'stress' : 'typical-or-simple', build: (typeof __BUILD__ !== 'undefined' ? __BUILD__.n : null), at: new Date().toISOString(), totalSeconds: +((performance.now() - t00) / 1000).toFixed(1),
    device: { ua: navigator.userAgent, platform: navigator.platform, cores: navigator.hardwareConcurrency ?? null, deviceMemoryGB: (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? null, touchPoints: navigator.maxTouchPoints, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight], screen: [screen.width, screen.height], canvas: [canvas.width, canvas.height], gpu: dr, gl2: typeof WebGL2RenderingContext !== 'undefined' },
    fish: v.drifters.length, contextLost: lost, contextRestored: restored, heapMB: { start: heap0, end: heapMB() }, modes: results };
  const text = JSON.stringify(out, null, 1), line = results.map(r => `${r.mode}: ${r.deliveredFps} fps, p95 ${(r.drawGapMs as { p95: number | null }).p95} ms, ${r.posesPerSecond} poses/s`).join('; ');
  status.textContent = ''; const h = document.createElement('div'); h.textContent = `Benchmark done (${tank}). ${line}. Context lost ${lost}.`; h.style.fontWeight = '600';
  const ta = document.createElement('textarea'); ta.readOnly = true; ta.value = text; ta.style.cssText = 'width:100%;height:30vh;margin-top:8px;font:11px/1.3 ui-monospace,monospace;background:#0b1620;color:#cfe;border:1px solid #456';
  const btn = document.createElement('button'); btn.textContent = 'Copy JSON'; btn.style.cssText = 'margin-top:8px;padding:10px 16px;font:600 14px system-ui;border-radius:6px;color:#000;background:#eef;border:1px solid #88a';
  btn.onclick = () => { ta.select(); const done = () => { btn.textContent = 'Copied. Paste it into a message.'; }; if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => { document.execCommand('copy'); done(); }); else { document.execCommand('copy'); done(); } };
  box.append(h, btn, ta); (window as unknown as { __benchResult?: unknown }).__benchResult = out;
  return out;
}
