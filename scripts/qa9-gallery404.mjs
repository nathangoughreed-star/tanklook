// QA9 (R343): count /gallery/ 404s per subfolder across the Animals, Plants, Equipment (every category) and Tank pickers.
//   node scripts/qa9-gallery404.mjs [--url https://tanklook.com/] [--tag before]     (no --url: serves dist/ on 5733)
// Run low priority: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa9-gallery404.mjs ...
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve } from './dqa-lib.mjs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const a = process.argv.slice(2), arg = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d;
const url = arg('--url', 'http://127.0.0.1:5733/'), tag = arg('--tag', 'run'), OUT = 'research/screens/QA9'; mkdirSync(OUT, { recursive: true });
const srv = url.includes('127.0.0.1') ? await serve('dist', 5733) : null;
const bad = new Map();   // url -> status
const b = await F.newBrowser('qa9', OUT); const log = { url, tag };
try {
  const t = await F.openApp(b, url, 'N');
  await t.send('Network.enable');
  let total = 0;
  b.listeners.push(m => {
    if (m.sessionId !== t.sid) return;
    if (m.method === 'Network.responseReceived' && /\/gallery\//.test(m.params.response.url)) { total++; if (m.params.response.status >= 400) bad.set(m.params.response.url, m.params.response.status); }
  });
  await F.blankFresh(t); await sleep(1500);
  const step = async (name, fn) => { try { await fn(); } catch (e) { log['ERR ' + name] = String(e.message).slice(0, 200); } await sleep(1500); };
  const scroll = () => t.ev(`(async () => { for (const e of document.querySelectorAll('*')) if (e.scrollHeight > e.clientHeight + 50 && getComputedStyle(e).overflowY !== 'visible') { for (let y = 0; y < e.scrollHeight; y += 400) { e.scrollTop = y; await new Promise(r => setTimeout(r, 120)); } } })()`);
  const openAll = async () => { for (let i = 0; i < 3; i++) { await t.ev(`document.querySelectorAll('details').forEach(d => { d.open = true; }); document.querySelectorAll('[aria-expanded=false]').forEach(e => { if (!e.closest('header, nav, [role=menu], .rail, .tabbar, .topbar') && !/View|More|Settings|menu/i.test(e.getAttribute('aria-label') || e.innerText || '') && e.getBoundingClientRect().left > 600) e.click(); })`); await sleep(500); } };
  await step('tank', async () => {
    await t.clickText('^Tank$'); await sleep(1500);
    await t.clickText('Change…', { optional: true }); await sleep(1500); await t.clickLabel('^Commercial tanks', { optional: true }); await sleep(1000); await openAll(); await sleep(800); await scroll(); await sleep(1500);
    await t.shot(join(OUT, tag + '-tank-picker.jpg'));
    await t.clickText('^Done$', { optional: true }); await sleep(800); await t.clickText('^Tank$', { optional: true }); await sleep(1000); await openAll(); await scroll(); await t.shot(join(OUT, tag + '-tank-sections.jpg'));
  });
  await step('plants', async () => { await t.clickText('^Plants$'); await sleep(2500); await scroll(); await sleep(1500); await t.shot(join(OUT, tag + '-plants.jpg')); });
  await step('animals', async () => { await t.clickText('^Animals$'); await sleep(2500); await scroll(); await sleep(1500); });
  await step('equipment', async () => {
    await t.clickText('^Equipment$'); await sleep(2000);
    await openAll(); await scroll(); await t.clickText('^Plumbing$', { optional: true }); await sleep(800); await openAll(); await scroll();
    await sleep(1500); await t.shot(join(OUT, tag + '-gear.jpg'));
  });
  await sleep(1500);
  log.galleryResponses = total;
  const by = {};
  for (const [u, s] of bad) { const m = u.match(/\/gallery\/(?:([^/]+)\/)?[^/]+$/); const k = m?.[1] ?? 'animals(root)'; (by[k] ??= []).push(u.split('/gallery/')[1] + ' ' + s); }
  log.counts = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])); log.missing = by;
} catch (e) { log.ERROR = String(e.message).slice(0, 400); } finally {
  b.close(); writeFileSync(join(OUT, `404-${tag}.json`), JSON.stringify(log, null, 1)); console.log(JSON.stringify({ ...log, missing: undefined }, null, 1)); srv?.close(); process.exit(0);
}
