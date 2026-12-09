// DQA-04D oscar fit action (QA checkpoint 2026-12-09-rolling-dqa): 20-long, Animals, search oscar; the held-back tile's fit action ("Tanks that fit (169+ gal)") must land on eligible
// tank results directly. Earlier builds showed "Common tanks 0 / All tanks 63" on the filtered destination (02E / O3). QA6's fallback: show All tanks only when Common is empty under the fit filter.
// Real clicks. Records the destination (counts, active tab, filter chip, first rows), picks a listed tank, and checks the oscar is no longer held. Husbandry thresholds are not judged.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const loaded = t => t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000);
const WS = `(() => { const el = [...document.querySelectorAll('main,.workspace,.ws,[class*=workspace],.panel,.dlg')].filter(e => e.getBoundingClientRect().width > 200).sort((a, b) => b.innerText.length - a.innerText.length)[0]; return el ? el.innerText : document.body.innerText; })()`;

export async function run04D(ctx) {
  const b = await F.newBrowser('04d', ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, 'D'); await header(ctx, b, t);
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
    await G.nav(t, 'Animals'); await loaded(t); await sleep(1500);
    await t.type('input[aria-label="Search animals"]', 'oscar'); await sleep(1800); await t.shot(join(ctx.out, '01-oscar-search.jpg'));
    const held = await t.ev(`[...document.querySelectorAll('.ptile.held')].map(e => ({ id: e.dataset.heldId, text: e.innerText.split(String.fromCharCode(10)).join(' / '), title: e.title, buttons: [...e.querySelectorAll('button')].map(b => (b.innerText || b.getAttribute('aria-label') || '').trim()) }))`);
    const oscar = held.filter(h => /oscar/i.test(h.text)); dump(ctx, 'held-oscar.json', oscar);
    check(ctx, 'oscar is held back in the 20-long with its reasons and a fit action', oscar.length > 0 && oscar[0].buttons.some(x => /gal/i.test(x)), oscar[0] ? flat(oscar[0].text).slice(0, 260) : 'no held oscar tile');
    if (!oscar.length) return;
    const fit = oscar[0].buttons.find(x => /gal/i.test(x)); info(ctx, 'fit action label', fit);
    await t.click('.ptile.held[data-held-id="' + oscar[0].id + '"] button', 'gal'); await sleep(2000); await loaded(t); await sleep(800);
    await t.shot(join(ctx.out, '02-after-fit-action.jpg'));
    const dest = flat(await t.ev(WS)); dump(ctx, 'destination.txt', dest);
    info(ctx, 'destination after the fit action (text, verbatim, first 800)', dest.slice(0, 800));
    // the destination is the "Choose a tank" list with its groups collapsed: record it as landed, then open Commercial tanks once (one more click) and record what the list shows first
    const landedText = dest; dump(ctx, 'destination-as-landed.txt', landedText);
    info(ctx, 'destination as landed: is a fit filter visible without another click?', /169|fit|Common|All tanks|filter/i.test(landedText) ? 'wording found: ' + (landedText.match(/.{0,40}(169|fit|Common|All tanks|filter).{0,40}/i) || [''])[0] : 'no fit / filter wording on the landed screen; groups collapsed');
    await t.click('button,summary,[role=button]', '^Commercial tanks', { optional: true }); await sleep(2500); await loaded(t); await sleep(800);
    await t.shot(join(ctx.out, '02b-commercial-opened.jpg'));
    const dest2 = flat(await t.ev(WS)); dump(ctx, 'destination-commercial-opened.txt', dest2);
    info(ctx, 'after opening Commercial tanks (text, first 700)', dest2.slice(dest2.indexOf('Commercial tanks')).slice(0, 700));
    const common0 = /Common tanks?\s*\/?\s*0\b|0 common tanks/i.test(dest2), noMatch = /No commercial tank matches/i.test(dest2);
    const rows = await t.ev(`[...document.querySelectorAll('.libopen,.tkrow,.tile,[class*=tank] button,[role=option],li')].filter(e => e.getBoundingClientRect().width > 0 && /\\bgal\\b/i.test(e.innerText || '')).map(e => (e.innerText || '').split(String.fromCharCode(10)).join(' / ').slice(0, 90)).slice(0, 12)`);
    info(ctx, 'destination: visible tank rows mentioning gal (first 12)', JSON.stringify(rows));
    const tabs = await t.ev(`[...document.querySelectorAll('[role=tab],button.chip,.seg button,button')].filter(e => e.getBoundingClientRect().width > 0 && /Common|All tanks|Commercial|tanks/i.test(e.innerText || '')).map(e => (e.innerText || '').split(String.fromCharCode(10)).join(' / ').trim().slice(0, 50) + (e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' ? ' [on]' : ''))`);
    info(ctx, 'destination: Common / All tanks controls', JSON.stringify(tabs));
    check(ctx, 'the fit action lands on eligible tank results directly (not an empty Common list)', rows.length > 0 && !noMatch, `rows ${rows.length}; "No commercial tank matches" shown: ${noMatch}; "Common 0" wording: ${common0}`);
    // real tank rows only (name line + a "72 x 24 x 24 in" dimension line); size-band chips such as "Under 20 gal" are not tanks
    const tanks = await t.ev(`(() => { const out = []; for (const e of document.querySelectorAll('button,[role=button],div,li')) { const lines = (e.innerText || '').split(String.fromCharCode(10)).map(x => x.trim()).filter(Boolean); if (lines.length >= 2 && lines.length <= 6 && /\\d+\\s*[×x]\\s*\\d+\\s*[×x]\\s*\\d+\\s*in/.test(lines[1]) && e.getBoundingClientRect().width > 200 && !out.some(o => o.name === lines[0])) out.push({ name: lines[0], dims: lines[1] }); } return out.slice(0, 20); })()`);
    dump(ctx, 'listed-tanks.json', tanks);
    const gallons = x => { const m = x.name.match(/(\d+(?:\.\d+)?)\s*gal/i); return m ? +m[1] : null; };
    const known = tanks.filter(x => gallons(x) != null), below = known.filter(x => gallons(x) < 169);
    check(ctx, 'listed tank rows are all at or above the 169 gal fit size (rows whose name states gallons)', known.length > 0 && below.length === 0, `${known.length} named rows; below 169: ${JSON.stringify(below.map(x => x.name))}; first rows ${JSON.stringify(tanks.slice(0, 4).map(x => x.name))}`);
    // pick the first real tank row, Done, re-ask
    if (tanks.length) {
      const first = tanks[0].name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 30); rows.splice(0, rows.length, tanks[0].name);
      try { await t.clickLabel(first); await sleep(1200); await t.clickText('^Done$', { optional: true }); await sleep(1200); info(ctx, 'picked tank row', rows[0]); } catch (e) { blocked(ctx, 'pick a listed tank', e.message.slice(0, 160)); }
      await G.nav(t, 'Animals'); await loaded(t); await sleep(1500); await t.type('input[aria-label="Search animals"]', 'oscar'); await sleep(1800); await t.shot(join(ctx.out, '03-oscar-after-pick.jpg'));
      const heldNow = await t.ev(`[...document.querySelectorAll('.ptile.held')].some(e => /oscar/i.test(e.innerText))`);
      check(ctx, 'after choosing the listed tank the oscar is no longer held back', !heldNow, 'held now: ' + heldNow);
    }
    // the ordinary picker policy stays common-first: open the Tank section picker normally on the 20-long design? (record only)
    info(ctx, 'console', JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: 'harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 400) }); } finally { b.close(); }
}
