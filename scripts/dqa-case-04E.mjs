// DQA-04E plant advice (QA checkpoint 2026-12-09-rolling-dqa): inspect the placed-plant selection and the existing plant-needs surfaces before declaring fit advice missing; repeat the paired
// substrate case with EXPLICIT CO2 / fertilizer states matching R296 B-13 (opt-in "Show plants that fit" with CO2 + ferts: a carpet fits on ADA Amazonia, hidden on pea gravel; Peace River,
// play sand and Eco-Complete read as sand/soil). Capture the controls actually available. Real clicks (the CO2 select is driven by focus + ArrowDown key events).
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const loaded = t => t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000);
const PLANTS = ['Carpet patch', 'Amazon sword', 'Cryptocoryne'];

const tileOf = (t, name) => t.ev(`(() => { const e = [...document.querySelectorAll('.ptile')].filter(x => (x.querySelector('.tname') || x).innerText.trim().startsWith(${JSON.stringify(name)}) && x.getBoundingClientRect().width > 0)[0]; return e ? { text: e.innerText.split(String.fromCharCode(10)).join(' / '), gated: e.classList.contains('gated'), title: e.title } : null; })()`);
async function fitState(t, { on, co2, liquid, tabs }) {
  const isOn = () => t.ev(`(() => { const b = [...document.querySelectorAll('button[role=switch]')].find(x => /Show plants that fit/.test(x.innerText)); return b ? b.getAttribute('aria-checked') === 'true' : null; })()`);
  if ((await isOn()) !== on) { await t.click('button[role=switch]', 'Show plants that fit'); await sleep(900); }
  if (!on) return;
  // CO2 select: focus + ArrowDown steps (No CO2 -> Liquid carbon -> inject)
  const want = { none: 0, liquid: 1, inject: 2 }[co2 ?? 'none'];
  await t.ev(`(() => { const s = document.querySelector('select[aria-label="Open to CO2"]'); if (s) { s.scrollIntoView({ block: 'center' }); s.focus(); } })()`);
  const cur = await t.ev(`(() => { const s = document.querySelector('select[aria-label="Open to CO2"]'); return s ? s.selectedIndex : -1; })()`);
  for (let i = cur; i < want; i++) await t.key('ArrowDown', 'ArrowDown');
  for (let i = cur; i > want; i--) await t.key('ArrowUp', 'ArrowUp');
  const sw = async (re, wantOn) => { const v = await t.ev(`(() => { const b = [...document.querySelectorAll('button[role=switch]')].find(x => /${re}/.test(x.innerText)); return b ? b.getAttribute('aria-checked') === 'true' : null; })()`); if (v !== null && v !== wantOn) { await t.click('button[role=switch]', re); await sleep(700); } };
  await sw('Open to liquid ferts', !!liquid); await sw('Open to root tabs', !!tabs); await sleep(900);
}
const fitHint = t => t.ev(`(() => { const h = document.querySelector('.fitopen .hint'); return h ? h.innerText : ''; })()`);

export async function run04E(ctx) {
  const b = await F.newBrowser('04e', ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, 'E'); await header(ctx, b, t);
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
    // the fit gate needs a light level first (hint: "Choose a light level ... or set the fixture Power in Lighting"): choose a light product through Equipment > Lighting
    const lightName = await G.useLight(t, null, {}); info(ctx, 'light chosen so that the fit gate has a PAR to work with (Equipment > Lighting > Use)', String(lightName));
    const combos = [['Aqua soil', 'Amazonia', 'ADA Aqua Soil Amazonia'], ['Pea gravel', null, 'pea gravel'], ['Sand', 'Peace River', 'CaribSea Peace River'], ['Sand', 'play sand', 'play sand'], ['Aqua soil', 'Eco-Complete', 'Eco-Complete']];
    const states = { off: { on: false }, 'fit-noCO2-noferts': { on: true, co2: 'none', liquid: false, tabs: false }, 'fit-inject-liquid-tabs': { on: true, co2: 'inject', liquid: true, tabs: true }, 'fit-liquidC-liquidferts': { on: true, co2: 'liquid', liquid: true, tabs: false } };
    const table = [];
    for (const [tab, sw, label] of combos) {
      await G.nav(t, 'Hardscape'); await loaded(t); await sleep(800);
      try { await t.click('[role=tab]', '^' + tab + '$'); await sleep(900); } catch (e) { blocked(ctx, `substrate ${label}`, 'tab not found: ' + e.message.slice(0, 100)); continue; }
      const sws = await t.ev(`[...document.querySelectorAll('.wssw')].map(e => e.title)`);
      if (sw && !(await t.click('.wssw', sw, { optional: true }))) { blocked(ctx, `substrate ${label}`, `swatch /${sw}/ not found among ${JSON.stringify(sws)}`); await t.clickText('^Done$', { optional: true }); continue; }
      await sleep(900);
      const facts = flat(await t.ev(`(document.querySelector('.wsfacts') || {}).innerText || ''`)); const key = label.replace(/\W+/g, '-');
      info(ctx, `substrate ${label}: swatches under "${tab}"`, JSON.stringify(sws.slice(0, 12))); info(ctx, `substrate ${label}: product facts card`, facts.slice(0, 260));
      await t.clickText('^Done$'); await sleep(800);
      await G.nav(t, 'Plants'); await loaded(t); await sleep(1500);
      for (const [sname, st] of Object.entries(states)) {
        if (sname === 'fit-liquidC-liquidferts' && !/Amazonia|pea/i.test(label)) continue;
        await fitState(t, st);
        const row = { substrate: label, state: sname, hint: await fitHint(t) };
        for (const p of PLANTS) row[p] = await tileOf(t, p);
        row.greyed = flat(await t.ev(`(() => { const h = document.querySelector('.panel .hint, .hint'); return [...document.querySelectorAll('.hint')].map(x => x.innerText).filter(x => /greyed/i.test(x)).join(' | '); })()`));
        table.push(row);
        info(ctx, `${label} / ${sname}: Carpet patch`, row['Carpet patch'] ? `${row['Carpet patch'].gated ? 'GREYED' : 'normal'} :: ${flat(row['Carpet patch'].title || '').slice(0, 160)} :: ${row['Carpet patch'].text.slice(0, 110)}` : 'tile not listed (hidden)');
        if (sname === 'off' || sname === 'fit-inject-liquid-tabs') await t.shot(join(ctx.out, `${key}-${sname}.jpg`));
      }
      await t.clickText('^Done$', { optional: true }); await sleep(600);
    }
    dump(ctx, 'fit-table.json', table);
    // R296 check: carpet fits on Amazonia with CO2 + ferts, hidden/greyed on pea gravel
    const pick = (s, st) => table.find(r => r.substrate.includes(s) && r.state === st)?.['Carpet patch'];
    const am = pick('Amazonia', 'fit-inject-liquid-tabs'), pg = pick('pea gravel', 'fit-inject-liquid-tabs');
    if (am !== undefined && pg !== undefined) check(ctx, 'R296 B-13: with CO2 + ferts opted in, Carpet patch is not greyed on ADA Amazonia but is greyed or hidden on pea gravel', !!am && !am.gated && (!pg || pg.gated), `Amazonia: ${am ? (am.gated ? 'greyed' : 'normal') : 'hidden'}; pea gravel: ${pg ? (pg.gated ? 'greyed' : 'normal') : 'hidden'}`);
    else blocked(ctx, 'R296 B-13 pair', 'a substrate combo could not be set; see the table');
    // placed-plant selection + needs surface
    await G.nav(t, 'Plants'); await loaded(t); await sleep(1000); await t.clickWithin('Carpet patch', '^Add( anyway)?$', { optional: true }); await sleep(1500);
    await t.shot(join(ctx.out, 'placed-carpet.jpg'));
    const placedText = flat(await t.ev(`(() => { const el = [...document.querySelectorAll('.panel,main,.workspace')].sort((a, b) => b.innerText.length - a.innerText.length)[0]; return el ? el.innerText : document.body.innerText; })()`));
    info(ctx, 'Plants panel after adding Carpet patch (placed-plant list / needs surface, verbatim, first 900)', placedText.slice(0, 900));
    const placed = await t.ev(`[...document.querySelectorAll('[data-placed],.placed,.pplaced,.plist li,.sel')].slice(0, 6).map(e => e.innerText.split(String.fromCharCode(10)).join(' / ').slice(0, 160))`);
    info(ctx, 'placed-plant rows found', JSON.stringify(placed));
    const det = await t.clickWithin('Carpet patch', 'details|^i$', { optional: true }); await sleep(1200);
    const dtext = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.drawer,aside,.panel')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`));
    dump(ctx, 'carpet-details.txt', dtext); await t.shot(join(ctx.out, 'carpet-details.jpg')); info(ctx, 'plant details surface (needs wording)', String(det) + ' :: ' + dtext.slice(0, 700));
    await t.key('Escape'); await sleep(500);
    await t.clickText('^Done$', { optional: true }); await sleep(600);
    // Habitat: any plant fit line?
    await t.click('button', '^Habitat'); await sleep(1500); const hab = flat(await t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).join(' ## ')`)); dump(ctx, 'habitat-with-carpet.txt', hab);
    info(ctx, 'Habitat check with the carpet placed (mentions of plant / light / substrate)', JSON.stringify(hab.split(' / ').filter(x => /plant|carpet|light|substrate|co2/i.test(x)).slice(0, 8)));
    info(ctx, 'console', JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: 'harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 400) }); } finally { b.close(); }
}
