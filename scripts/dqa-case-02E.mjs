// DQA-02E (gh#10 comment 7505408728): Animals > search oscar in the 20-long; the held-back result must explain its reason, its fit action must work;
// then a catalogue tank that passes the current engine. Records adult size / dimension / caution text and the engine's own words. No stocking thresholds are judged.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const nl = String.fromCharCode(10);
const flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');

export async function run02E(ctx) {
  const b = await F.newBrowser('02e', ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, 'E'); await header(ctx, b, t);
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
    await t.clickText('^Animals$'); await sleep(2500);
    await t.type('input[aria-label="Search animals"]', 'oscar'); await sleep(1800); await t.shot(join(ctx.out, '01-oscar-search-20long.jpg'));
    const panel = await t.ev(`(document.querySelector('.panel') || document.body).innerText`);
    info(ctx, '20-long: oscar search panel text', flat(panel).slice(0, 700));
    const held = await t.ev(`[...document.querySelectorAll('.ptile.held')].map(e => ({ id: e.dataset.heldId, text: e.innerText.split(String.fromCharCode(10)).join(' / '), title: e.title, buttons: [...e.querySelectorAll('button')].map(b => (b.innerText || b.getAttribute('aria-label') || '') + ' [' + (b.title || '') + ']') }))`);
    dump(ctx, 'held-tiles.json', held);
    const oscar = held.filter(h => /oscar/i.test(h.text));
    check(ctx, 'oscar is listed under "Not for this tank" in the 20-long (held back, not hidden)', oscar.length > 0, oscar.length ? flat(oscar[0].text).slice(0, 300) : 'no held oscar tile; panel: ' + flat(panel).slice(0, 200));
    if (oscar.length) {
      check(ctx, 'held-back oscar tile explains its reason (reason text in the tile)', oscar[0].title.length > 10, oscar[0].title.slice(0, 300));
      const fitBtn = oscar[0].buttons.find(x => /Open the tank list|gal and up|gal/i.test(x));
      info(ctx, 'oscar held tile: fit action', fitBtn ?? 'none (buttons: ' + JSON.stringify(oscar[0].buttons) + ')');
      if (fitBtn) {
        await t.click('.ptile.held[data-held-id="' + oscar[0].id + '"] button', 'gal'); await sleep(1800); await t.shot(join(ctx.out, '02-fit-action.jpg'));
        const txt = flat(await t.text()); info(ctx, 'after the fit action (page text)', txt.slice(0, 900));
        dump(ctx, 'tank-list-after-fit-action.json', { text: txt.slice(0, 3000), buttons: (await t.buttons()).slice(0, 80) });
      }
    }
    // does the list open at "169 gal and up"? open Commercial tanks and record what is shown first
    if (await t.click('button,summary,[role=button]', '^Commercial tanks', { optional: true })) {
      await sleep(1800); await t.shot(join(ctx.out, '03-commercial-tanks.jpg'));
      const txt2 = flat(await t.ev(`(document.querySelector('.panel') || document.body).innerText`)); info(ctx, 'Commercial tanks opened (panel text)', txt2.slice(txt2.indexOf('Commercial tanks'), txt2.indexOf('Commercial tanks') + 900));
      info(ctx, 'tank list buttons (first 40)', JSON.stringify((await t.buttons()).slice(20, 60)));
    }
    // the empty Common list is the observed dead end; go on through "See all" to a tank that holds an oscar (a 180 gal catalogue tank) and re-ask
    if (await t.clickText('^See all', { optional: true })) {
      await sleep(1500); await t.type('input', '180 gal', 'Search tanks'); await sleep(1500); await t.shot(join(ctx.out, '04-see-all-180.jpg'));
      const okT = await t.clickLabel('^180 gal', { optional: true }); await sleep(1200); await t.clickText('^Done$', { optional: true }); await sleep(1000);
      info(ctx, 'catalogue tank chosen for the oscar', okT ? '180 gal' : 'not found in the list');
      await t.clickText('^Animals$'); await sleep(2500); await t.type('input[aria-label="Search animals"]', 'oscar'); await sleep(1800); await t.shot(join(ctx.out, '05-oscar-in-180.jpg'));
      const heldNow = await t.ev(`[...document.querySelectorAll('.ptile.held')].some(e => /oscar/i.test(e.innerText))`);
      check(ctx, 'in the 180 gal catalogue tank the oscar is no longer held back', !heldNow, 'held now: ' + heldNow);
      const added = await t.clickWithin('Oscar', '^Add', { optional: true }); await sleep(1500);
      info(ctx, 'oscar added in the 180 gal tank', String(added));
      if (added) {
        await t.clickText('^Done$', { optional: true }); await sleep(800); await t.click('button', '^Habitat'); await sleep(1500); await t.shot(join(ctx.out, '06-habitat-oscar-180.jpg'));
        const a = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`));
        dump(ctx, 'habitat-oscar-180.txt', a); info(ctx, 'Habitat check text, oscar in the 180 gal tank (verbatim)', a.slice(0, 900));
      }
    }
    // details of the oscar (the engine's fit words) through the info button, after turning "Fits this tank" off
    await t.clickText('^Animals$', { optional: true }); await sleep(800);
    info(ctx, 'console errors/warnings', JSON.stringify(F.quietConsole(t)));
  } finally { b.close(); }
}
