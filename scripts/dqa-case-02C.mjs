// DQA-02C (gh#10 comment 7505408728): repeat 02B's setup, generate a plants-only proposal, then make a MANUAL change before pressing Apply.
// Manual changes tried (UI permitting): (1) rename the project in the header, (2) a price override in the cost panel, (3) UI Undo of the last edit.
// Expected: the proposal is refused or recomputed against the current revision (or UI invalidates it earlier = pass with trace); the manual edit is never silently reverted.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;

const stale = async t => ({ staleNotice: /out of date|Your design changed/i.test(await G.discoverText(t)), applyDisabled: await t.ev(`(document.querySelector('.discover .dacts button.primary')||{}).disabled === true`), applyPresent: await t.ev(`!!document.querySelector('.discover .dacts button.primary')`), text: (await G.discoverText(t)).split(String.fromCharCode(10)).join(' / ').slice(0, 300) });

async function trial(ctx, b, key, manual) {
  const dl = b.downloadDir;
  const t = await F.openApp(b, ctx.url, key); if (key === 'rename') await header(ctx, b, t);
  await G.fixture20(t, { rock: true, lock: true });
  const p0 = await F.downloadScene(t, dl, join(ctx.out, key, 'design-0-before.json')); const s0 = F.sceneJson(p0), d0 = F.digest(s0);
  await G.ideasFor(t, 'Plants', '^Explore'); const c = await G.showIdea(t, true);
  info(ctx, `${key}: proposal generated`, JSON.stringify(c.rows)); await t.shot(join(ctx.out, `${key}-1-proposal.jpg`));
  // manual change while the proposal is on screen
  await manual(t);
  await t.shot(join(ctx.out, `${key}-2-after-manual.jpg`));
  const st = await stale(t); info(ctx, `${key}: Discover state after the manual change`, JSON.stringify(st));
  let result;
  if (!st.applyPresent) result = 'proposal gone (UI invalidated it earlier)';
  else if (st.applyDisabled) result = 'Apply disabled (stale)';
  else { await t.click('.discover .dacts button', '^Apply$'); await sleep(1500); const text = (await G.discoverText(t)).split(String.fromCharCode(10)).join(' / ').slice(0, 250); const toast = (await t.text()).match(/Applied[^\n]*|Your design changed[^\n]*/)?.[0] ?? ''; result = `Apply pressed: ${toast || text}`; }
  info(ctx, `${key}: outcome of Apply after the manual change`, result);
  const p1 = await F.downloadScene(t, dl, join(ctx.out, key, 'design-1-after.json')); const s1 = F.sceneJson(p1), d1 = F.digest(s1);
  return { t, s0, s1, d0, d1, st, result };
}

export async function run02C(ctx) {
  // (1) rename
  { const b = await F.newBrowser('02c-rename', ctx.out);
    try {
      const r = await trial(ctx, b, 'rename', async t => { await F.rename(t, 'QA-DQA02C-manual'); await sleep(700); });
      check(ctx, 'rename: the manual edit (project name) was not silently reverted', r.s1.name === 'QA-DQA02C-manual', `name "${r.s1.name}"`);
      const refused = /gone|disabled|Your design changed/i.test(r.result) || r.st.staleNotice;
      info(ctx, 'rename: stale handling', refused ? 'proposal refused/invalidated: ' + r.result : 'proposal still applied after a rename (a name edit may not change the design revision): ' + r.result);
      dump(ctx, 'rename/state.json', { st: r.st, result: r.result });
    } catch (e) { ctx.results.push({ step: 'rename: harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); } }
  // (2) price override
  { const b = await F.newBrowser('02c-price', ctx.out);
    try {
      const r = await trial(ctx, b, 'price', async t => { await F.costOpen(t); await F.setPrice(t, 'filter', '41'); await F.costClose(t); });
      check(ctx, 'price: the manual edit (filter price override 41) was not silently reverted', JSON.stringify(r.s1.tanks?.[0]?.priceOverrides ?? null).includes('41'), JSON.stringify(r.s1.tanks?.[0]?.priceOverrides ?? null));
      info(ctx, 'price: stale handling', r.result);
      dump(ctx, 'price/state.json', { st: r.st, result: r.result });
    } catch (e) { ctx.results.push({ step: 'price: harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); } }
  // (3) UI Undo of the last edit (the tank lock) while the proposal is open
  { const b = await F.newBrowser('02c-undo', ctx.out);
    try {
      const r = await trial(ctx, b, 'undo', async t => { await t.click('button', '^Undo$'); await sleep(900); });
      info(ctx, 'undo: stale handling', r.result);
      const tankLocked = (G.T0(r.s1).locks?.objects ?? []).some(o => o.target === 'tank');
      info(ctx, 'undo: design afterwards', `tank lock present ${tankLocked} (before: true); plants ${JSON.stringify((G.T0(r.s1).items ?? []).filter(i => i.kind === 'plant').map(i => i.variant))}`);
      dump(ctx, 'undo/state.json', { st: r.st, result: r.result });
    } catch (e) { ctx.results.push({ step: 'undo: harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); } }
}
