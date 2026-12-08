// DQA-02D (gh#10 comment 7505408728), PARTIAL: the shell has no brief-entry screen, so the briefs that name an animal are started through the Start sheet's
// "From an animal I want" door (UI), then Discover > Whole tank gives 3 alternatives, unlocked. Executed: nano betta (freshwater), ocellaris clownfish (marine nano).
// NOT executed (BLOCKED, see below): medium planted community, large community, artificial/colorful gravel preference.
// Mechanical checks only (catalogue membership of the planned tank, animal/water mix); the engine's words are recorded verbatim and Compatible is never inferred from absence of red.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const nl = String.fromCharCode(10);
const flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
const TANKS = JSON.parse(readFileSync('src/data/tanks.json', 'utf8')); const TANK_IDS = new Set((Array.isArray(TANKS) ? TANKS : (TANKS.tanks ?? Object.values(TANKS))).map(x => x.id));
const SPECIES = JSON.parse(readFileSync('src/data/species.json', 'utf8')); const SP = Object.fromEntries((Array.isArray(SPECIES) ? SPECIES : Object.values(SPECIES.species ?? SPECIES)).map(x => [x.id, x]));

async function brief(ctx, key, animal, nameRe) {
  const b = await F.newBrowser('02d-' + key, ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, key); if (key === 'betta') await header(ctx, b, t);
    await sleep(1500); await t.click('button.door', 'animal'); await sleep(1500);
    await t.type('input[aria-label="Search animals"]', animal); await sleep(1500);
    const added = await t.clickWithin(nameRe, '^Add', { optional: true }); await sleep(1000);
    if (!added) { blocked(ctx, `${key}: pick ${animal} in the animal door`, 'no Add button for ' + animal + ': ' + flat(await F.dialogText(t)).slice(0, 200)); return; }
    info(ctx, `${key}: door plan`, flat(await F.dialogText(t)).slice(-300));
    await t.click('button', '^Plan a tank for these'); await sleep(3500); await t.shot(join(ctx.out, `${key}-1-planned.jpg`));
    const p0 = await F.downloadScene(t, dl, join(ctx.out, key, 'design-0-planned.json')); const s0 = F.sceneJson(p0), T = G.T0(s0);
    info(ctx, `${key}: planned tank`, `product ${JSON.stringify(T.product)?.slice(0, 80)}; customTank ${JSON.stringify(T.customTank)}; dims mm ${JSON.stringify(T.tank)}; fish ${JSON.stringify([...new Set((T.fish ?? []).map(f => f.species))])}; light ${T.light?.product ?? T.light?.type}; filters ${JSON.stringify(T.tech?.filters)}; heaters ${JSON.stringify(T.tech?.heaters)}`);
    check(ctx, `${key}: the planned tank is a catalogue tank (model id exists in src/data/tanks.json)`, !!T.product?.model && TANK_IDS.has(T.product.model), `model ${T.product?.model}`);
    const salts = [...new Set((T.fish ?? []).map(f => SP[f.species]?.salt ? 'salt' : 'fresh'))]; info(ctx, `${key}: water types among the planned animals (species.json salt flag)`, JSON.stringify(salts) + ' tank water.salt=' + T.water?.salt);
    check(ctx, `${key}: animals and water type agree (no habitat crossover)`, salts.length === 1 && (salts[0] === 'salt') === !!T.water?.salt, JSON.stringify(salts) + ' vs salt=' + T.water?.salt);
    await t.click('button', '^Habitat'); await sleep(1500);
    const hab = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); dump(ctx, `${key}-habitat.txt`, hab); info(ctx, `${key}: Habitat check text (verbatim)`, hab.slice(0, 700)); await t.key('Escape'); await sleep(500);
    await F.costOpen(t); const cost = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); dump(ctx, `${key}-cost.txt`, cost); info(ctx, `${key}: cost panel text (Have / Must-use / buy lines, verbatim)`, cost.slice(0, 700)); await F.costClose(t);
    // 3 alternatives
    await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500);
    await t.clickText('^Show me three setups'); await G.waitIdle(t); const gal = await G.readGallery(t); dump(ctx, `${key}-alternatives.json`, gal); await t.shot(join(ctx.out, `${key}-2-alternatives.jpg`));
    info(ctx, `${key}: ${gal.length} alternatives (preview rows, verbatim)`, JSON.stringify(gal.map(g => g.rows)).slice(0, 900));
    const tankRows = gal.flatMap(g => g.rows.filter(r => /tank/i.test(r))); info(ctx, `${key}: rows that name the tank`, JSON.stringify(tankRows));
    info(ctx, `${key}: console`, JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
}
export async function run02D(ctx) {
  await brief(ctx, 'betta', 'betta', 'Betta');
  await brief(ctx, 'clownfish', 'clownfish', 'Ocellaris clownfish');
  for (const x of ['medium planted community', 'large community', 'artificial / colorful gravel preference'])
    blocked(ctx, `brief: ${x}`, 'not executed in this lane: the shell has no brief-entry screen (only the animal door, blank tank + sections, Discover); a manual build would not be the brief the QA test describes. Remaining for a later pass.');
}
