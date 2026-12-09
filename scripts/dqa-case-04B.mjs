// DQA-04B real supported preferences (QA checkpoint 2026-12-09-rolling-dqa): manually build 20-long / 40-breeder / large freshwater and marine routes through the existing
// Tank, Animals, Preferences, Equipment and Constraints controls; colorful gravel / artificial decorations through supported controls only; every preference that is not available is
// recorded individually (absence of a brief-entry screen does not block the rest). Animal door: explicitly select Saltwater before the clownfish search; record kind/experience filters and results.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const loaded = t => t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000);
const WORKSPACE = `(() => { const el = [...document.querySelectorAll('main,.workspace,.ws,[class*=workspace],.panel')].filter(e => e.getBoundingClientRect().width > 200).sort((a, b) => b.innerText.length - a.innerText.length)[0]; return el ? el.innerText : document.body.innerText; })()`;
const verdict = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^Habitat/.test((x.innerText || '').trim())); return b ? b.innerText.replace(/\\n/g, ' ') : ''; })()`);

/** record one section: text + visible control labels; returns the text */
async function section(t, ctx, key, name, rec = true) {
  await G.nav(t, name); await loaded(t); await sleep(900);
  const text = flat(await t.ev(WORKSPACE)); const ctl = await t.buttons();
  if (rec) { dump(ctx, `${key}-${name}.json`, { text, controls: ctl }); await t.shot(join(ctx.out, `${key}-${name}.jpg`)); }
  return { text, ctl };
}
/** "Fits this tank" holds every animal back until a filter and heater are chosen (known, O5): choose the generic ones through Equipment first */
async function basicGear(t, ctx, key) {
  try {
    await G.nav(t, 'Equipment'); await loaded(t); await sleep(1200);
    const f = await t.clickWithin('Generic filter', '^Use$', { optional: true }); await sleep(900);
    await t.clickLabel('^Temperature Control', { optional: true }); await sleep(700); await t.clickLabel('^Heater$', { optional: true }); await sleep(900);
    const h = await t.clickWithin('Generic heater', '^Use$', { optional: true }); await sleep(900);
    info(ctx, `${key}: generic filter / heater Use pressed`, `${f} / ${h}`);
    await t.clickText('^Done$', { optional: true }); await sleep(700);
  } catch (e) { info(ctx, `${key}: gear step`, 'harness: ' + e.message.slice(0, 140)); }
}
async function marineStart(t) { await t.clickText('Blank tank'); await t.clickText('^Saltwater'); await sleep(1500); }

async function route(ctx, key, { water, tankSearch, tankRe, animal, animalRe, addRe }) {
  const b = await F.newBrowser('04b-' + key, ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, key); if (key === 'fw-20long') await header(ctx, b, t);
    if (water === 'salt') { await sleep(1500); await marineStart(t); } else await F.blankFresh(t);
    await F.pickTank(t, tankSearch, tankRe); await sleep(800);
    await basicGear(t, ctx, key);
    const tk = flat(await t.text()).slice(0, 220); info(ctx, `${key}: tank chosen (header)`, tk);
    // Preferences / Constraints: record every control (individually)
    for (const name of ['Preferences', 'Constraints']) {
      const s = await section(t, ctx, key, name);
      info(ctx, `${key}: ${name} section (verbatim, first 600)`, s.text.slice(s.text.indexOf(name, 80) > 0 ? 0 : 0, 700));
      await t.clickText('^Done$', { optional: true }); await sleep(600);
    }
    // supported control for colorful gravel + artificial decorations: Preferences > Looks > "Colorful decorative" card (press once = Interested)
    if (water !== 'salt') {
      await G.nav(t, 'Preferences'); await loaded(t);
      const picked = await t.clickLabel('Colorful decorative', { optional: true }); await sleep(900);
      const st = await t.ev(`(() => { const els = [...document.querySelectorAll('*')].filter(e => /Colorful decorative/.test(e.innerText || '') && e.getBoundingClientRect().width > 0).sort((p, q) => p.innerText.length - q.innerText.length); return els[0] ? els[0].innerText.split(String.fromCharCode(10)).join(' / ') : null; })()`);
      info(ctx, key + ': Looks > Colorful decorative pressed once, card now reads', String(picked) + ' :: ' + st); await t.shot(join(ctx.out, key + '-pref-colorful.jpg'));
      await t.clickText('^Done$', { optional: true }); await sleep(600);
    }
    const sub =await section(t, ctx, key, 'Hardscape');
    const w = n => /colou?rful|bright colou?r|neon gravel|rainbow/i.test(n);
    const subTiles = await t.ev(`[...document.querySelectorAll('button,[role=tab],summary,label')].filter(e => e.getBoundingClientRect().width > 0).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().split('\\n')[0].slice(0, 50)).filter(Boolean)`);
    info(ctx, `${key}: Hardscape controls (all visible labels)`, JSON.stringify(subTiles.slice(0, 80)));
    const hasSubstrateTab = await t.clickText('^Substrate$', { optional: true }); await sleep(900);
    let gravels = [];
    if (hasSubstrateTab) { gravels = await t.ev(`[...document.querySelectorAll('button,[role=tab],label,.ptile')].filter(e => e.getBoundingClientRect().width > 0).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\\n/g, ' / ').slice(0, 70)).filter(x => /gravel|sand|soil|colou?r|pebble/i.test(x))`); await t.shot(join(ctx.out, `${key}-substrate.jpg`)); }
    info(ctx, `${key}: substrate/gravel options listed (any colour wording)`, JSON.stringify(gravels.slice(0, 30)));
    const colourful = gravels.filter(x => /colou?rful|bright|neon|rainbow|blue|pink|purple|red|green|multi/i.test(x));
    if (colourful.length) {
      info(ctx, `${key}: colourful gravel options found`, JSON.stringify(colourful.slice(0, 8)));
      const first = colourful[0].split(' / ')[0].slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try { await t.clickLabel(first); await sleep(1000); await t.shot(join(ctx.out, `${key}-colourful-gravel.jpg`)); info(ctx, `${key}: picked`, colourful[0]); check(ctx, `${key}: a colourful gravel can be chosen through Hardscape > Substrate`, true, colourful[0]); }
      catch (e) { blocked(ctx, `${key}: pick colourful gravel`, e.message.slice(0, 160)); }
    } else blocked(ctx, `${key}: colourful gravel preference`, 'no substrate/gravel option with colour wording found via Hardscape > Substrate (options listed above); recorded individually, not a defect claim');
    await t.clickText('^Done$', { optional: true }); await sleep(600);
    // artificial decorations: Hardscape > Objects tiles, any with artificial / plastic / ornament / decoration wording; plants tab "Artificial"
    await G.nav(t, 'Hardscape'); await t.clickText('^Objects$', { optional: true }); await sleep(900);
    const objs = await t.ev(`[...document.querySelectorAll('.ptile,button,[role=button]')].filter(e => e.getBoundingClientRect().width > 0).map(e => (e.innerText || '').trim().replace(/\\n/g, ' / ').slice(0, 70)).filter(Boolean)`);
    const art = objs.filter(x => /artificial|plastic|ornament|castle|resin|decor|skull|treasure|silk/i.test(x));
    info(ctx, `${key}: Objects tiles with artificial/decoration wording`, JSON.stringify(art.slice(0, 20)));
    if (art.length) { try { await t.clickLabel(art[0].split(' / ')[0].slice(0, 25).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); await sleep(1200); await t.shot(join(ctx.out, `${key}-artificial-decor.jpg`)); check(ctx, `${key}: an artificial decoration can be placed via Hardscape > Objects`, true, art[0]); } catch (e) { blocked(ctx, `${key}: place artificial decoration`, e.message.slice(0, 160)); } }
    else blocked(ctx, `${key}: artificial decorations preference`, 'no Objects tile with artificial/ornament wording; tiles: ' + JSON.stringify(objs.slice(0, 12)));
    await t.clickText('^Done$', { optional: true }); await sleep(600);
    // Animals: filters (kind / experience) present? record, then add the route's animal
    const an = await section(t, ctx, key, 'Animals');
    const filters = await t.ev(`[...document.querySelectorAll('select,[role=combobox],.chip,[role=tab],[role=switch],input[type=checkbox]')].filter(e => e.getBoundingClientRect().width > 0).map(e => ((e.getAttribute('aria-label') || e.innerText || e.title || e.value || '') + (e.tagName === 'SELECT' ? ' [' + [...e.options].map(o => o.text).join('|').slice(0, 120) + ']' : '')).trim().slice(0, 150)).filter(Boolean)`);
    info(ctx, `${key}: Animals filter controls (kind / experience / fits)`, JSON.stringify(filters.slice(0, 30)));
    if (animal) {
      await t.type('input[aria-label="Search animals"]', animal); await sleep(1800);
      const added = await t.clickWithin(animalRe, addRe ?? '^Add', { optional: true }); await sleep(1500); await t.shot(join(ctx.out, `${key}-animal.jpg`));
      info(ctx, `${key}: ${animal} added`, String(added)); if (!added) info(ctx, `${key}: ${animal} search result text`, flat(await t.ev(WORKSPACE)).slice(0, 400));
    }
    await t.clickText('^Done$', { optional: true }); await sleep(600);
    if (water !== 'salt') {   // does Discover turn the Colorful preference into gravel + artificial decorations?
      try {
        await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(500); await t.clickText('^Show me three setups'); await G.waitIdle(t);
        const gal = await G.readGallery(t); dump(ctx, key + '-discover-with-colorful.json', gal); await t.shot(join(ctx.out, key + '-discover-with-colorful.jpg'));
        const rows = gal.flatMap(g => g.rows);
        info(ctx, key + ': Discover (Colorful interested) rows mentioning gravel/substrate/decor/plastic/silk/castle', JSON.stringify(rows.filter(r => /gravel|substrate|decor|plastic|silk|castle|artificial|ornament/i.test(r)).slice(0, 8)) + ' | cards: ' + gal.map(g => g.card.slice(0, 70)).join(' ## '));
      } catch (e) { info(ctx, key + ': Discover with Colorful', 'harness: ' + e.message.slice(0, 160)); }
      await t.clickText('^Done$', { optional: true }); await sleep(500);
    }
    info(ctx, `${key}: Habitat verdict at the end`, await verdict(t)); await t.shot(join(ctx.out, `${key}-final.jpg`));
    info(ctx, `${key}: console`, JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
}

async function door(ctx) {
  const b = await F.newBrowser('04b-door', ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, 'door'); await sleep(1500);
    await t.click('button.door', 'animal'); await sleep(1500); await t.shot(join(ctx.out, 'door-0-open.jpg'));
    info(ctx, 'door: open (dialog text)', flat(await F.dialogText(t)).slice(0, 500));
    const sw = await t.ev(`[...document.querySelectorAll('.dlg select,.dlg [role=tab],.dlg [role=switch],.dlg .chip,.dlg input[type=checkbox],.dlg button')].filter(e => e.getBoundingClientRect().width > 0).map(e => ((e.getAttribute('aria-label') || e.innerText || e.title || '') + (e.tagName === 'SELECT' ? ' [' + [...e.options].map(o => o.text).join('|') + ']' : '')).trim().slice(0, 100)).filter(Boolean)`);
    info(ctx, 'door: controls (water / kind / experience filters)', JSON.stringify(sw));
    // explicitly select Saltwater before searching
    const salt = await t.clickText('^Saltwater', { optional: true }); await sleep(900);
    info(ctx, 'door: Saltwater selected explicitly', String(salt)); await t.shot(join(ctx.out, 'door-1-saltwater.jpg'));
    await t.type('input[aria-label="Search animals"]', 'clownfish'); await sleep(1800); await t.shot(join(ctx.out, 'door-2-clownfish.jpg'));
    const res = await t.ev(`[...document.querySelectorAll('.dlg .ptile,.dlg li,.dlg [class*=tile]')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText.trim().replace(/\\n/g, ' / ').slice(0, 120)).slice(0, 12)`);
    dump(ctx, 'door-clownfish-results.json', { dialog: await F.dialogText(t), results: res });
    info(ctx, 'door: clownfish search results (tiles)', JSON.stringify(res));
    info(ctx, 'door: dialog text with the search', flat(await F.dialogText(t)).slice(0, 700));
    const added = await t.clickWithin('clownfish', '^Add', { optional: true }); await sleep(1200);
    check(ctx, 'door: with Saltwater selected, a clownfish can be added from the search results', !!added, `Add pressed: ${added}`);
    if (added) {
      info(ctx, 'door: plan line', flat(await F.dialogText(t)).slice(-300));
      await t.click('button', '^Plan a tank for these'); await sleep(3500); await t.shot(join(ctx.out, 'door-3-planned.jpg'));
      info(ctx, 'door: planned tank (header)', flat(await t.text()).slice(0, 260)); info(ctx, 'door: Habitat verdict', await verdict(t));
    }
    info(ctx, 'door: console', JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: 'door: harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
}

export async function run04B(ctx) {
  const only = ctx.arg('only', '');
  const R = {
    'fw-20long': () => route(ctx, 'fw-20long', { water: 'fresh', tankSearch: '20 long', tankRe: 'Marineland Standard Rectangular 20 long', animal: 'neon tetra', animalRe: 'Neon tetra', addRe: '^Add 8' }),
    'fw-40breeder': () => route(ctx, 'fw-40breeder', { water: 'fresh', tankSearch: '40 breeder', tankRe: '40 breeder', animal: 'harlequin rasbora', animalRe: 'Harlequin', addRe: '^Add' }),
    'fw-large': () => route(ctx, 'fw-large', { water: 'fresh', tankSearch: '125', tankRe: '125', animal: 'angelfish', animalRe: 'Angelfish', addRe: '^Add' }),
    'marine': () => route(ctx, 'marine', { water: 'salt', tankSearch: '40 breeder', tankRe: '40 breeder', animal: 'clownfish', animalRe: 'clownfish', addRe: '^Add' }),
    'door': () => door(ctx),
  };
  for (const k of Object.keys(R)) if (!only || only.split(',').includes(k)) await R[k]();
}
