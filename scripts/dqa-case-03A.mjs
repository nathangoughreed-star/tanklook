// DQA-03A QA-003 deployed acceptance (research/chatgpt/QA4-QA-003-library-race-2026-12-08.md retest steps): one fresh profile, two tabs, distinct names, Save near-simultaneously;
// reload; File > Open > Saved tanks must LIST every name (read from the Open dialog, not only the raw index); payload keys equal list length; Open + Download of listed tanks;
// delete in tab 1 then reload tab 2 (stays gone, payload absent); a hand-corrupted tanklook.lib.* value must not break the list and must remain.
// Rounds 1-4 use QA4's method (each tab's own page timer clicks the real Save button at one wall-clock instant); rounds 5-8 press Save in both tabs with concurrent real CDP mouse events.
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import * as G from './dqa-flow2.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const flat = s => String(s ?? '').split(String.fromCharCode(10)).join(' / ').replace(/\s+/g, ' ');
const LIB = 'tanklook.library', PAY = 'tanklook.lib.';
const rawState = async t => { const st = await t.storage(); let idx = []; try { idx = JSON.parse(st[LIB] ?? '[]'); } catch { idx = ['(unparseable)']; } return { idx: idx.map(e => e.name ?? e), payloads: Object.keys(st).filter(k => k.startsWith(PAY)).map(k => { try { return JSON.parse(st[k]).name ?? '?'; } catch { return '(corrupt) ' + k; } }), st }; };
const listed = async t => { for (let i = 0; i < 3; i++) { try { await F.fileMenu(t, '^Open'); break; } catch (e) { const nb = (await t.ev(`(document.querySelector('.savebar')||{}).innerText||''`)).split(String.fromCharCode(10)).join(' | '); console.log('open-menu retry', i, nb.slice(0, 120), (await t.buttons()).length); await t.key('Escape'); await sleep(1500); if (i === 2) throw e; } } await sleep(900); await t.clickText('Saved tanks', { optional: true }); await sleep(700); const names = await t.ev(`[...document.querySelectorAll('.libopen')].map(e => (e.innerText.split(String.fromCharCode(10)).map(x => x.trim()).find(x => /^QA-/.test(x)) || e.innerText.split(String.fromCharCode(10))[0].trim()))`); const head = flat(await F.dialogText(t)).slice(0, 80); return { names, head }; };
const closeDlg = async t => { await t.key('Escape'); await sleep(500); };

export async function run03A(ctx) {
  const b = await F.newBrowser('03a', ctx.out), dl = b.downloadDir;
  try {
    const ta = await F.openApp(b, ctx.url, 'A'); await header(ctx, b, ta); const tb = await F.openApp(b, ctx.url, 'B');
    await F.blankFresh(ta); await F.blankFresh(tb);
    const want = []; const msgs = [];
    const sched = at => `(() => { const btn = [...document.querySelectorAll('button')].find(x => /^Save$/.test(x.innerText.trim())); setTimeout(() => btn.click(), ${at} - Date.now()); return !!btn; })()`;
    const toast = t => t.ev(`document.body.innerText.match(/Saved [^\\n]*saved\\)/)?.[0] ?? null`);
    for (let r = 1; r <= 8; r++) {
      const na = `QA-A${r}`, nb = `QA-B${r}`; want.push(na, nb);
      await ta.front(); await F.rename(ta, na); await tb.front(); await F.rename(tb, nb);
      if (r <= 4) { const at = Date.now() + 1500; await Promise.all([ta.ev(sched(at)), tb.ev(sched(at))]); await sleep(2500); }
      else {
        const pa = await ta.locate('button', '^Save$'), pb = await tb.locate('button', '^Save$');
        await Promise.all([ta.mouse(pa.x, pa.y), tb.mouse(pb.x, pb.y)]); await sleep(2500);
      }
      msgs.push({ round: r, method: r <= 4 ? 'page-timer DOM click (QA4 method)' : 'concurrent real mouse events', A: await toast(ta), B: await toast(tb) });
    }
    dump(ctx, 'save-messages.json', msgs);
    const raw = await rawState(ta); dump(ctx, 'raw-after-rounds.json', { index: raw.idx, payloads: raw.payloads });
    info(ctx, 'raw storage right after the 8 rounds (before any reload)', `index ${raw.idx.length} entries; payload keys ${raw.payloads.length}`);
    info(ctx, 'index missing right after the rounds (raw, informational: QA4 found the race narrowed, not closed)', JSON.stringify(want.filter(n => !raw.idx.includes(n))));
    // reload as a user would and read the Open > Saved list
    await ta.goto(ctx.url); await sleep(2000);
    const L1 = await listed(ta); await ta.shot(join(ctx.out, '01-open-saved-list.jpg')); dump(ctx, 'open-dialog-names.json', L1);
    const missing = want.filter(n => !L1.names.includes(n));
    check(ctx, 'QA-003: after reload the Open > Saved tanks dialog lists all 16 saved names (8 rounds x 2 tabs)', missing.length === 0, `dialog shows ${L1.names.length}; header "${L1.head}"; missing ${JSON.stringify(missing)}`);
    const raw2 = await rawState(ta);
    check(ctx, 'QA-003: stored payload keys equal the dialog list length (no orphan left unlisted)', raw2.payloads.length === L1.names.length, `payload keys ${raw2.payloads.length}; listed ${L1.names.length}`);
    check(ctx, 'QA-003: raw index after the first listing contains all 16 (repair wrote it back)', want.every(n => raw2.idx.includes(n)), JSON.stringify(want.filter(n => !raw2.idx.includes(n))));
    // open + export a spread of entries
    await closeDlg(ta);
    for (const nm of ['QA-A1', 'QA-B1', 'QA-B4', 'QA-B8']) {
      try {
        await F.fileMenu(ta, '^Open'); await sleep(800); await ta.clickText('Saved tanks', { optional: true }); await sleep(500);
        await ta.click('.libopen', nm + '(?!\\d)'); await sleep(1800); await ta.clickText('^Replace$', { optional: true }); await sleep(900);
        const head = flat(await ta.text()).slice(0, 80); const p = await F.downloadScene(ta, dl, join(ctx.out, `export-${nm}.json`)); const s = F.sceneJson(p);
        check(ctx, `QA-003: ${nm} opens from the Saved list and its export carries that name`, s.name === nm && /QA-/.test(head), `header "${head.slice(0, 50)}"; export name ${s.name}`);
      } catch (e) { ctx.results.push({ step: `open/export ${nm}`, verdict: 'BLOCKED', note: String(e.message).slice(0, 200) }); }
    }
    // delete in tab 1, reload tab 2
    await F.fileMenu(ta, '^Open'); await sleep(800); await ta.clickText('Saved tanks', { optional: true }); await sleep(500);
    const delOk = await ta.clickWithin('QA-A2', '^Delete$', { optional: true }); await sleep(900); await ta.clickText('^Delete for good$', { optional: true }); await sleep(900);
    info(ctx, 'delete QA-A2 in tab 1 (Delete pressed, any confirm answered)', String(delOk) + ' :: ' + flat(await F.dialogText(ta)).slice(0, 160));
    await closeDlg(ta); await tb.front(); await tb.goto(ctx.url); await sleep(2000);
    const L2 = await listed(tb); await tb.shot(join(ctx.out, '02-tab2-after-delete.jpg'));
    const rawB = await rawState(tb);
    check(ctx, 'QA-003: a tank deleted in tab 1 stays gone after tab 2 reloads (not listed, payload absent)', !L2.names.includes('QA-A2') && !rawB.payloads.includes('QA-A2'), `listed ${L2.names.length}; payload names include QA-A2: ${rawB.payloads.includes('QA-A2')}`);
    check(ctx, 'QA-003: the other 15 are still listed', want.filter(n => n !== 'QA-A2').every(n => L2.names.includes(n)), JSON.stringify(want.filter(n => n !== 'QA-A2' && !L2.names.includes(n))));
    await closeDlg(tb);
    // corrupted payload: injected by hand through the page (labelled), must not break the list; value must remain
    const CORRUPT = '{"version":3,"tanks":[{"broken":';
    await tb.ev(`localStorage.setItem('${PAY}qa12corrupt', ${JSON.stringify(CORRUPT)})`); await tb.goto(ctx.url); await sleep(2000);
    const L3 = await listed(tb); await tb.shot(join(ctx.out, '03-with-corrupt-payload.jpg')); const rawC = await rawState(tb);
    check(ctx, 'QA-003: with a hand-corrupted tanklook.lib.* value the Saved list still opens and shows the 15 good tanks', L3.names.length >= 15 && L3.names.includes('QA-B8'), `listed ${L3.names.length}`);
    check(ctx, 'QA-003: the corrupt value is kept untouched (nothing deleted)', rawC.st[PAY + 'qa12corrupt'] === CORRUPT, rawC.st[PAY + 'qa12corrupt'] === CORRUPT ? 'identical' : 'changed or removed');
    info(ctx, 'corrupt entry shown in the list?', JSON.stringify(L3.names.filter(n => !/^QA-[AB]\d$/.test(n))));
    info(ctx, 'console (tab A / tab B)', JSON.stringify([F.quietConsole(ta), F.quietConsole(tb)]));
  } catch (e) { ctx.results.push({ step: 'harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 400) }); } finally { b.close(); }
}
