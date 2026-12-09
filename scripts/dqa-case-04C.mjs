// DQA-04C ownership/cost (QA checkpoint 2026-12-09-rolling-dqa): one capable owned filter ("I own it"), one Must-use heater ("Use ... for sure"), one needed purchase (a light).
// Records before / proposal / accepted cost and shopping lines, a price override on the purchase, UI Undo and reload. Required gear must survive; the owned price must not be
// counted as a new purchase. Existing policy and guesses are told apart in the notes. Real clicks only; proposal = Discover > Whole tank > three setups (first card), then Apply.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
// QA15: the header takes about 2 s to settle after a click (QA14 measured a stale $72 at 0.9 s); every wait before a header read is at least 2.5 s.
const SETTLE = 2600;
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const loaded = t => t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000);
const topCost = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^\\$\\d/.test((x.innerText || '').trim())); return b ? b.innerText.replace(/\\n/g, ' ') : ''; })()`);
const dollars = s => +(String(s).match(/\d+/)?.[0] ?? NaN);
const costPanel = async (t, ctx, tag) => {
  await F.costOpen(t); await sleep(500);
  const o = await t.ev(`(() => { const d = [...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0); const root = d[d.length - 1] || document.body; return { text: root.innerText, keys: [...document.querySelectorAll('[data-price-input]')].map(i => ({ key: i.getAttribute('data-price-input'), value: i.value })) }; })()`);
  dump(ctx, `cost-${tag}.json`, o); await t.shot(join(ctx.out, `cost-${tag}.jpg`));
  await F.costClose(t); return { text: flat(o.text), keys: o.keys };
};
const gear = s => { const T = G.T0(s); return { filters: T.tech?.filters, heaters: T.tech?.heaters, light: T.light?.product ?? null, gearBrief: T.brief?.project?.gear ?? null, prices: T.prices ?? s.prices ?? null }; };
const shoppingLines = text => (text.split('COSTS MOST TO SET UP')[1] ?? '').split('SWAPS THAT LOWER IT')[0].trim();

export async function run04C(ctx) {
  const b = await F.newBrowser('04c', ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, 'C'); await header(ctx, b, t);
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
    await t.clickText('^Equipment$'); await loaded(t); await sleep(1500);
    const hNone = await topCost(t);
    await t.clickWithin('Tetra Whisper IQ 20', '^Use$'); await sleep(SETTLE);
    const hNoOwn = await topCost(t);
    const own = await t.clickWithin('Tetra Whisper IQ 20', '^I own it$', { optional: true }); await sleep(SETTLE);
    const hOwn = await topCost(t); const ownedPill = await t.ev(`/Owned . .0/.test(document.body.innerText)`); await t.shot(join(ctx.out, 'equipment-owned-filter.jpg'));
    const notMine = await t.clickWithin('Tetra Whisper IQ 20', '^Not mine$', { optional: true }); await sleep(SETTLE); const hBack = await topCost(t); await t.clickWithin('Tetra Whisper IQ 20', '^I own it$', { optional: true }); await sleep(SETTLE);
    info(ctx, 'ownership cost trace: no filter / filter in use / owned / Not mine / owned again', `${hNone} | ${hNoOwn} | ${hOwn} | ${hBack} (Not mine pressed: ${notMine}); row shows an Owned pill with $0: ${ownedPill}`);
    info(ctx, 'header cost before / after pressing "I own it" on the filter (nothing else changed)', `${hNoOwn} -> ${hOwn}; I own it pressed: ${own}`);
    check(ctx, 'owning the filter lowers the set-up cost (the owned price is not counted as a new purchase)', dollars(hOwn) < dollars(hNoOwn), `${hNoOwn} -> ${hOwn}`);
    await t.clickLabel('^Temperature Control'); await sleep(700); await t.clickLabel('^Heater$'); await sleep(SETTLE);
    await t.clickWithin('AQUANEAT Adjustable Heater', '^Use$'); await sleep(700);
    await t.click('button', '^Use AQUANEAT Adjustable Heater.* for sure$'); await sleep(800);
    await t.clickText('^Done$'); await sleep(800);
    await G.openLightKind(t); const L = await G.lightNames(t); const lightName = L.find(n => !/reef|marine/i.test(n)) ?? L[0];
    await t.clickWithin(lightName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), '^Use$'); await sleep(SETTLE); await t.clickText('^Done$'); await sleep(800);
    info(ctx, 'setup: light chosen (the needed purchase)', lightName);
    await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8');
    const d0p = await F.downloadScene(t, dl, join(ctx.out, 'design-0-before.json')); const s0 = F.sceneJson(d0p); dump(ctx, 'gear-0.json', gear(s0));
    const h0 = await topCost(t); const c0 = await costPanel(t, ctx, '0-before');
    info(ctx, 'BEFORE: header cost', h0); info(ctx, 'BEFORE: shopping lines ("costs most to set up", verbatim)', flat(shoppingLines(c0.text)).slice(0, 600));
    info(ctx, 'BEFORE: gear owned/locked as stored', JSON.stringify(gear(s0).gearBrief));
    const filterLine = (c0.text.match(/Filtration[^$]*\$\d+/) || [''])[0];
    info(ctx, 'BEFORE: the filter line in the cost panel', filterLine);
    check(ctx, 'the owned filter is not listed as a purchase in "costs most to set up"', !/Filtration:[^$]*\$[1-9]/.test(c0.text.split('COSTS MOST TO SET UP')[1] ?? ''), filterLine || 'no filtration line');
    // proposal: Discover > Whole tank > three setups; the first card's preview, then Apply
    await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500);
    await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(600);
    let got = null;
    try { await t.click('.discover .gallery .card.gal:nth-child(1)'); await sleep(SETTLE); got = { rows: await G.previewRows(t), text: flat(await G.discoverText(t)).slice(0, 500) }; } catch (e) { info(ctx, 'Discover idea', 'harness: ' + e.message.slice(0, 160)); }
    await t.shot(join(ctx.out, 'proposal.jpg'));
    const hP = await topCost(t);
    info(ctx, 'PROPOSAL: rows (verbatim)', JSON.stringify(got?.rows ?? [])); info(ctx, 'PROPOSAL: Discover text', got?.text ?? '(none)'); info(ctx, 'PROPOSAL: header cost while the preview is shown', hP);
    const applied = got && await t.click('.discover .dacts button', '^Apply$', { optional: true }); await sleep(1500);
    info(ctx, 'proposal applied', String(!!applied));
    if (applied) {
      await t.shot(join(ctx.out, 'accepted.jpg'));
      const d1p = await F.downloadScene(t, dl, join(ctx.out, 'design-1-accepted.json')); const s1 = F.sceneJson(d1p); dump(ctx, 'gear-1.json', gear(s1));
      const g0 = gear(s0), g1 = gear(s1);
      check(ctx, 'ACCEPTED: the owned filter is still the design filter', JSON.stringify(g0.filters) === JSON.stringify(g1.filters), `${JSON.stringify(g0.filters)?.slice(0, 80)} -> ${JSON.stringify(g1.filters)?.slice(0, 80)}`);
      check(ctx, 'ACCEPTED: the Must-use heater is unchanged (required gear survives)', JSON.stringify(g0.heaters) === JSON.stringify(g1.heaters), `${JSON.stringify(g0.heaters)?.slice(0, 80)} -> ${JSON.stringify(g1.heaters)?.slice(0, 80)}`);
      check(ctx, 'ACCEPTED: the owned flag and the Must-use lock are still stored', JSON.stringify(g0.gearBrief?.filter?.owned) === JSON.stringify(g1.gearBrief?.filter?.owned) && JSON.stringify(g0.gearBrief?.heater?.locked) === JSON.stringify(g1.gearBrief?.heater?.locked), `owned ${JSON.stringify(g1.gearBrief?.filter?.owned)}; locked heater ${JSON.stringify(g1.gearBrief?.heater?.locked)}`);
      info(ctx, 'ACCEPTED: light product (the purchase, not Must-use)', `${g0.light} -> ${g1.light}`);
      const h1 = await topCost(t); const c1 = await costPanel(t, ctx, '1-accepted');
      info(ctx, 'ACCEPTED: header cost', h1); info(ctx, 'ACCEPTED: shopping lines (verbatim)', flat(shoppingLines(c1.text)).slice(0, 600));
      info(ctx, 'COST: before / proposal preview / accepted headers', `${h0} | ${hP} | ${h1}`);
    } else blocked(ctx, 'accepted-state checks', 'no proposal Apply was available');
    // price override on the needed purchase (the light), then UI Undo / Redo, then reload
    const cur = await costPanel(t, ctx, '2-pre-override');
    const keyPurchase = cur.keys.map(k => k.key).find(k => /light|lamp/i.test(k)) ?? cur.keys.map(k => k.key).find(k => !/filter/i.test(k));
    info(ctx, 'price override target', `purchase key: ${keyPurchase}; all keys: ${JSON.stringify(cur.keys.map(k => k.key))}`);
    if (keyPurchase) {
      const hBefore = await topCost(t);
      await F.costOpen(t); await F.setPrice(t, keyPurchase, '41'); await F.costClose(t); await sleep(800);
      const hO = await topCost(t); await costPanel(t, ctx, '3-after-override'); info(ctx, 'OVERRIDE $41 on the purchase: header before -> after', `${hBefore} -> ${hO}`);
      await t.click('button', '^Undo$'); await sleep(SETTLE); const hU = await topCost(t); info(ctx, 'UI Undo of the override: header cost', hU);
      await t.click('button', '^Redo$', { optional: true }); await sleep(SETTLE); const hR = await topCost(t); info(ctx, 'UI Redo: header cost', hR);
      check(ctx, 'Undo returns to the pre-override cost and Redo to the overridden cost', hU === hBefore && hR === hO, `${hBefore} / ${hU} / ${hO} / ${hR}`);
    }
    const dPre = await F.downloadScene(t, dl, join(ctx.out, 'design-2-pre-reload.json')); const sPre = F.sceneJson(dPre);
    await t.goto(ctx.url); await sleep(1500);
    const dPost = await F.downloadScene(t, dl, join(ctx.out, 'design-3-post-reload.json')); const sPost = F.sceneJson(dPost);
    const hL = await topCost(t); await costPanel(t, ctx, '4-after-reload');
    info(ctx, 'RELOAD: header cost', hL);
    check(ctx, 'RELOAD: gear, locks, owned flags and prices equal the pre-reload design', JSON.stringify(gear(sPre)) === JSON.stringify(gear(sPost)), 'see design-2/3 json');
    info(ctx, 'console', JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: 'harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 400) }); } finally { b.close(); }
}
