// DQA-02H (gh#10 comment 7505408728): beginner freshwater flow. Flow A: Start sheet > "From an animal I want" (a betta) > planned tank > required equipment > checklist / cost (shopping)
// guidance. Flow B: manual Sandbox for a known desired tank (20-long, neon, plant). Every UI action is counted (real clicks), time to the first meaningful result is taken from a
// fresh load, unanswered required fields / dead ends are logged. The same Flow A is repeated at 390x844 and 768x1024 as LAYOUT checks only (overflow, clipped controls).
// Subjective impressions are listed separately from broken buttons or contradictory states.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const nl = String.fromCharCode(10);
const flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
const layoutProbe = t => t.ev(`(() => { const vw = innerWidth, vh = innerHeight; const over = document.documentElement.scrollWidth > vw + 1; const clipped = [...document.querySelectorAll('button,input,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.right > vw + 1 || r.left < -1); }).slice(0, 6).map(e => (e.getAttribute('aria-label') || e.innerText || '').slice(0, 30)); const small = [...document.querySelectorAll('button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 24 || r.height < 24); }).length; return { vw, vh, horizontalScroll: over, clippedControls: clipped, buttonsUnder24px: small }; })()`);

async function flowA(ctx, b, key, viewport) {
  const t0 = Date.now();
  const t = await F.openApp(b, ctx.url, key, { viewport }); if (key === 'A-desktop') await header(ctx, b, t);
  const step = async (name, fn) => { const s = Date.now(); try { await fn(); info(ctx, `${key}: ${name}`, `${Date.now() - s} ms; clicks so far ${t.nClicks ?? 0}`); return true; } catch (e) { ctx.results.push({ step: `${key}: ${name}`, verdict: 'BLOCKED', note: 'dead end / harness: ' + String(e.message).slice(0, 220) }); console.log(`BLOCKED ${key}: ${name}`); await t.shot(join(ctx.out, `${key}-DEADEND-${name.replace(/\W+/g, '-')}.jpg`)); return false; } };
  await sleep(1500);
  await t.shot(join(ctx.out, `${key}-0-start.jpg`)); info(ctx, `${key}: start sheet doors`, flat(await F.dialogText(t)).slice(0, 400));
  let ok = await step('open "From an animal I want"', async () => { await t.click('button.door', 'animal'); await sleep(1500); });
  if (ok) ok = await step('pick a betta', async () => { await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500); await t.clickWithin('Betta', '^Add'); await sleep(1000); });
  if (ok) { await t.shot(join(ctx.out, `${key}-1-door.jpg`)); info(ctx, `${key}: door plan text`, flat(await F.dialogText(t)).slice(-420)); }
  if (ok) ok = await step('plan a tank', async () => { await t.click('button', '^Plan a tank for these'); await sleep(3000); });
  const firstResult = Date.now() - t0;
  info(ctx, `${key}: time from load to the first planned tank`, `${firstResult} ms, ${t.nClicks ?? 0} clicks (includes the harness's own settle waits of about 8 s)`);
  await t.shot(join(ctx.out, `${key}-2-planned.jpg`));
  const head = flat(await t.ev(`(document.querySelector('header,.topbar') || document.body).innerText`)).slice(0, 220); info(ctx, `${key}: header after planning`, head);
  if (key === 'A-desktop') {
    await step('Habitat check', async () => { await t.click('button', '^Habitat'); await sleep(1500); const a = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); dump(ctx, `${key}-habitat.txt`, a); info(ctx, `${key}: Habitat check text (verbatim)`, a.slice(0, 700)); await t.shot(join(ctx.out, `${key}-3-habitat.jpg`)); await t.key('Escape'); await sleep(500); });
    await step('Equipment: what is still required', async () => { await t.clickText('^Equipment$'); await sleep(1800); const tx = flat(await t.ev(`(document.querySelector('.panel') || document.body).innerText`)); info(ctx, `${key}: Equipment panel head`, tx.slice(0, 500)); await t.shot(join(ctx.out, `${key}-4-equipment.jpg`)); await t.clickText('^Done$', { optional: true }); });
    await step('setup checklist', async () => { const tx = flat(await t.ev(`(document.querySelector('.checklist,[class*=steps],[class*=check]') || {}).innerText || ''`)); info(ctx, `${key}: checklist text`, tx.slice(0, 500) || '(no visible checklist element)'); });
    await step('cost / shopping guidance', async () => { await F.costOpen(t); const tx = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); dump(ctx, `${key}-cost.txt`, tx); info(ctx, `${key}: cost panel text`, tx.slice(0, 700)); await t.shot(join(ctx.out, `${key}-5-cost.jpg`)); await F.costClose(t); });
    await step('Print / shopping list', async () => { await t.clickText('^Print$'); await sleep(1500); const tx = flat(await t.ev(`(document.querySelector('.panel,.dlg') || document.body).innerText`)); info(ctx, `${key}: Print panel text`, tx.slice(0, 500)); await t.shot(join(ctx.out, `${key}-6-print.jpg`)); await t.click('button', '^Done$|^Close$', { optional: true }); });
  } else {
    info(ctx, `${key}: layout probe (layout check only)`, JSON.stringify(await layoutProbe(t)));
    await t.clickText('^Equipment$', { optional: true }); await sleep(1500); await t.shot(join(ctx.out, `${key}-4-equipment.jpg`));
    info(ctx, `${key}: layout probe on the Equipment panel`, JSON.stringify(await layoutProbe(t)));
  }
  info(ctx, `${key}: console`, JSON.stringify(F.quietConsole(t)));
  info(ctx, `${key}: total real clicks`, String(t.nClicks ?? 0));
  await t.close();
}

export async function run02H(ctx) {
  for (const [key, vp] of [['A-desktop', undefined], ['A-390x844', { w: 390, h: 844, mobile: true }], ['A-768x1024', { w: 768, h: 1024 }]]) {
    const b = await F.newBrowser('02h-' + key, ctx.out);
    try { await flowA(ctx, b, key, vp); } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
  }
  // Flow B: manual Sandbox, known tank
  const b = await F.newBrowser('02h-B', ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, 'B'); const s = Date.now();
    await G.fixture20(t, { rock: false, lock: false });
    info(ctx, 'B: manual Sandbox build (20-long, filter, heater, 8 neon, 1 plant)', `${Date.now() - s} ms incl. harness waits; ${t.nClicks} real clicks`);
    await t.shot(join(ctx.out, 'B-1-built.jpg'));
    await t.click('button', '^Habitat'); await sleep(1500); const a = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`));
    dump(ctx, 'B-habitat.txt', a); info(ctx, 'B: Habitat check text (verbatim)', a.slice(0, 600)); info(ctx, 'B: console', JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: 'B: harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
  info(ctx, 'subjective impressions (kept separate from defects)', 'none recorded by an automated pass; this run makes no usability judgments, only counts, times, texts, screenshots and the layout probe');
}
