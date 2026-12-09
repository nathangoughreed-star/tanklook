// DQA-04A beginner completion (QA checkpoint 2026-12-09-rolling-dqa): fresh Betta animal-door plan -> follow the actual lid / filter correction links ->
// complete setup -> Discover with the tank held. Records exactly which step resolves the Habitat "Problem" and which Discover reasons remain; whether the UI
// separates rejected alternatives (candidate species not in the current betta tank) from current-design problems. No default lid/filter policy change requested. Real clicks.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const headerLine = t => t.ev(`(document.querySelector('header,.topbar') || document.body).innerText`).then(x => flat(x).slice(0, 160));
const verdictOf = t => t.ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => /^Habitat/.test((x.innerText || '').trim())); return b ? b.innerText.replace(/\\n/g, ' ') : ''; })()`);
const loaded = t => t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000);
const hab = async (t, ctx, tag) => {
  await t.click('button', '^Habitat'); await sleep(1500);
  const o = await t.ev(`(() => { const d = [...document.querySelectorAll('.dlg,[role=dialog],.panel,.drawer,aside')].filter(e => e.getBoundingClientRect().width > 0); const root = d[d.length - 1] || document.body; return { text: root.innerText, buttons: [...root.querySelectorAll('button,a[href]')].filter(b => b.getBoundingClientRect().width > 0).map(b => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 80)) }; })()`);
  dump(ctx, `habitat-${tag}.json`, o); await t.shot(join(ctx.out, `habitat-${tag}.jpg`));
  const env = flat(o.text).split('Environment')[1] ?? '';
  info(ctx, `Habitat check ${tag}: verdict + Environment section`, `${flat(o.text).slice(0, 40)} ... Environment${env.slice(0, 260)}`);
  return o;
};

export async function run04A(ctx) {
  const b = await F.newBrowser('04a', ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, 'A'); await header(ctx, b, t);
    await sleep(1500); await t.click('button.door', 'animal'); await sleep(1500);
    await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500); await t.clickWithin('Betta', '^Add'); await sleep(1000);
    await t.click('button', '^Plan a tank for these'); await sleep(3500); await t.shot(join(ctx.out, '01-planned.jpg'));
    info(ctx, 'step 0 planned: page text (card)', flat(await t.text()).split('Building the tank')[1]?.slice(0, 500));
    const v0 = await verdictOf(t); info(ctx, 'step 0 Habitat verdict', v0);
    check(ctx, 'step 0: planned betta tank reads Problem (recorded start state)', /Problem/.test(v0), v0);
    await hab(t, ctx, '0-planned'); await t.key('Escape'); await sleep(500);
    // step 1: the planning card's own "Choose a filter" link; wait for the lazy Equipment workspace; first filter offered
    let lidOk = false;
    if (await t.clickText('^Choose a filter', { optional: true })) {
      await loaded(t); await sleep(1500); await t.shot(join(ctx.out, '02-choose-a-filter.jpg'));
      info(ctx, 'step 1 "Choose a filter" link opens (page text after the workspace loaded)', flat(await t.text()).slice(0, 500));
      const ok = await t.clickWithin('.', '^Use$', { optional: true }); await sleep(1500);
      info(ctx, 'step 1 first filter "Use" pressed', String(ok)); await t.shot(join(ctx.out, '03-filter-chosen.jpg'));
      await t.clickText('^Done$', { optional: true }); await sleep(900);
    } else info(ctx, 'step 1', 'no "Choose a filter" link found');
    const v1 = await verdictOf(t); info(ctx, 'after filter: Habitat verdict', v1);
    await hab(t, ctx, '1-after-filter'); await t.key('Escape'); await sleep(500);
    // step 2: the Tank section's lid group holds the Problem text and the one-click fix link
    await G.nav(t, 'Tank'); await loaded(t); await sleep(1000); await t.click('button,summary,[role=button]', '^Lid and top', { optional: true }); await sleep(1000);
    const lw = await t.ev(`(() => { const w = document.querySelector('.lidwarn'); return w ? { text: w.innerText, links: [...w.querySelectorAll('button')].map(b => ({ text: b.innerText.trim(), title: b.title })) } : null; })()`);
    await t.shot(join(ctx.out, '04-tank-lid.jpg')); dump(ctx, 'lid-warning.json', lw);
    info(ctx, 'step 2 Tank section lid warning (verbatim)', lw ? flat(lw.text).slice(0, 400) : 'no .lidwarn element visible (lid group may be collapsed)');
    info(ctx, 'step 2 lid fix link(s)', lw ? JSON.stringify(lw.links) : 'none');
    if (lw && lw.links.length) {
      await t.click('.lidwarn button.linkbtn'); await sleep(1500); lidOk = true; await t.shot(join(ctx.out, '05-after-lid-fix.jpg'));
      info(ctx, 'step 2 after the lid fix link: page text', flat(await t.text()).slice(0, 500));
    }
    await t.clickText('^Done$', { optional: true }); await sleep(800);
    const v2 = await verdictOf(t); info(ctx, 'after lid step: Habitat verdict', v2); await hab(t, ctx, '2-after-lid'); await t.key('Escape'); await sleep(500);
    // step 3: heater (Equipment > Temperature control > Heater > first Use)
    try { await G.nav(t, 'Equipment'); await loaded(t); await t.clickLabel('^Temperature Control', { optional: true }); await sleep(700); await t.clickLabel('^Heater$', { optional: true }); await sleep(900); const used = await t.clickWithin('.', '^Use$', { optional: true }); await sleep(900); info(ctx, 'step 3 heater Use pressed', String(used)); await t.clickText('^Done$', { optional: true }); await sleep(800); } catch (e) { info(ctx, 'step 3 heater', 'harness: ' + e.message.slice(0, 160)); }
    const v3 = await verdictOf(t); info(ctx, 'after heater: Habitat verdict', v3); info(ctx, 'after heater: header', await headerLine(t));
    await hab(t, ctx, '3-after-heater'); await t.key('Escape'); await sleep(500);
    // step 4: Discover with the tank held
    await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(600);
    await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(800); await t.shot(join(ctx.out, '06-discover-held.jpg'));
    const dtext = flat(await G.discoverText(t)); dump(ctx, 'discover-held.txt', dtext);
    info(ctx, 'Discover (tank held, setup complete): text', dtext.slice(0, 900));
    const nofit = /No design fits/i.test(dtext);
    info(ctx, 'Discover outcome', nofit ? 'No design fits (reasons remain)' : 'setups offered');
    if (nofit) {
      const card = await t.ev(`(() => { const root = document.querySelector('.discover'); return { lis: [...root.querySelectorAll('li')].map(l => l.innerText.replace(/\\n/g, ' ').trim()), text: root.innerText }; })()`); dump(ctx, 'discover-reasons.json', card);
      const mentionsCurrent = /You kept/i.test(card.text), nonBetta = card.lis.filter(x => /Neon|Ember|Celestial|Dwarf gourami|Rasbora|danio/i.test(x));
      info(ctx, 'reason lines naming species that are NOT in the current design (candidates)', JSON.stringify(nonBetta.map(x => x.slice(0, 90))));
      info(ctx, 'does the card label which lines are about the current design vs rejected alternatives', `"You kept:" header present: ${mentionsCurrent}; candidate-species lines present: ${nonBetta.length}; a heading separating them: ${/rejected|alternatives we tried|candidates/i.test(card.text)}`);
    }
    info(ctx, 'Verdict sequence (Habitat pill)', `0 planned: ${v0} | 1 filter: ${v1} | 2 lid: ${v2} | 3 heater: ${v3}`);
    check(ctx, 'after filter, lid and heater steps the Habitat verdict no longer reads Problem', !/Problem/.test(v3), `lid link used: ${lidOk}; final ${v3}`);
    info(ctx, 'console', JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: 'harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 400) }); } finally { b.close(); }
}
