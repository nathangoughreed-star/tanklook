// DQA-02F (gh#10 comment 7505408728): predation and plant-eater advisories. (1) Silver arowana + neon tetra; (2) fancy goldfish + a rooted plant (Amazon sword),
// then a permitted alternative (Java fern / Anubias / a floater); (3) ordinary community control (neon + cryptocoryne). The text the UI shows is recorded verbatim:
// the QA expectation labels (researched / estimated / unknown; R309/R311/R313/R314/R321) are NOT judged here; only the mechanical contradictions are:
// an advisory present AND the Habitat verdict reading "Compatible" / "nothing clashes" is flagged for reconciliation, never "fixed".
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const nl = String.fromCharCode(10);
const flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');

const verdict = async t => ({ pill: flat(await t.ev(`(document.querySelector('.pill, [class*=habitat]') || {}).innerText || ''`)), header: flat(await t.ev(`(document.querySelector('header, .topbar, .top') || document.body).innerText`)).slice(0, 200) });
async function readAdvice(t, ctx, key) {
  await t.click('button', '^Habitat'); await sleep(1500);   // the header Habitat chip opens the advice
  const txt = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`));
  await t.shot(join(ctx.out, `${key}-advice.jpg`)); dump(ctx, `${key}-advice.txt`, txt);
  return txt;
}
async function addAnimal(t, search, nameRe, addRe = '^Add') {
  await t.clickText('^Animals$'); await sleep(2500);
  // "Fits this tank" hides what the engine holds back; the QA scenarios need the animals in the tank to read the advisory, so it is turned off (a real UI switch, recorded)
  if (await t.ev(`(document.querySelector('[role=switch]') || {}).getAttribute && document.querySelector('[role=switch]').getAttribute('aria-checked') === 'true'`)) { await t.click('[role=switch]', 'Fits this tank'); await sleep(800); }
  await t.type('input[aria-label="Search animals"]', search); await sleep(1500);
  const ok = await t.clickWithin(nameRe, addRe, { optional: true }); await sleep(1200);
  if (!ok) { const held = flat(await t.ev(`[...document.querySelectorAll('.ptile.held')].map(e => e.innerText).join(' || ')`)); info(ctx0, `could not add "${search}" (no Add button)`, held.slice(0, 300)); }
  await t.clickText('^Done$', { optional: true }); await sleep(800); return ok;
}
let ctx0;
async function scenario(ctx, key, tankSearch, tankRe, steps) {
  const b = await F.newBrowser('02f-' + key, ctx.out); ctx.curB = b;
  try {
    const t = await F.openApp(b, ctx.url, key); if (key === 'arowana') await header(ctx, b, t);
    await F.blankFresh(t); await F.pickTank(t, tankSearch, tankRe); if (key === 'control') await F.setFilterHeater(t);
    for (const s of steps) await s(t);
    return t;
  } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); return null; } finally { await sleep(200); b.close(); }
}

export async function run02F(ctx) {
  ctx0 = ctx;
  // (1) arowana + neon (a tank that holds an arowana: 180 gal)
  await scenario(ctx, 'arowana', '180 gal', '^180 gal', [
    async t => { await addAnimal(t, 'arowana', 'Silver arowana'); await addAnimal(t, 'neon tetra', 'Neon tetra', '^Add 8'); },
    async t => { const a = await readAdvice(t, ctx, 'arowana'); info(ctx, 'arowana + neon: advice text (verbatim)', a.slice(0, 900));
      if (/No animals/i.test(a)) { blocked(ctx, 'arowana + neon: advisory read', 'the animals could not be added in this harness run, so no advisory exists to read: ' + a.slice(0, 120)); return; }
      const eats = /eat|predat|prey|swallow|mouth|too small/i.test(a); const clash = /nothing clashes|no problems|all compatible|compatible/i.test(a);
      info(ctx, 'arowana + neon: predation wording present / "nothing clashes"-type wording present', `${eats} / ${clash}`);
      check(ctx, 'arowana + neon: not read as clean (a predation advisory is shown, no bare "nothing clashes")', eats && !/nothing clashes/i.test(a), a.slice(0, 200)); },
  ]);
  // (2) goldfish + rooted plant, then permitted alternative
  await scenario(ctx, 'goldfish', '55 gal', '^55 gal', [
    async t => { await addAnimal(t, 'goldfish', 'Fancy goldfish', '^Add'); },
    async t => { await t.clickText('^Plants$'); await sleep(1500); await t.clickWithin('Amazon sword', '^Add$'); await sleep(1200); await t.clickText('^Done$'); await sleep(800); },
    async t => { const a = await readAdvice(t, ctx, 'goldfish-sword'); info(ctx, 'goldfish + Amazon sword (rooted): advice text', a.slice(0, 900));
      if (/No animals/i.test(a)) { blocked(ctx, 'goldfish + rooted plant: advisory read', 'goldfish could not be added in this run: ' + a.slice(0, 120)); return; }
      check(ctx, 'goldfish + rooted plant: a plant-eating advisory is shown (not "nothing clashes")', /eat|nibble|uproot|dig|plant/i.test(a) && !/nothing clashes/i.test(a), a.slice(0, 200)); },
    async t => { await t.click('button', '^Close$', { optional: true }); await t.key('Escape'); await sleep(500);
      await t.clickText('^Plants$'); await sleep(1500); await t.clickWithin('Java fern', '^Add$'); await sleep(1200); await t.clickText('^Done$'); await sleep(800); },
    async t => { const a = await readAdvice(t, ctx, 'goldfish-fern'); info(ctx, 'goldfish + Amazon sword + Java fern: advice text', a.slice(0, 900)); },
  ]);

  // (2b) goldfish + each permitted alternative ON ITS OWN (sword-free), each confirmed in the exported design, exact advice text recorded
  for (const [key, nm] of [['goldfish-fern', 'Java fern'], ['goldfish-anubias', 'Anubias'], ['goldfish-floater', 'Amazon frogbit']]) {
    await scenario(ctx, key + '-only', '55 gal', '^55 gal', [
      async t => { await addAnimal(t, 'goldfish', 'Fancy goldfish', '^Add'); },
      async t => {
        await t.clickText('^Plants$'); await sleep(1800);
        const added = await t.clickWithin(nm, '^Add$', { optional: true }); await sleep(1500); await t.clickText('^Done$', { optional: true }); await sleep(800);
        const p0 = await F.downloadScene(t, ctx.curB.downloadDir, join(ctx.out, key + '-only', 'design.json')); const items = (G.T0(F.sceneJson(p0)).items ?? []).filter(i => i.kind === 'plant').map(i => i.variant);
        const confirmed = items.length > 0; info(ctx, `${key}-only: ${nm} add clicked ${!!added}; plants in the exported design`, JSON.stringify(items));
        if (!confirmed) { blocked(ctx, `${key}-only: ${nm} could not be added`, `Add clicked: ${!!added}; the exported design holds no plant`); return; }
        const a = await readAdvice(t, ctx, key + '-only'); info(ctx, `${key}-only: advice text with goldfish + ${nm} (verbatim)`, a.slice(0, 1200));
        const line = (a.match(/[^/]*eats plants[^/]*/i) ?? [''])[0]; info(ctx, `${key}-only: plant-eater line`, line || '(none shown)');
      },
    ]);
  }
  // (3) ordinary community control
  await scenario(ctx, 'control', '20 long', 'Marineland Standard Rectangular 20 long', [
    async t => { await addAnimal(t, 'neon tetra', 'Neon tetra', '^Add 8'); await F.addPlant(t, 'Cryptocoryne'); },
    async t => { const a = await readAdvice(t, ctx, 'control'); info(ctx, 'neon + cryptocoryne (control): advice text', a.slice(0, 900));
      check(ctx, 'control: no predation or plant-eater advisory', !/predat|eat |eaten|uproot/i.test(a), a.slice(0, 200)); },
  ]);
}
