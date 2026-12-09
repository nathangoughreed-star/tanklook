// DQA-04F mobile completion (QA checkpoint 2026-12-09-rolling-dqa): 390x844 (mobile emulation) and 768x1024, the whole beginner path (betta door plan -> equipment (filter, heater, lid) -> costs ->
// Save -> saved Open -> print / shopping list), not just the first four clicks. Per step: reachable by a real click, horizontal overflow, controls clipped off-screen, targets under 24 px, how far the
// surface scrolls. No consumer-performance claims.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const loaded = t => t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000);
const probe = t => t.ev(`(() => { const vw = innerWidth, vh = innerHeight; const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const clipped = [...document.querySelectorAll('button,input,select,a[href]')].filter(e => vis(e) && (e.getBoundingClientRect().right > vw + 1 || e.getBoundingClientRect().left < -1)).slice(0, 5).map(e => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 30));
  const small = [...document.querySelectorAll('button,[role=button],input,select')].filter(e => { const r = e.getBoundingClientRect(); return vis(e) && (r.height < 24 || r.width < 24) && getComputedStyle(e).visibility !== 'hidden'; }).length;
  const sc = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) && vis(e)).map(e => e.scrollHeight - e.clientHeight).sort((a, b) => b - a)[0] || 0;
  return { overflowX: document.documentElement.scrollWidth > vw + 1, clipped, smallTargets: small, scrollableExtraPx: sc }; })()`);

async function path(ctx, key, vp) {
  const b = await F.newBrowser('04f-' + key, ctx.out), dl = b.downloadDir;
  const steps = [];
  try {
    const t = await F.openApp(b, ctx.url, key, { viewport: vp }); if (key === '390x844') await header(ctx, b, t);
    const step = async (name, fn) => {
      const s = Date.now(); let ok = true, err = '';
      try { await fn(); } catch (e) { ok = false; err = String(e.message).slice(0, 200); }
      const p = await probe(t).catch(() => ({})); await t.shot(join(ctx.out, `${key}-${String(steps.length + 1).padStart(2, '0')}-${name.replace(/\W+/g, '-')}.jpg`)).catch(() => {});
      steps.push({ name, ok, err, ms: Date.now() - s, ...p, clicks: t.nClicks });
      ctx.results.push({ step: `${key}: ${name}`, verdict: ok ? (p.overflowX || (p.clipped ?? []).length ? 'FAIL' : 'PASS') : 'BLOCKED', note: ok ? `overflowX ${p.overflowX}; clipped ${JSON.stringify(p.clipped)}; targets under 24px ${p.smallTargets}; scrollable ${p.scrollableExtraPx}px` : err });
      console.log(`${ok ? 'ok ' : 'BLK'} ${key} ${name} ${JSON.stringify(p)} ${err}`);
      return ok;
    };
    await sleep(1500);
    let ok = await step('start sheet', async () => { await t.click('button.door', 'animal'); await sleep(1500); });
    if (ok) ok = await step('pick betta, plan', async () => { await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500); await t.clickWithin('Betta', '^Add'); await sleep(1000); await t.click('button', '^Plan a tank for these'); await sleep(3500); });
    if (ok) await step('planned card: Choose a filter', async () => { await t.clickText('^Choose a filter'); await loaded(t); await sleep(1500); });
    if (ok) await step('equipment: use first filter', async () => { const u = await t.clickWithin('.', '^Use$'); if (!u) throw new Error('no Use button reachable'); await sleep(1200); });
    if (ok) await step('equipment: Done', async () => { await t.clickText('^Done$'); await sleep(900); });
    if (ok) await step('Tank > Lid and top > lid fix link', async () => { await G.nav(t, 'Tank'); await loaded(t); await sleep(900); await t.click('button,summary,[role=button]', '^Lid and top'); await sleep(900); await t.click('.lidwarn button.linkbtn'); await sleep(1200); });
    if (ok) await step('Tank: Done', async () => { await t.clickText('^Done$'); await sleep(800); });
    if (ok) await step('Equipment > heater > Use', async () => { await G.nav(t, 'Equipment'); await loaded(t); await t.clickLabel('^Temperature Control'); await sleep(700); await t.clickLabel('^Heater$'); await sleep(900); if (!await t.clickWithin('.', '^Use$')) throw new Error('no heater Use'); await sleep(900); await t.clickText('^Done$'); await sleep(800); });
    const habV = await t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^Habitat/.test((x.innerText || '').trim())); return b ? b.innerText.replace(/\\n/g, ' ') : ''; })()`);
    info(ctx, `${key}: Habitat pill after the equipment steps`, habV);
    if (ok) await step('costs: open the cost drawer', async () => { await F.costOpen(t); const tx = flat(await t.text()); info(ctx, `${key}: cost drawer text`, tx.slice(tx.toUpperCase().indexOf('TO SET UP') > 0 ? Math.max(0, tx.toUpperCase().indexOf('TO SET UP') - 120) : 0).slice(0, 500)); });
    if (ok) await step('costs: close', async () => { await F.costClose(t); });
    if (ok) await step('Save in this browser', async () => { await t.click('button', 'Save'); await sleep(1500); info(ctx, `${key}: save toast`, await t.ev(`(document.querySelector('.toast,[role=status]')||{}).innerText||''`)); });
    if (ok) await step('File > Open > Saved tanks > open the saved entry', async () => { await F.fileMenu(t, '^Open'); await sleep(900); await t.clickText('Saved tanks', { optional: true }); await sleep(700); info(ctx, `${key}: Open dialog`, flat(await F.dialogText(t)).slice(0, 200)); await t.click('.libopen', '.'); await sleep(1800); await t.clickText('^Replace$', { optional: true }); await sleep(800); });
    if (ok) await step('Print: open', async () => { await G.nav(t, 'Print'); await loaded(t); await sleep(1500); const tx = flat(await t.text()); dump(ctx, `${key}-print.txt`, tx); info(ctx, `${key}: Print surface (verbatim, first 700)`, tx.slice(0, 700)); });
    if (ok) await step('Print: shopping list controls reachable', async () => { const labels = await t.buttons(); info(ctx, `${key}: Print/shopping controls`, JSON.stringify(labels.filter(x => /print|shopping|copy|download|list|pdf|share|close|done/i.test(x)).slice(0, 12))); const h = await t.ev(`document.querySelectorAll('.pp-sec,[class*=shop],[class*=print]').length`); info(ctx, `${key}: print sections found`, String(h)); });
    dump(ctx, `${key}-steps.json`, steps);
    const done = steps.filter(s => s.ok).length;
    check(ctx, `${key}: the whole path (${steps.length} steps) was completed by real clicks`, steps.length >= 12 && steps.every(s => s.ok), `${done} of ${steps.length} steps reachable; clicks ${t.nClicks}`);
    info(ctx, `${key}: console`, JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
}
export async function run04F(ctx) {
  const only = ctx.arg('only', '');
  if (!only || only === '390') await path(ctx, '390x844', { w: 390, h: 844, mobile: true });
  if (!only || only === '768') await path(ctx, '768x1024', { w: 768, h: 1024, mobile: false });
}
