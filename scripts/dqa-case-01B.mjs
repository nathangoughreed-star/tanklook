// DQA-01B growth preview boundaries (gh#10 comment 7505342043). Save, Share and Download each: Cancel stays in the preview, Discard restores the
// committed design, Keep commits what was shown; payloads (library copy, downloaded file, share link opened in a second profile) are compared.
import { join, resolve } from 'node:path';
import zlib from 'node:zlib';
import { readdirSync, statSync, copyFileSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { sleep } = F;

const libEntry = st => { const id = st['tanklook.libCurrent']; const raw = id && st['tanklook.lib.' + id]; try { return raw ? JSON.parse(raw) : null; } catch { return null; } };
const autoOf = st => { try { return JSON.parse(st['tanklook.scene']); } catch { return null; } };
const plantsSig = s => JSON.stringify((s?.tanks?.[s.active ?? 0]?.items ?? []).filter(i => i.kind === 'plant').map(i => [i.uid, i.variant, i.growth, i.size, i.scale, i.h, i.age, i.t].filter(x => x !== undefined)));

async function enterPreview(t, frac) {
  if (!await t.ev(`!!document.querySelector('input[type=range][aria-label=Time]')`)) { await t.clickText('^Plants$'); await sleep(1200); }
  await F.clickSliderAt(t, 'Time', frac); await sleep(900);
  return await t.text();
}
const hasAsk = t => t.ev(`!!document.querySelector('[aria-label="Keep this growth?"]')`);
const timeText = t => t.ev(`(document.querySelector('input[type=range][aria-label=Time]')||{}).value`);
/** a download that may or may not happen: returns path or null */
async function tryDownload(t, dir, saveTo, ms = 4000) {
  const before = Date.now() - 50; await F.fileMenu(t, '^Download$'); return { before, wait: async () => {
    for (let i = 0; i < ms / 250; i++) { await sleep(250); const f = readdirSync(dir).filter(x => !x.endsWith('.crdownload') && statSync(join(dir, x)).mtimeMs >= before)[0]; if (f) { await sleep(300); copyFileSync(join(dir, f), saveTo); return saveTo; } } return null; } };
}

export async function run01B(ctx) {
  const b = await F.newBrowser('01b-p1', ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, 'A');
    await header(ctx, b, t);
    await F.grantClipboard(b, new URL(ctx.url).origin);
    // fixture: saved planted tank
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
    await F.addPlant(t, 'Cryptocoryne'); await F.addPlant(t, 'Amazon sword'); await F.addPlant(t, 'Java fern'); await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8');
    await F.rename(t, 'QA-DQA01B'); await t.clickText('^Save$'); await sleep(1500);
    const c0p = await F.downloadScene(t, dl, join(ctx.out, 'design-0-committed.json')); const c0 = F.sceneJson(c0p);
    let st = await t.storage(); const lib0 = libEntry(st);
    info(ctx, 'fixture saved', `plants ${plantsSig(c0).length} chars; library copy present ${!!lib0}; ids ${Object.keys(st).filter(k => k.startsWith('tanklook.lib.')).length}`);
    // ---- preview
    const txt = await enterPreview(t, 0.6);
    await t.shot(join(ctx.out, '01-preview-open.jpg'));
    const hint = await t.ev(`(document.querySelector('.hint[role=status]')||{}).innerText||''`);
    info(ctx, 'preview open', `Time=${await timeText(t)}; ask card shown=${await hasAsk(t)}; hint="${hint.slice(0, 100)}"`);
    st = await t.storage();
    check(ctx, 'while the preview is open the autosave still holds the committed design', F.designKey(autoOf(st)) === F.designKey(c0), F.diffPaths(c0, autoOf(st)).join('; '));
    await t.clickText('^Save$'); await sleep(900);
    const q = await F.dialogText(t); info(ctx, 'Save with preview open: dialog', q.replace(/\n+/g, ' | ')); await t.shot(join(ctx.out, '02-save-dialog.jpg'));
    check(ctx, 'dialog text has the verb typo "savess" (observed copy defect, not a QA-list item)', /savess/.test(q), 'copy: `${verb}s` with verb = "saves"');
    await F.answerDialog(t, '^Cancel$');
    // ---- 1. Cancel on Save / Share / Download
    const same = async (label, base) => { const s = await t.storage(); const a = autoOf(s), l = libEntry(s); return check(ctx, label, F.designKey(a) === F.designKey(base) && F.designKey(l) === F.designKey(base), `auto diff: ${F.diffPaths(base, a).join('; ')} | lib diff: ${F.diffPaths(base, l).join('; ')}`); };
    check(ctx, 'Save > Cancel: still in the preview (Time 60, Keep/Discard card shown)', (await timeText(t)) === '60' && await hasAsk(t));
    await same('Save > Cancel: saved copy and autosave unchanged (committed design)', c0);
    await F.fileMenu(t, '^Share link'); await sleep(800); const qs = await F.dialogText(t); info(ctx, 'Share with preview open: dialog', qs.replace(/\n+/g, ' | '));
    await F.answerDialog(t, '^Cancel$'); check(ctx, 'Share > Cancel: still in the preview', (await timeText(t)) === '60' && await hasAsk(t));
    const dc = await tryDownload(t, dl, join(ctx.out, 'x-cancel-download.json')); await sleep(800); const qd = await F.dialogText(t); info(ctx, 'Download with preview open: dialog', qd.replace(/\n+/g, ' | '));
    await F.answerDialog(t, '^Cancel$'); const fileC = await dc.wait();
    check(ctx, 'Download > Cancel: no file produced', fileC === null, String(fileC)); check(ctx, 'Download > Cancel: still in the preview', (await timeText(t)) === '60' && await hasAsk(t));
    await t.shot(join(ctx.out, '03-after-three-cancels.jpg'));
    // ---- 2. Discard on Save
    await t.clickText('^Save$'); await sleep(700); await F.answerDialog(t, '^Discard$'); await sleep(1200);
    const toast2 = await t.ev(`(document.querySelector('.toast,[role=status]')||{}).innerText||''`); info(ctx, 'Save > Discard toast', toast2);
    check(ctx, 'Save > Discard: preview closed', !(await hasAsk(t)) && (await timeText(t)) === '0', `Time=${await timeText(t)}`);
    const d2 = F.sceneJson(await F.downloadScene(t, dl, join(ctx.out, 'design-1-after-discard.json')));
    check(ctx, 'Save > Discard: design is the committed (pre-preview) design', F.designKey(d2) === F.designKey(c0), F.diffPaths(c0, d2).join('; '));
    await same('Save > Discard: saved copy equals committed design', c0);
    // ---- 3. Keep on Save
    await enterPreview(t, 0.6); await t.clickText('^Save$'); await sleep(700); await F.answerDialog(t, '^Keep$'); await sleep(1500);
    const toast3 = await t.ev(`(document.querySelector('.toast,[role=status]')||{}).innerText||''`); info(ctx, 'Save > Keep toast', toast3);
    const g1p = await F.downloadScene(t, dl, join(ctx.out, 'design-2-after-keep.json')); const g1 = F.sceneJson(g1p);
    const grownDiff = F.diffPaths(c0, g1, 40);
    info(ctx, 'Keep: what changed in the design vs committed', `${grownDiff.length} paths; first: ${grownDiff.slice(0, 4).join(' | ')}`);
    check(ctx, 'Save > Keep: design now differs from the committed one (the grown tank was committed)', grownDiff.length > 0);
    await same('Save > Keep: saved copy and autosave equal the grown design', g1);
    await t.shot(join(ctx.out, '04-after-keep.jpg'));
    // ---- 4. Share: Discard then Keep; payload decoded from the clipboard link
    const readLink = async () => { const l = await t.ev(`navigator.clipboard.readText().catch(e => 'ERR ' + e.message)`); return l; };
    const decode = link => { const body = link.slice(link.indexOf('#tank=') + 6).replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(zlib.inflateSync(Buffer.from(body, 'base64')).toString('utf8')); };
    await enterPreview(t, 0.3); await F.fileMenu(t, '^Share link'); await sleep(700); await F.answerDialog(t, '^Discard$'); await sleep(1500);
    const L1 = await readLink(); const p1 = decode(L1); dump(ctx, 'share-discard-payload.json', p1);
    check(ctx, 'Share > Discard: link payload is the committed (pre-preview) design', F.designKey(p1) === F.designKey(g1), F.diffPaths(g1, p1).join('; '));
    await enterPreview(t, 0.3); await F.fileMenu(t, '^Share link'); await sleep(700); await F.answerDialog(t, '^Keep$'); await sleep(1500);
    const L2 = await readLink(); const p2 = decode(L2); dump(ctx, 'share-keep-payload.json', p2);
    const g2 = F.sceneJson(await F.downloadScene(t, dl, join(ctx.out, 'design-3-after-share-keep.json')));
    check(ctx, 'Share > Keep: link payload equals the design committed by Keep', F.designKey(p2) === F.designKey(g2), F.diffPaths(g2, p2).join('; '));
    check(ctx, 'Share > Keep: committed design differs from the earlier one (growth kept)', F.designKey(g2) !== F.designKey(g1));
    // ---- 5. Download: Discard then Keep
    await enterPreview(t, 0.3); const dd = await tryDownload(t, dl, join(ctx.out, 'design-4-download-discard.json')); await sleep(800); await F.answerDialog(t, '^Discard$'); const fD = await dd.wait();
    check(ctx, 'Download > Discard: file is the committed design', !!fD && F.designKey(F.sceneJson(fD)) === F.designKey(g2), fD ? F.diffPaths(g2, F.sceneJson(fD)).join('; ') : 'no file');
    await enterPreview(t, 0.3); const dk = await tryDownload(t, dl, join(ctx.out, 'design-5-download-keep.json')); await sleep(800); await F.answerDialog(t, '^Keep$'); const fK = await dk.wait();
    const g3 = fK ? F.sceneJson(fK) : null;
    check(ctx, 'Download > Keep: file is the grown design (differs from committed)', !!g3 && F.designKey(g3) !== F.designKey(g2));
    const g3b = F.sceneJson(await F.downloadScene(t, dl, join(ctx.out, 'design-6-after-download-keep.json')));
    check(ctx, 'Download > Keep: the design after Keep equals the file that was downloaded', !!g3 && F.designKey(g3b) === F.designKey(g3), g3 ? F.diffPaths(g3, g3b).join('; ') : '');
    // ---- 6. Reload with an unresolved preview
    await enterPreview(t, 0.7); await t.shot(join(ctx.out, '05-unresolved-preview.jpg'));
    await t.goto(ctx.url); await sleep(1500);
    const g4 = F.sceneJson(await F.downloadScene(t, dl, join(ctx.out, 'design-7-after-reload-unresolved.json')));
    check(ctx, 'Reload with unresolved preview: the committed (pre-preview) design returns', F.designKey(g4) === F.designKey(g3b), F.diffPaths(g3b, g4).join('; '));
    st = await t.storage(); check(ctx, 'Reload with unresolved preview: autosave holds the committed design', F.designKey(autoOf(st)) === F.designKey(g3b));
    await t.shot(join(ctx.out, '06-after-reload.jpg'));
    dump(ctx, 'console-A.json', F.quietConsole(t)); info(ctx, 'console errors/warnings (WebGL shader noise filtered)', JSON.stringify(F.quietConsole(t)));
  } finally { b.close(); }
}
