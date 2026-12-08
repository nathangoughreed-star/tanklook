// DQA-02G (gh#10 comment 7505408728): Carpet patch (Monte Carlo) on Aqua soil "Amazonia" versus Pea gravel, every non-substrate input identical (same 20-long, same filter/heater,
// light/CO2/fertilizer left at the same defaults, recorded from the exports); and low-tech Amazon sword + Cryptocoryne on the same two substrates. The substrate is picked from
// Hardscape > Substrate (type tab, then swatch). Recorded verbatim: the Plants tile for the carpet, the Habitat check, the export's substrate identity. The R318 policy labels are NOT judged here.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const nl = String.fromCharCode(10);
const flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
const habitat = async t => { await t.click('button', '^Habitat'); await sleep(1500); const a = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); await t.key('Escape'); await sleep(500); return a; };

async function combo(ctx, key, substrateTab, swatchRe, plants) {
  const b = await F.newBrowser('02g-' + key, ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, key); if (key === ctx.firstKey) await header(ctx, b, t);
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
    await t.clickText('^Hardscape$'); await sleep(1500);
    await t.click('[role=tab]', '^' + substrateTab + '$'); await sleep(900);
    const sw = await t.ev(`[...document.querySelectorAll('.wssw')].map(e => e.title)`); info(ctx, `${key}: swatches under ${substrateTab}`, JSON.stringify(sw));
    if (swatchRe) { if (!(await t.click('.wssw', swatchRe, { optional: true }))) { blocked(ctx, `${key}: pick ${swatchRe}`, 'swatch not found among ' + JSON.stringify(sw)); return; } await sleep(900); }
    const facts = flat(await t.ev(`(document.querySelector('.wsfacts') || {}).innerText || ''`)); info(ctx, `${key}: substrate product facts (verbatim)`, facts.slice(0, 400));
    await t.shot(join(ctx.out, `${key}-1-substrate.jpg`)); await t.clickText('^Done$'); await sleep(800);
    // the Plants tile before adding (the engine's words about this plant on this floor)
    await t.clickText('^Plants$'); await sleep(1800);
    for (const p of plants) {
      const tile = flat(await t.ev(`[...document.querySelectorAll('.ptile,.tile,.card')].filter(e => e.innerText.indexOf(${JSON.stringify(p)}) >= 0).map(e => e.innerText).sort((a, b) => a.length - b.length)[0] || ''`));
      info(ctx, `${key}: Plants tile for ${p} before adding (verbatim)`, tile.slice(0, 500));
      // the plant's own details (its needs, incl. substrate wording) through the tile's info button, read before adding
      if (await t.clickWithin(p, 'details|^i$', { optional: true })) { await sleep(1200); const d = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.drawer,aside,.panel')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); const i = d.toLowerCase().indexOf(p.toLowerCase()); dump(ctx, `${key}-${p.replace(/\W+/g, '-')}-details.txt`, d); info(ctx, `${key}: ${p} details text (substrate lines, verbatim)`, (d.match(/[^/]*(substrate|gravel|soil|sand|root)[^/]*/gi) ?? ['(no substrate wording found)']).slice(0, 6).join(' | ').slice(0, 600)); await t.key('Escape'); await sleep(500); await t.clickText('^Plants$', { optional: true }); await sleep(800); }
      if (!await t.clickWithin(p, '^Add$', { optional: true })) { blocked(ctx, `${key}: add ${p}`, 'no Add button'); }
      await sleep(1200);
    }
    await t.shot(join(ctx.out, `${key}-2-plants.jpg`)); await t.clickText('^Done$', { optional: true }); await sleep(800);
    const hab = await habitat(t); dump(ctx, `${key}-habitat.txt`, hab); info(ctx, `${key}: Habitat check (verbatim, first 800)`, hab.slice(0, 800));
    const p0 = await F.downloadScene(t, dl, join(ctx.out, key, 'design-0.json')); const s0 = F.sceneJson(p0), T = G.T0(s0);
    const subst = T.substrate; info(ctx, `${key}: export substrate identity`, JSON.stringify({ type: subst?.type, show: subst?.show, product: subst?.product ?? subst?.brand, preset: subst?.preset, keys: Object.keys(subst ?? {}).slice(0, 12) }));
    info(ctx, `${key}: export non-substrate inputs`, JSON.stringify({ light: { type: T.light?.type, count: T.light?.count, product: T.light?.product, bright: T.light?.bright, kelvin: T.light?.kelvin }, rows: T.tech?.rows, plants: (T.items ?? []).filter(i => i.kind === 'plant').map(i => i.variant) }));
    dump(ctx, `${key}/inputs.json`, { substrate: subst, light: T.light, rows: T.tech?.rows, filters: T.tech?.filters, heaters: T.tech?.heaters });
    await t.close(); return { subst, T, hab };
  } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
}

export async function run02G(ctx) {
  ctx.firstKey = 'carpet-amazonia';
  const a = await combo(ctx, 'carpet-amazonia', 'Aqua soil', 'Amazonia', ['Carpet patch']);
  const p = await combo(ctx, 'carpet-pea', 'Pea gravel', null, ['Carpet patch']);
  const c = await combo(ctx, 'lowtech-amazonia', 'Aqua soil', 'Amazonia', ['Amazon sword', 'Cryptocoryne']);
  const d = await combo(ctx, 'lowtech-pea', 'Pea gravel', null, ['Amazon sword', 'Cryptocoryne']);
  if (a && p) {
    check(ctx, 'carpet: substrate identity in the export follows the pick (Amazonia vs pea gravel differ)', JSON.stringify(a.subst) !== JSON.stringify(p.subst), `${JSON.stringify(a.subst?.type)} vs ${JSON.stringify(p.subst?.type)}`);
    check(ctx, 'carpet: every non-substrate input is identical between the two builds', JSON.stringify([a.T.light, a.T.tech]) === JSON.stringify([p.T.light, p.T.tech]), F.diffPaths({ light: a.T.light, tech: a.T.tech }, { light: p.T.light, tech: p.T.tech }, 6).join(' ; ') || 'identical');
    info(ctx, 'carpet: Habitat text differs between Amazonia and pea gravel?', String(a.hab !== p.hab));
  }
  if (c && d) check(ctx, 'low-tech: every non-substrate input is identical between the two builds', JSON.stringify([c.T.light, c.T.tech]) === JSON.stringify([d.T.light, d.T.tech]), 'compared light and tech');
  blocked(ctx, 'R318 policy labels / "no surprise artificial replacement on accept"', 'the advice texts are recorded verbatim above; the shell shows no accept action that swaps the substrate from the plant advice, so there is nothing to accept; label correctness vs R318 is not judged here');
}
