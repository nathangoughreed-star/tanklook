// QA-006 retest (QA comment 7536001556): fresh profile > From an animal I want > Betta > Plan a tank > Discover > Whole tank > Show me three setups with the tank kept.
// Expected: the "No design fits" card shows readable, distinct actions and separate guidance. Desktop + 390x844 + 768x1024 screenshots; keyboard focus check. Real clicks.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');

async function probe(t) {
  return t.ev(`(() => { const root = document.querySelector('.discover') || document.body; const card = root.querySelector('[class*=dq12],[class*=dfail],[class*=infeasible],[class*=conflict]') || root;
    const btns = [...card.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0).map(b => { const cs = getComputedStyle(b), r = b.getBoundingClientRect(); return { text: (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 90), w: Math.round(r.width), h: Math.round(r.height), fg: cs.color, bg: cs.backgroundColor, font: cs.fontSize }; });
    return { cardClass: card.className, cardText: card.innerText.slice(0, 1500), btns, hasFailCard: /No design fits/i.test(root.innerText), vwOverflow: document.documentElement.scrollWidth > innerWidth + 1 }; })()`);
}
const lum = c => { const m = (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

async function one(ctx, key, viewport) {
  const b = await F.newBrowser('05b-' + key, ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, key, { viewport }); if (key === 'desktop') await header(ctx, b, t);
    await sleep(1500); await t.click('button.door', 'animal'); await sleep(1500);
    await t.type('input[aria-label="Search animals"]', 'betta'); await sleep(1500); await t.clickWithin('Betta', '^Add'); await sleep(1000);
    await t.click('button', '^Plan a tank for these'); await sleep(3500);
    await G.openDiscover(t); await G.pickMode(t, '^Whole tank'); await sleep(600);
    info(ctx, `${key}: Discover Whole tank panel before run`, flat(await G.discoverText(t)).slice(0, 500));
    await t.clickText('^Show me three setups'); await G.waitIdle(t); await sleep(800);
    await t.shot(join(ctx.out, `${key}-1-no-fit.jpg`));
    const p = await probe(t); dump(ctx, `${key}-probe.json`, p);
    info(ctx, `${key}: card text (verbatim, first 700)`, flat(p.cardText).slice(0, 700));
    check(ctx, `${key}: the "No design fits" card appears for the kept betta tank`, p.hasFailCard, p.hasFailCard ? '' : 'card did not appear; panel: ' + flat(await G.discoverText(t)).slice(0, 200));
    if (p.hasFailCard) {
      const blank = p.btns.filter(x => !x.text);
      const low = p.btns.filter(x => x.text && contrast(x.fg, x.bg) < 3);
      check(ctx, `${key}: every action in the card has a readable label (none blank)`, blank.length === 0 && p.btns.length > 0, `${p.btns.length} buttons; blank ${blank.length}`);
      info(ctx, `${key}: button label vs own background contrast (WCAG ratio; transparent bg is not resolved)`, JSON.stringify(p.btns.slice(0, 12).map(x => [x.text.slice(0, 40), +contrast(x.fg, x.bg).toFixed(1), x.fg, x.bg])));
      check(ctx, `${key}: label/background contrast at least 3:1 for every card button`, low.length === 0, low.map(x => x.text.slice(0, 30) + ' ' + contrast(x.fg, x.bg).toFixed(1)).join('; '));
      const run = /\)[A-Z][a-z]+:/.test(p.cardText) || /\(change it yourself\)Relax/.test(p.cardText);
      check(ctx, `${key}: guidance not concatenated ("(change it yourself)Relax" runs absent)`, !run, run ? 'concatenation present in card text' : '');
      check(ctx, `${key}: no horizontal overflow`, !p.vwOverflow);
      await t.ev(`document.activeElement && document.activeElement.blur()`);
      const focused = [];
      for (let i = 0; i < 40 && focused.length < 3; i++) { await t.key('Tab', 'Tab'); const f = await t.ev(`(() => { const e = document.activeElement; if (!e || !e.closest('.discover')) return null; const cs = getComputedStyle(e); return { text: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 40), outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow.slice(0, 40) }; })()`); if (f && f.text) focused.push(f); }
      info(ctx, `${key}: keyboard focus targets inside Discover (first 3 by Tab)`, JSON.stringify(focused));
      check(ctx, `${key}: keyboard Tab reaches buttons inside Discover with a visible focus style`, focused.length > 0 && focused.some(f => !/none 0px/.test(f.outline) || f.shadow !== 'none'), JSON.stringify(focused[0] ?? null));
      const first = p.btns.find(x => /relax|allow|change|use|let/i.test(x.text));
      if (first && key === 'desktop') {
        info(ctx, 'desktop: clicking first recovery action', first.text);
        await t.click('.discover button', first.text.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); await G.waitIdle(t); await sleep(1000);
        await t.shot(join(ctx.out, 'desktop-2-after-action.jpg'));
        info(ctx, 'desktop: Discover text after the action', flat(await G.discoverText(t)).slice(0, 500));
      }
    }
    info(ctx, `${key}: console`, JSON.stringify(F.quietConsole(t)));
  } catch (e) { ctx.results.push({ step: `${key}: harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
}
export async function run05B(ctx) {
  const only = ctx.arg('only', ''); if (!only || only === 'desktop') await one(ctx, 'desktop', undefined);
  if (!only || only === '390') await one(ctx, '390x844', { w: 390, h: 844, mobile: true });
  if (!only || only === '768') await one(ctx, '768x1024', { w: 768, h: 1024, mobile: false });
}
