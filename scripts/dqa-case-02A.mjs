// DQA-02A (gh#10 comment 7505408728; QA-002 browser follow-up): isolated 20-long, a valid light chosen and Must-use'd, tank Kept (mixed lock), then 10 generated
// alternatives through Discover > Whole tank. Compare the light (and filter/heater) before/after candidate Apply, Undo, Redo, reload; repeat with controls.
// UI only. The crafted-delta final-gate check is a separate INJECTED harness (research/qa/DQA-02/02A/injected). The UI has no seed control: BLOCKED for "fixed seed".
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;

const VARIANTS = {
  mixed:  { desc: 'Must-use light + Keep tank dimensions (QA-002 mixed lock)', light: true, tank: true },
  model:  { desc: 'Must-use light only (model lock, no scene lock)', light: true, tank: false },
  scene:  { desc: 'Keep tank only (scene lock, light not kept)', light: false, tank: true },
  ctrl:   { desc: 'control: no locks', light: false, tank: false },
  gear:   { desc: 'Must-use filter + heater + Keep tank', light: false, tank: true, gear: true },
};

async function oneVariant(ctx, b, key, v) {
  const dl = b.downloadDir, dir = key;
  const t = await F.openApp(b, ctx.url, key);
  if (key === ctx.firstKey) await header(ctx, b, t);
  await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
  await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8'); await F.addPlant(t, 'Cryptocoryne');
  const light = await G.useLight(t, ctx.arg('light', ''), { must: v.light });
  if (v.gear) await G.mustUseGear(t);
  if (v.tank) await F.lockTank(t);
  await t.shot(join(ctx.out, `${dir}-0-fixture.jpg`));
  const p0 = await F.downloadScene(t, dl, join(ctx.out, dir, 'design-0-before.json')); const s0 = F.sceneJson(p0), g0 = G.gearOf(s0), d0 = F.digest(s0);
  if (v.light) check(ctx, `${key}: fixture has the light Must-use (gear.light.locked)`, (g0.lightKept ?? []).includes(g0.light), JSON.stringify(g0.lightKept));
  if (v.gear) check(ctx, `${key}: fixture has filter and heater Must-use (gear.filter/heater.locked)`, !!g0.filter?.locked?.length && !!g0.heater?.locked?.length, JSON.stringify([g0.filter?.locked, g0.heater?.locked]));
  info(ctx, `${key}: fixture (${v.desc})`, `light "${light}" -> product ${g0.light}; gear ${JSON.stringify({ f: g0.filter, h: g0.heater })}; object locks ${JSON.stringify((g0.locks?.objects ?? []).map(o => o.target))}`);
  dump(ctx, `${dir}/gear-0.json`, g0);

  // ---- Discover > Whole tank: 10 alternatives
  await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500);
  const cands = []; let run = 0, failText = '';
  while (cands.length < 10 && run < 6) {
    await t.clickText(run === 0 ? '^Show me three setups' : '^Show another'); await G.waitIdle(t); run++;
    const gal = await G.readGallery(t);
    if (!gal.length) { failText = (await G.discoverText(t)).replace(/\s+/g, ' ').slice(0, 400); info(ctx, `${key}: run ${run} produced no setups`, failText); break; }
    for (const g of gal) if (cands.length < 10) cands.push({ run, ...g });
  }
  dump(ctx, `${dir}/candidates.json`, cands);
  await t.shot(join(ctx.out, `${dir}-1-discover.jpg`));
  const gearRows = cands.filter(c => G.touchesGear(c.rows));
  info(ctx, `${key}: ${cands.length} alternatives read (${run} runs of 3)`, `candidates with a preview row naming light/filter/heater/equipment: ${gearRows.length}; distinct such rows: ${JSON.stringify([...new Set(gearRows.flatMap(c => c.rows.filter(r => /light|lamp|LED|filter|heater|equipment/i.test(r))))].slice(0, 6))}; all distinct rows: ${JSON.stringify([...new Set(cands.flatMap(c => c.rows))].slice(0, 12))}`);
  if (cands.length < 10) info(ctx, `${key}: fewer than 10 alternatives available`, `${cands.length}; ${failText}`);
  // previews wrote nothing
  const pPrev = await F.downloadScene(t, dl, join(ctx.out, dir, 'design-1-after-previews.json')); const dPrev = F.digest(F.sceneJson(pPrev));
  check(ctx, `${key}: the previews wrote nothing to the design`, dPrev.designSha === d0.designSha, `sha ${d0.designSha} -> ${dPrev.designSha}`);

  // ---- Apply one candidate (the last one shown), then Undo, Redo, reload
  const last = await t.ev(`document.querySelectorAll('.discover .gallery .card.gal').length`);
  if (last) {
    await t.click('.discover .gallery .card.gal:nth-child(' + last + ')'); await sleep(500);
    await t.click('.discover .dacts button', '^Apply$'); await sleep(1500);
    const toast = (await t.text()).match(/Applied[^\n]*/)?.[0] ?? '';
    const p1 = await F.downloadScene(t, dl, join(ctx.out, dir, 'design-2-after-apply.json')); const s1 = F.sceneJson(p1), g1 = G.gearOf(s1), d1 = F.digest(s1);
    info(ctx, `${key}: Apply (candidate ${cands.length}) toast`, toast);
    check(ctx, `${key}: Apply changed the design (so the comparison below is meaningful)`, d1.designSha !== d0.designSha, `sha ${d0.designSha} -> ${d1.designSha}`);
    const tankKept = (G.T0(s1).locks?.objects ?? []).some(o => o.target === 'tank');
    check(ctx, `${key}: tank catalogue identity (product) unchanged by the whole-tank Apply`, JSON.stringify(G.T0(s0).product) === JSON.stringify(G.T0(s1).product), `${JSON.stringify(G.T0(s0).product)?.slice(0, 50)} -> ${JSON.stringify(G.T0(s1).product)?.slice(0, 50)}; customTank ${JSON.stringify(G.T0(s1).customTank)}; tank Kept ${tankKept}`);
    await t.clickText('^Tank$'); await sleep(1500); await t.shot(join(ctx.out, `${dir}-2-tank-section-after-apply.jpg`));
    info(ctx, `${key}: Tank section after Apply (model card text)`, (await t.text('.panel')).split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ').slice(0, 260));
    await t.clickText('^Done$'); await sleep(800);
    const keepLightProd = g0.light === g1.light;
    if (v.light) check(ctx, `${key}: Must-use light product unchanged through Apply`, keepLightProd, `${g0.light} -> ${g1.light}`);
    else info(ctx, `${key}: light product through Apply (not kept)`, `${g0.light} -> ${g1.light}${keepLightProd ? ' (same)' : ' (CHANGED)'}`);
    if (v.gear) check(ctx, `${key}: Must-use filter/heater unchanged through Apply`, JSON.stringify([g0.filter, g0.heater, g0.techFilters, g0.techHeaters]) === JSON.stringify([g1.filter, g1.heater, g1.techFilters, g1.techHeaters]), JSON.stringify([g1.filter?.use, g1.heater?.use]));
    if (v.tank) check(ctx, `${key}: Kept tank unchanged through Apply`, JSON.stringify(T0tank(s0)) === JSON.stringify(T0tank(s1)), JSON.stringify(T0tank(s1)).slice(0, 80));
    await t.click('button', '^Undo$'); await sleep(900);
    const p2 = await F.downloadScene(t, dl, join(ctx.out, dir, 'design-3-after-undo.json')); const d2 = F.digest(F.sceneJson(p2));
    check(ctx, `${key}: Undo restores the pre-Apply design (one step)`, d2.designSha === d0.designSha, `sha ${d2.designSha} vs ${d0.designSha}`);
    await t.click('button', '^Redo$'); await sleep(900);
    const p3 = await F.downloadScene(t, dl, join(ctx.out, dir, 'design-4-after-redo.json')); const s3 = F.sceneJson(p3), d3 = F.digest(s3);
    check(ctx, `${key}: Redo restores exactly the applied design`, d3.designSha === d1.designSha, `sha ${d3.designSha} vs ${d1.designSha}`);
    await t.goto(ctx.url); await sleep(2500);
    const p4 = await F.downloadScene(t, dl, join(ctx.out, dir, 'design-5-after-reload.json')); const s4 = F.sceneJson(p4), g4 = G.gearOf(s4), d4 = F.digest(s4);
    const dif = F.diffPaths(s3, s4, 20).filter(x => !x.startsWith('/tanks/0/layout/comp:'));   // layout.comp 'any' (a default) is dropped on reload: recorded below, not a loss
    const dropped = F.diffPaths(s3, s4, 20).filter(x => x.startsWith('/tanks/0/layout/comp:'));
    check(ctx, `${key}: reload keeps the applied design (ignoring one default-valued key, see next line)`, dif.length === 0, dif.length ? dif.join(' ; ') : `sha ${d4.designSha} vs ${d1.designSha}`);
    if (dropped.length) info(ctx, `${key}: reload normalizes one default-valued key`, dropped.join(' ; '));
    if (v.light) check(ctx, `${key}: Must-use light product unchanged after reload`, g4.light === g0.light, `${g0.light} -> ${g4.light}`);
  } else info(ctx, `${key}: nothing to Apply`, failText || 'no gallery');
  await t.close();
}
const T0tank = s => G.T0(s).tank ?? null;
const T0gear = s => G.T0(s).brief?.project?.gear ?? {};

export async function run02A(ctx) {
  const want = (ctx.arg('variants', 'mixed,ctrl') || '').split(',').filter(Boolean); ctx.firstKey = want[0];
  blocked(ctx, 'fixed recorded seed for the generated alternatives', 'the shell Discover has no seed control (Show me three setups / Show another draw from the engine\'s own state); each candidate is recorded verbatim in candidates.json instead');
  for (const key of want) {
    const b = await F.newBrowser('02a-' + key, ctx.out);
    try { await oneVariant(ctx, b, key, VARIANTS[key]); } catch (e) { info(ctx, `${key}: ERROR`, String(e.message).slice(0, 300)); ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
  }
}
