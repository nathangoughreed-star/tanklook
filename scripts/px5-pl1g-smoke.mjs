// PX5 smoke test (R331/R342): on a normal SHIPPED build the benchmark controls ?pl1g=0 and ?pl1g=count must have no effect.
//   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/px5-pl1g-smoke.mjs [--url https://tanklook.com/] [--out research/chatgpt/data/PX5]
// Fresh headless Edge per condition, real UI clicks (dqa-flow) add plant species to a 20 long, GL counters are injected before the
// page scripts: cumulative bufferData bytes (geometry uploaded) and, over a 4 s window after settling, per-frame vertices submitted
// by drawElements/drawArrays (median over frames). Math.random is seeded. Positive control: ?pl1=all vs no flag must differ.
import { join } from 'node:path'; import { writeFileSync, mkdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
import * as F from './dqa-flow.mjs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const URL0 = opt('url', 'https://tanklook.com/'), OUT = opt('out', 'research/chatgpt/data/PX5'); mkdirSync(OUT, { recursive: true });
const { sleep } = F;
const SEED = `(() => { let s = 12345 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;
const GLC = `(() => { const W = window.__px5 = { bufBytes: 0, bufCalls: 0, frameV: [], cur: 0, rec: false };
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    const bd = P.bufferData; P.bufferData = function (t, d, ...r) { W.bufCalls++; W.bufBytes += typeof d === 'number' ? d : (d?.byteLength ?? 0); return bd.call(this, t, d, ...r); };
    const de = P.drawElements; P.drawElements = function (m, c, ...r) { W.cur += c; return de.call(this, m, c, ...r); };
    const da = P.drawArrays; P.drawArrays = function (m, f, c) { W.cur += c; return da.call(this, m, f, c); }; }
  { const P = WebGL2RenderingContext.prototype, o1 = P.drawElementsInstanced, o2 = P.drawArraysInstanced;
    P.drawElementsInstanced = function (m, c, ty, off, n) { W.cur += c * n; return o1.call(this, m, c, ty, off, n); };
    P.drawArraysInstanced = function (m, f, c, n) { W.cur += c * n; return o2.call(this, m, f, c, n); }; }
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => raf(ts => { if (W.rec && W.cur) W.frameV.push(W.cur); W.cur = 0; cb(ts); }); })();`;
const PLANTS = ['Hornwort', 'Ludwigia', 'Anacharis', 'Water lettuce', 'Lotus', 'Cryptocoryne'];
const CONDS = [['A1', '?pl1=all'], ['B', '?pl1=all&pl1g=0'], ['C', '?pl1=all&pl1g=count'], ['A2', '?pl1=all'], ['OFF', '?x=1'], ['OFF-g0', '?pl1g=0']];
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const results = [];
for (const [id, q] of CONDS) {
  const b = await F.newBrowser('px5-' + id, OUT); const rec = { id, q };
  try {
    const t = await F.openApp(b, URL0 + q, id, { inject: [SEED, GLC] });
    await t.waitApp(); rec.build = await t.build(); rec.hasHandle = await t.ev(`typeof window.__gb`);
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
    rec.added = [];
    for (const p of PLANTS) { try { await F.addPlant(t, p); rec.added.push(p); } catch (e) { rec.added.push(p + ' FAILED'); } }
    await sleep(6000);
    await t.ev(`window.__px5.frameV.length = 0; window.__px5.rec = true`); await sleep(4000); await t.ev(`window.__px5.rec = false`);
    const g = await t.ev(`({ bufBytes: window.__px5.bufBytes, bufCalls: window.__px5.bufCalls, v: window.__px5.frameV })`);
    rec.bufBytes = g.bufBytes; rec.bufCalls = g.bufCalls; rec.frames = g.v.length; rec.vertsMedian = med(g.v); rec.vertsMin = Math.min(...g.v); rec.vertsMax = Math.max(...g.v);
    rec.plantText = await t.ev(`(document.body.innerText.match(/\\d+\\s+plants?/i)||[])[0] || ''`);
    const shot = await t.send('Page.captureScreenshot', { format: 'png' }); rec.pngSha = createHash('sha1').update(Buffer.from(shot.data, 'base64')).digest('hex').slice(0, 12);
    writeFileSync(join(OUT, `shot-${id}.png`), Buffer.from(shot.data, 'base64'));
    rec.console = F.quietConsole(t).slice(0, 5);
  } catch (e) { rec.error = String(e.message).slice(0, 300); } finally { b.close(); }
  console.log(JSON.stringify(rec)); results.push(rec); await sleep(1500);
}
writeFileSync(join(OUT, 'smoke-results.json'), JSON.stringify({ url: URL0, date: new Date().toISOString(), plants: PLANTS, results }, null, 1));
