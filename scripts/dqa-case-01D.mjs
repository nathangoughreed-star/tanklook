// DQA-01D controlled storage failure / recovery (gh#10 comment 7505342043). ALL FAULT-INJECTED: a script added with Page.addScriptToEvaluateOnNewDocument
// wraps Storage.prototype.setItem and throws QuotaExceededError ONLY for the keys named in window.name flags / window.__qaFail; production source is untouched.
//   D1  autosave setItem fails -> edit: never Saved, Download has the edit; fault removed -> retry recovers
//   D2  malformed prior autosave, quarantine works -> original bytes kept under the unreadable key until an explicit replacement
//   D3  malformed prior autosave, quarantine also fails ("held") -> nothing is written over it; Download / Replace it
//   D4  QA-001 baseline: conflict recovery copy "Open them" while autosave writes fail -> is the recovered copy lost on close?
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { BUILD_WATCH } from './dqa-lib.mjs';
import * as F from './dqa-flow.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { sleep } = F;
const SLOT = 'tanklook.scene', OTHER = 'tanklook.scene.other-tab', UNREAD = 'tanklook.scene.unreadable';
export const FAULT = `(() => { const orig = Storage.prototype.setItem; const f = window.__qaFail = { main: /fail-main/.test(window.name), unreadable: /fail-unreadable/.test(window.name) };
  Storage.prototype.setItem = function (k, v) { if ((k === '${SLOT}' && f.main) || (k === '${UNREAD}' && f.unreadable)) { f.hits = (f.hits || 0) + 1; throw new DOMException('QuotaExceededError (injected by QA3)', 'QuotaExceededError'); } return orig.call(this, k, v); }; })()`;
const noticeOf = t => t.ev(`(document.querySelector('.savebar')||{}).innerText||''`);
const dotOf = t => t.ev(`(() => { const d = document.querySelector('.proj .dot'); return d ? { off: d.classList.contains('off'), title: d.title } : null })()`);
const variantsOf = raw => { try { const s = JSON.parse(raw); return (s.tanks?.[s.active ?? 0]?.items ?? []).map(i => i.variant).sort().join(','); } catch { return raw == null ? '(none)' : '(unparseable)'; } };
const setFault = (t, k, v) => t.ev(`window.__qaFail.${k} = ${v}`);
const open = async (b, ctx, label = 'A') => { const t = await b.tab('about:blank', { label, inject: [BUILD_WATCH, FAULT] }); await t.goto(ctx.url); return t; };

export async function run01D(ctx) {
  const BAD = '{"version":3,"tanks":[{"broken":';
  // ---------------- D1
  { const b = await F.newBrowser('01d-d1', ctx.out);
    try {
      const t = await open(b, ctx.url ? ctx : ctx); await header(ctx, b, t, 'none (fault injected via CDP script, labeled)');
      await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.rename(t, 'QA-DQA01D'); await sleep(1500);
      const s0 = (await t.storage())[SLOT]; info(ctx, 'D1 baseline (no fault): autosave present', `${s0 ? s0.length : 0} chars; dot ${JSON.stringify(await dotOf(t))}`);
      await setFault(t, 'main', true);
      await F.addPlant(t, 'Cryptocoryne'); await sleep(2000);
      const n = await noticeOf(t), d = await dotOf(t), s1 = (await t.storage())[SLOT];
      await t.shot(join(ctx.out, 'd1-failing.jpg'));
      info(ctx, 'D1 injected: notice after an edit with autosave failing', n.replace(/\n+/g, ' | '));
      check(ctx, 'D1: status never says Saved (dot off + Not saved notice)', !!d?.off && /Not saved/.test(n), `dot ${JSON.stringify(d)}`);
      check(ctx, 'D1: autosave slot still holds the earlier design (no plant)', s1 === s0 && !/crypt/.test(variantsOf(s1)), variantsOf(s1));
      info(ctx, 'D1: injected failure hits', String(await t.ev('window.__qaFail.hits')));
      // the notice's Download
      const before = Date.now() - 50; await t.click('.savebar button', '^Download$'); await sleep(1500);
      const fs = (await import('node:fs')).readdirSync(b.downloadDir).filter(x => !x.endsWith('.crdownload'));
      const file = fs.map(x => join(b.downloadDir, x)).sort().at(-1);
      const dj = file ? F.sceneJson(file) : null; if (dj) dump(ctx, 'd1-notice-download.json', dj);
      check(ctx, 'D1: the notice Download file contains the unsaved edit (plant)', !!dj && /crypt/.test(variantsOf(JSON.stringify(dj))), dj ? variantsOf(JSON.stringify(dj)) : 'no file');
      // Save button (library copy writes other keys): what does the UI say?
      await t.clickText('^Save$'); await sleep(1500);
      info(ctx, 'D1: header Save while autosave key fails: status afterwards', `notice "${(await noticeOf(t)).replace(/\n+/g, ' | ').slice(0, 90)}" dot ${JSON.stringify(await dotOf(t))}; toast "${(await t.ev(`(document.querySelector('.toast:not(.savebar)')||{}).innerText||''`)).slice(0, 100)}"`);
      // remove the fault; no edit: does it recover by itself?
      await setFault(t, 'main', false); await sleep(2500);
      info(ctx, 'D1: fault removed, no new edit, after 2.5 s', `notice "${(await noticeOf(t)).replace(/\n+/g, ' | ').slice(0, 70)}"; dot ${JSON.stringify(await dotOf(t))}`);
      await F.addPlant(t, 'Anubias'); await sleep(2000);
      const s2 = (await t.storage())[SLOT], n2 = await noticeOf(t), d2 = await dotOf(t);
      await t.shot(join(ctx.out, 'd1-recovered.jpg'));
      check(ctx, 'D1: after the fault is removed and the next edit, the slot holds both plants and the status is truthful', /crypt/.test(variantsOf(s2)) && /anubias/.test(variantsOf(s2)) && !d2?.off && !/Not saved/.test(n2), `${variantsOf(s2)}; dot ${JSON.stringify(d2)}; notice "${n2.slice(0, 60)}"`);
      info(ctx, 'D1 console', JSON.stringify(F.quietConsole(t)));
    } finally { b.close(); } }
  // ---------------- D2
  { const b = await F.newBrowser('01d-d2', ctx.out);
    try {
      const t = await open(b, ctx); await t.ev(`localStorage.setItem('${SLOT}', ${JSON.stringify(BAD)})`); await t.goto(ctx.url); await sleep(1500);
      const st = await t.storage(), n = await noticeOf(t);
      await t.shot(join(ctx.out, 'd2-malformed-boot.jpg'));
      info(ctx, 'D2 injected (malformed autosave seeded): notice at boot', n.replace(/\n+/g, ' | '));
      check(ctx, 'D2: original bytes are kept under the unreadable key', st[UNREAD] === BAD, `unreadable key ${st[UNREAD] ? st[UNREAD].length + ' chars' : 'absent'}`);
      await t.click('.savebar button', 'Download the copy'); await sleep(1500);
      const fs = (await import('node:fs')).readdirSync(b.downloadDir).filter(x => !x.endsWith('.crdownload')); const file = fs.map(x => join(b.downloadDir, x)).sort().at(-1);
      check(ctx, 'D2: "Download the copy" file is byte-identical to the original malformed autosave', !!file && readFileSync(file, 'utf8') === BAD, file ? `${readFileSync(file, 'utf8').length} chars` : 'no file');
      await F.addPlant(t, 'Cryptocoryne'); await sleep(2000);
      const st2 = await t.storage();
      check(ctx, 'D2: a real edit then writes a readable design (parses, holds the added plant) to the slot while the original stays under the unreadable key', st2[SLOT] !== BAD && /crypt/.test(variantsOf(st2[SLOT])) && st2[UNREAD] === BAD, `slot ${st2[SLOT] ? st2[SLOT].length : 0} chars; unreadable intact ${st2[UNREAD] === BAD}`);
      await t.shot(join(ctx.out, 'd2-after-edit.jpg'));
    } finally { b.close(); } }
  // ---------------- D3
  for (const how of ['download', 'replace']) {
    const b = await F.newBrowser(`01d-d3${how}`, ctx.out);
    try {
      const t = await open(b, ctx); await t.ev(`localStorage.setItem('${SLOT}', ${JSON.stringify(BAD)}); window.name = 'fail-unreadable'`); await t.goto(ctx.url); await sleep(1500);
      const st = await t.storage(), n = await noticeOf(t);
      info(ctx, `D3-${how} injected (malformed + quarantine write fails): notice`, n.replace(/\n+/g, ' | ')); await t.shot(join(ctx.out, `d3-${how}-boot.jpg`));
      check(ctx, `D3-${how}: slot is held (original bytes untouched, no unreadable copy)`, st[SLOT] === BAD && !st[UNREAD]);
      await F.addPlant(t, 'Cryptocoryne'); await sleep(2000);
      const st2 = await t.storage(); const n2 = await noticeOf(t);
      check(ctx, `D3-${how}: after an edit nothing has overwritten the original bytes`, st2[SLOT] === BAD, `slot ${st2[SLOT]?.length} chars`);
      info(ctx, `D3-${how}: notice after edit`, n2.replace(/\n+/g, ' | ').slice(0, 160));
      if (how === 'download') {
        await t.click('.savebar button', 'Download the earlier save'); await sleep(1500);
        const fs = (await import('node:fs')).readdirSync(b.downloadDir).filter(x => !x.endsWith('.crdownload')); const file = fs.map(x => join(b.downloadDir, x)).sort().at(-1);
        check(ctx, 'D3-download: the earlier save downloaded byte-identical', !!file && readFileSync(file, 'utf8') === BAD);
        await sleep(1500); const st3 = await t.storage(); info(ctx, 'D3-download: after Download (which releases the hold) the slot', st3[SLOT] === BAD ? 'still the original' : `replaced by a ${st3[SLOT]?.length}-char design (original is in the downloaded file)`);
      } else {
        await t.click('.savebar button', '^Replace it$'); await sleep(2000);
        const st3 = await t.storage(); check(ctx, 'D3-replace: Replace it (explicit) then writes the current design over the original', st3[SLOT] !== BAD && !!st3[SLOT], `slot ${st3[SLOT]?.length} chars`);
        info(ctx, 'D3-replace: notice after Replace it', (await noticeOf(t)).replace(/\n+/g, ' | ') || '(none)');
      }
    } finally { b.close(); } }
  // ---------------- D4 (QA-001 baseline)
  { const b = await F.newBrowser('01d-d4', ctx.out);
    try {
      const A = await open(b, ctx, 'A');
      await F.blankFresh(A); await F.pickTank(A, '20 long', 'Marineland Standard Rectangular 20 long'); await F.addPlant(A, 'Cryptocoryne'); await F.rename(A, 'QA-DQA01D4'); await sleep(1500);
      const B = await open(b, ctx, 'B'); await sleep(1000);
      await A.front(); await F.addRock(A, '^River stone'); await sleep(1500);          // A saves first
      await B.front(); await F.addPlant(B, 'Anubias'); await sleep(1500);              // B edits on the old baseline: conflict, paused
      const stB = await noticeOf(B); info(ctx, 'D4 B notice (conflict)', stB.replace(/\n+/g, ' | ').slice(0, 120));
      await B.close(); await sleep(600);
      const s1 = await A.storage();
      check(ctx, 'D4 setup: B\'s edit sits under the other-tab recovery key', !!s1[OTHER] && /anubias/.test(variantsOf(s1[OTHER])), s1[OTHER] ? variantsOf(s1[OTHER]) : 'none');
      const mainA = s1[SLOT];
      await A.close(); await sleep(300);
      // tab C boots: the recovery notice. Then autosave writes begin to fail (storage full), then the person presses Open them.
      const C = await open(b, ctx, 'C'); await sleep(1500);
      const nC = await noticeOf(C); info(ctx, 'D4 C notice at boot', nC.replace(/\n+/g, ' | ').slice(0, 160)); await C.shot(join(ctx.out, 'd4-C-recovery-notice.jpg'));
      await setFault(C, 'main', true);
      await C.click('.savebar button', '^Open them$'); await sleep(2500);
      const s2 = await C.storage(), nC2 = await noticeOf(C), dC = await dotOf(C);
      await C.shot(join(ctx.out, 'd4-C-after-open-them-failing.jpg'));
      info(ctx, 'D4 (injected failing autosave) after Open them: notice / dot', `"${nC2.replace(/\n+/g, ' | ').slice(0, 110)}" ${JSON.stringify(dC)}`);
      info(ctx, 'D4: storage after Open them with failing writes', `slot unchanged=${s2[SLOT] === mainA}; recovery key ${s2[OTHER] ? 'PRESENT' : 'ABSENT'}`);
      // Download now: does it have the recovered edits?
      await C.click('.savebar button', '^Download$').catch(() => {}); await sleep(1500);
      const fs = (await import('node:fs')).readdirSync(b.downloadDir).filter(x => !x.endsWith('.crdownload')); const file = fs.map(x => join(b.downloadDir, x)).sort().at(-1);
      const dj = file ? F.sceneJson(file) : null; if (dj) dump(ctx, 'd4-C-download.json', dj);
      check(ctx, 'D4: Download in the failing tab contains the recovered edits (Anubias)', !!dj && /anubias/.test(variantsOf(JSON.stringify(dj))), dj ? variantsOf(JSON.stringify(dj)) : 'no file');
      await C.close(); await sleep(600);
      const D = await open(b, ctx, 'D'); await sleep(1500); const sD = await D.storage(), nD = await noticeOf(D);
      await D.shot(join(ctx.out, 'd4-D-reopened.jpg'));
      info(ctx, 'D4 reopen after C closed: notice / recovery key / slot', `"${nD.replace(/\n+/g, ' | ').slice(0, 100)}" / ${sD[OTHER] ? 'present' : 'ABSENT'} / slot items ${variantsOf(sD[SLOT])}`);
      const lost = !sD[OTHER] && !/anubias/.test(variantsOf(sD[SLOT]));
      check(ctx, 'D4 (QA-001): the recovered design is still recoverable after the failed save and a normal tab close', !lost, lost ? 'LOST: recovery key dropped by Open them, slot holds A\'s design only (QA-001 reproduced in a real browser, fault-injected)' : 'recoverable');
    } finally { b.close(); } }
}
