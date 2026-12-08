// DQA-02B (gh#10 comment 7505408728): 20-long, 8 neon, a Kept river stone (full lock via its Keep), the tank Kept; plants-only generation ("Ideas for Plants" > Explore)
// for 5 candidates. Expect: out-of-scope values and the rock unchanged, previews persist nothing, Apply = one undo step, Undo restores, Redo re-applies.
// The exact-roster Keep has no shell UI (BLOCKED, as in 01A): the school is in the design but not roster-locked. No seed control: BLOCKED.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;

export async function run02B(ctx) {
  const b = await F.newBrowser('02b', ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, 'B'); await header(ctx, b, t);
    blocked(ctx, 'exact school roster Keep', 'no Keep control for a species roster in the production shell (see 01A); the school is present but not roster-locked');
    blocked(ctx, 'fixed recorded seed', 'Discover has no seed control; candidates recorded verbatim');
    await G.fixture20(t); await t.shot(join(ctx.out, '01-fixture.jpg'));
    const p0 = await F.downloadScene(t, dl, join(ctx.out, 'design-0-before.json')); const s0 = F.sceneJson(p0), d0 = F.digest(s0);
    const rock0 = (G.T0(s0).items ?? []).find(i => i.kind === 'stone'); const lock0 = (G.T0(s0).locks?.objects ?? []).find(o => o.target === rock0?.uid);
    info(ctx, 'fixture', `items ${d0.nItems}, fish ${d0.nFish}, rock ${rock0?.uid} lock ${JSON.stringify(lock0)}, tank locked ${(G.T0(s0).locks?.objects ?? []).some(o => o.target === 'tank')}`);
    // ---- 5 plants-only candidates
    await G.ideasFor(t, 'Plants', '^Explore');
    const scopeText = (await G.discoverText(t)).split(String.fromCharCode(10))[0]; info(ctx, 'Discover scope line', scopeText + ' / ' + ((await G.discoverText(t)).match(/Looking at[^\n]*/) ?? [''])[0]);
    check(ctx, 'Discover is scoped to Plants only', /Looking at\s*Plants only/i.test(await G.discoverText(t)), (await G.discoverText(t)).match(/Looking at[^\n]*/)?.[0] ?? '');
    const cands = [];
    for (let i = 0; i < 5; i++) { const c = await G.showIdea(t, i === 0); cands.push(c); await t.shot(join(ctx.out, `02-candidate-${i + 1}.jpg`)); }
    dump(ctx, 'candidates.json', cands);
    info(ctx, '5 candidates (rows)', JSON.stringify(cands.map(c => c.rows)));
    const nonPlantRows = [...new Set(cands.flatMap(c => c.rows.filter(r => !/plant/i.test(r))))];
    check(ctx, 'no candidate preview row names animals, tank, hardscape or substrate', nonPlantRows.every(r => !/animal|tank|hardscape|substrate|rock|stone|wood/i.test(r)), JSON.stringify(nonPlantRows));
    info(ctx, 'candidate rows that are not plant rows (shown in a plants-only preview)', JSON.stringify(nonPlantRows));
    const pPrev = await F.downloadScene(t, dl, join(ctx.out, 'design-1-with-preview.json')); const dPrev = F.digest(F.sceneJson(pPrev));
    check(ctx, 'candidate previews persisted nothing (design identical to before)', dPrev.designSha === d0.designSha, `sha ${d0.designSha} -> ${dPrev.designSha}`);
    // ---- Apply the 5th
    await t.click('.discover .dacts button', '^Apply$'); await sleep(1500);
    const p1 = await F.downloadScene(t, dl, join(ctx.out, 'design-2-accepted.json')); const s1 = F.sceneJson(p1), d1 = F.digest(s1);
    const plants0 = (G.T0(s0).items ?? []).filter(i => i.kind === 'plant').map(i => i.variant), plants1 = (G.T0(s1).items ?? []).filter(i => i.kind === 'plant').map(i => i.variant);
    info(ctx, 'plants before -> after Apply', `${JSON.stringify(plants0)} -> ${JSON.stringify(plants1)}`);
    check(ctx, 'Apply changed the plants (comparison meaningful)', JSON.stringify(plants0) !== JSON.stringify(plants1), '');
    const A = G.T0(s0), B = G.T0(s1), J = JSON.stringify, nonp = T => J((T.items ?? []).filter(i => i.kind !== 'plant'));
    check(ctx, 'out-of-scope animals unchanged', J(A.fish) === J(B.fish), `${(A.fish ?? []).length} -> ${(B.fish ?? []).length} fish`);
    check(ctx, 'out-of-scope tank dimensions unchanged and tank still Kept', J(A.tank) === J(B.tank) && (B.locks?.objects ?? []).some(o => o.target === 'tank'), J(B.tank));
    check(ctx, 'out-of-scope hardscape unchanged', nonp(A) === nonp(B), '');
    check(ctx, 'out-of-scope substrate unchanged', J(A.substrate) === J(B.substrate), '');
    check(ctx, 'tank catalogue identity (product) unchanged by a plants-only accept', J(A.product) === J(B.product), `${J(A.product)?.slice(0, 60)} -> ${J(B.product)?.slice(0, 60)}; customTank ${J(B.customTank)}`);
    const eq = F.diffPaths({ light: A.light, tech: A.tech, layout: A.layout }, { light: B.light, tech: B.tech, layout: B.layout }, 30);
    info(ctx, 'equipment / light / layout differences after a plants-only accept (not in the QA out-of-scope list; recorded verbatim)', eq.join(' ; '));
    await t.clickText('^Tank$'); await sleep(1500); await t.shot(join(ctx.out, '03-tank-section-after-accept.jpg'));
    info(ctx, 'Tank section after accept (text)', (await t.text('.panel')).split(String.fromCharCode(10)).join(' / ').slice(0, 500));
    await t.clickText('^Done$'); await sleep(800);
    const rock1 = (G.T0(s1).items ?? []).find(i => i.uid === rock0?.uid); const lock1 = (G.T0(s1).locks?.objects ?? []).find(o => o.target === rock0?.uid);
    check(ctx, 'Kept rock: same uid, same item values and same lock', !!rock1 && JSON.stringify(rock0) === JSON.stringify(rock1) && JSON.stringify(lock0) === JSON.stringify(lock1), `uid ${rock0?.uid}; lock ${JSON.stringify(lock1)}`);
    // ---- undo / redo
    await t.click('button', '^Undo$'); await sleep(900);
    const p2 = await F.downloadScene(t, dl, join(ctx.out, 'design-3-after-undo.json')); const d2 = F.digest(F.sceneJson(p2));
    check(ctx, 'one Undo restores the pre-accept design', d2.designSha === d0.designSha, `sha ${d2.designSha} vs ${d0.designSha}`);
    await t.click('button', '^Redo$'); await sleep(900);
    const p3 = await F.downloadScene(t, dl, join(ctx.out, 'design-4-after-redo.json')); const d3 = F.digest(F.sceneJson(p3));
    check(ctx, 'Redo restores the accepted design', d3.designSha === d1.designSha, `sha ${d3.designSha} vs ${d1.designSha}`);
    await t.shot(join(ctx.out, '03-after-redo.jpg'));
    info(ctx, 'console errors/warnings', JSON.stringify(F.quietConsole(t)));
  } finally { b.close(); }
}
