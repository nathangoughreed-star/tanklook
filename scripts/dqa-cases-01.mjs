// DQA-01 cases (gh#10 comment 7505342043): 01A normal persistence, 01B growth-preview boundaries, 01C concurrent tabs, 01D controlled storage failure.
import { join, resolve } from 'node:path';
import { writeFileSync, readFileSync } from 'node:fs';
import { Browser } from './dqa-lib.mjs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;

export const check = (ctx, step, cond, note = '') => { ctx.results.push({ step, verdict: cond ? 'PASS' : 'FAIL', note }); console.log(`${cond ? 'PASS' : 'FAIL'} ${step}${note ? ' :: ' + note : ''}`); return cond; };
export const blocked = (ctx, step, note) => { ctx.results.push({ step, verdict: 'BLOCKED', note }); console.log(`BLOCKED ${step} :: ${note}`); };
export const info = (ctx, step, note) => { ctx.results.push({ step, verdict: 'INFO', note }); console.log(`INFO ${step} :: ${note}`); };
export const dump = (ctx, rel, obj) => { const p = join(ctx.out, rel); F.writeJson(p, obj); return p; };
const bodyHas = async (t, re) => new RegExp(re, 'i').test(await t.text());

/** common record header */
export async function header(ctx, b, t, flags = 'none') {
  const build = await t.build();
  const rec = { batch: ctx.batch, test: ctx.id, executor: 'Claude (lane QA3)', sha: ctx.sha, served: build, deployment: ctx.mode, browser: await b.version(), viewport: t.viewport, flags, time: new Date().toISOString() };
  dump(ctx, 'record-header.json', rec); console.log('record', JSON.stringify(rec)); return rec;
}

/** the 01A starting fixture, through the UI only. Returns the facts of what was set. */
export async function build01A(t, ctx) {
  await F.blankFresh(t);
  await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
  await F.setFilterHeater(t);
  await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8');
  await F.addPlant(t, 'Cryptocoryne');
  await F.addRock(t, '^River stone', { keep: true });
  await F.lockTank(t);
  await F.costOpen(t);
  const cost0 = await t.text('[role=dialog],.drawer,aside,body');
  await F.setPrice(t, 'filter', '30');
  const cost1 = await t.ev(`(() => { const t = document.body.innerText; const i = t.toUpperCase().indexOf('TO SET UP'); return t.slice(i, i + 40).replace(/\\n/g, ' ') })()`);
  await F.costClose(t);
  return { cost1 };
}

export async function run01A(ctx) {
  const b = await F.newBrowser('01a-p1', ctx.out), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, ctx.url, 'A');
    await header(ctx, b, t);
    const fx = await build01A(t, ctx);
    await F.rename(t, 'QA-DQA01A');
    await t.shot(join(ctx.out, '01-built.jpg'));
    await t.clickText('^Save$'); await sleep(1500);
    const toast = await t.ev(`(document.querySelector('.toast,[role=status]')||{}).innerText||''`);
    info(ctx, 'Save toast', toast);
    await t.shot(join(ctx.out, '02-saved.jpg'));
    const st1 = await t.storage(); dump(ctx, 'storage-after-save.json', st1);
    check(ctx, 'Save toast says saved in this browser', /Saved .QA-DQA01A./.test(toast), toast);
    const d1 = await F.downloadScene(t, dl, join(ctx.out, 'design-1-after-save.json')); const s1 = F.sceneJson(d1); const g1 = F.digest(s1); dump(ctx, 'digest-1.json', g1);
    info(ctx, 'design digest after save', JSON.stringify({ fish: g1.fishBySpecies, items: g1.itemsByKind, locks: g1.locks && { objects: g1.locks.objects?.map(o => o.target), roster: g1.locks.roster }, prices: g1.prices }));
    check(ctx, 'export holds 8 neon tetra, plant and rock', g1.nFish === 8 && g1.nItems >= 2, JSON.stringify(g1.itemsByKind));
    // locks: tank + rock kept
    const lockTargets = (g1.locks?.objects ?? []).map(o => o.target);
    check(ctx, 'export has a tank lock', lockTargets.includes('tank'), JSON.stringify(lockTargets));
    check(ctx, 'export has a rock lock (uid)', lockTargets.some(x => x && x !== 'tank' && x !== 'substrate'), JSON.stringify(lockTargets));
    check(ctx, 'export has a price override for the filter', JSON.stringify(g1.prices ?? s1).includes('30'), JSON.stringify(g1.prices));
    blocked(ctx, 'Keep exact roster (school) through the UI', 'the production shell Animals panel has no Keep control for a species roster (lockRoster is only reached from src/ui/discover/keep.ts attachKeep, mounted by src/ui/panels.ts, which no module imports; Discover offers Keep only after applying a generated idea). Not forced.');
    // reload
    await t.goto(ctx.url); await sleep(1500);
    const reloaded = await t.text();
    await t.shot(join(ctx.out, '03-after-reload.jpg'));
    check(ctx, 'reload: project name is QA-DQA01A', /QA-DQA01A/.test(reloaded.slice(0, 200)), reloaded.slice(0, 120).replace(/\n/g, ' '));
    const d2 = await F.downloadScene(t, dl, join(ctx.out, 'design-2-after-reload.json')); const g2 = F.digest(F.sceneJson(d2)); dump(ctx, 'digest-2.json', g2);
    check(ctx, 'reload: design digest equals pre-reload (fish, items, positions, locks, prices)', JSON.stringify({ ...g1, name: 0 }) === JSON.stringify({ ...g2, name: 0 }), 'see digest-1/2.json');
    // open saved copy
    // move to a different (new, empty) project first so that opening the saved copy is a real replacement
    await F.fileMenu(t, '^New'); await sleep(1000); await t.shot(join(ctx.out, '03b-new-sheet.jpg'));
    const dq = await F.dialogText(t); console.log('dialogText:', dq.slice(0, 120));
    if (/Replace your project/.test(dq)) {
      info(ctx, 'OBSERVED: File > New right after Save + reload asks "Replace your project?" (says unsaved changes or locks)', dq.replace(/\n/g, ' | ').slice(0, 220));
      await t.shot(join(ctx.out, '03b2-replace-prompt-after-save.jpg')); await t.click('.dlg button', '^Replace$'); await sleep(1200);
    }
    if (await t.clickText('Blank tank', { optional: true })) { await t.clickText('^Freshwater'); await sleep(1500); }
    const dq2 = await F.dialogText(t);
    if (/Replace your project/.test(dq2)) {
      info(ctx, 'OBSERVED: Blank tank door right after Save + reload asks "Replace your project?" (says unsaved changes or locks)', dq2.replace(/\n/g, ' | ').slice(0, 220));
      await t.shot(join(ctx.out, '03b2-replace-prompt-after-save.jpg')); await t.click('.dlg button', '^Replace$'); await sleep(1500);
    }
    await t.shot(join(ctx.out, '03c-before-open.jpg'));
    await F.fileMenu(t, '^Open'); await sleep(800); await t.clickText('Saved tanks'); await sleep(500);
    await t.shot(join(ctx.out, '04-open-dialog.jpg'));
    const openText = await t.ev(`(document.querySelector('.dlg,[role=dialog],[role=alertdialog]')||{}).innerText||''`);
    info(ctx, 'Open dialog', openText.slice(0, 200).replace(/\n/g, ' | '));
    await t.click('.libopen', 'QA-DQA01A'); await sleep(1800);
    const q = await t.ev(`(document.querySelector('.dlg,[role=dialog],[role=alertdialog]')||{}).innerText||''`);
    if (/Replace your project/.test(q)) { info(ctx, 'Replace prompt on opening the saved copy', q.slice(0, 160)); await t.clickText('^Replace$'); await sleep(1500); }
    const d3 = await F.downloadScene(t, dl, join(ctx.out, 'design-3-opened-saved.json')); const g3 = F.digest(F.sceneJson(d3)); dump(ctx, 'digest-3.json', g3);
    check(ctx, 'opened saved copy equals saved design', JSON.stringify({ ...g1, name: 0 }) === JSON.stringify({ ...g3, name: 0 }), 'see digest-3.json');
    // undo / redo of a precise edit
    await F.addPlant(t, 'Anubias');
    const dAdd = await F.downloadScene(t, dl, join(ctx.out, 'design-4-plus-anubias.json')); const gAdd = F.digest(F.sceneJson(dAdd));
    check(ctx, 'edit added one more plant item', gAdd.nItems === g3.nItems + 1, `${g3.nItems} -> ${gAdd.nItems}`);
    await t.click('button', '^Undo$'); await sleep(800);
    const dU = await F.downloadScene(t, dl, join(ctx.out, 'design-5-after-undo.json')); const gU = F.digest(F.sceneJson(dU));
    check(ctx, 'UI undo restores the pre-edit design', JSON.stringify({ ...g3, name: 0 }) === JSON.stringify({ ...gU, name: 0 }), `${gU.nItems} items`);
    await t.click('button', '^Redo$'); await sleep(800);
    const dR = await F.downloadScene(t, dl, join(ctx.out, 'design-6-after-redo.json')); const gR = F.digest(F.sceneJson(dR));
    check(ctx, 'UI redo restores exactly the edited design', JSON.stringify({ ...gAdd, name: 0 }) === JSON.stringify({ ...gR, name: 0 }), `${gR.nItems} items`);
    // share link into a second isolated profile + file import into it
    await F.grantClipboard(b, new URL(ctx.url).origin);
    await F.fileMenu(t, '^Share link'); await sleep(1500);
    let link = await t.ev(`navigator.clipboard.readText().catch(e => 'ERR ' + e.message)`);
    if (!/^https?:/.test(link) && t.dialogs.length) link = t.dialogs.at(-1).defaultPrompt;
    info(ctx, 'share link', `${String(link).slice(0, 60)}... (${String(link).length} chars); dialogs: ${JSON.stringify(t.dialogs.map(d => d.type))}`);
    dump(ctx, 'share-link.txt', String(link));
    dump(ctx, 'console-A.json', F.quietConsole(t));
    info(ctx, 'console errors/warnings (A, WebGL shader warnings filtered)', JSON.stringify(F.quietConsole(t)));
    const exported = d1;
    // second profile: import the exported file
    const b2 = await F.newBrowser('01a-p2', ctx.out);
    try {
      const t2 = await F.openApp(b2, ctx.url, 'B');
      await F.openOpenDialog(t2, join(ctx.out, '05a-p2-open-fail.jpg'));
      await t2.clickText('File or link'); await sleep(500);
      await t2.setFile('input[type=file]', resolve(exported)); await sleep(2000);
      await t2.shot(join(ctx.out, '05-profile2-import.jpg'));
      const ex2 = await F.downloadScene(t2, b2.downloadDir, join(ctx.out, 'design-7-imported-in-profile2.json')); const g7 = F.digest(F.sceneJson(ex2)); dump(ctx, 'digest-7.json', g7);
      check(ctx, 'file import in a second profile keeps design/locks/overrides', JSON.stringify({ ...g1, name: 0 }) === JSON.stringify({ ...g7, name: 0 }), 'see digest-7.json');
      info(ctx, 'console (profile 2)', JSON.stringify(F.quietConsole(t2)));
    } finally { b2.close(); }
    // third profile: the share link
    const b3 = await F.newBrowser('01a-p3', ctx.out);
    try {
      const t3 = await F.openApp(b3, ctx.url, 'C');
      await F.openOpenDialog(t3, join(ctx.out, '06a-p3-open-fail.jpg'));
      await t3.clickText('File or link'); await sleep(500);
      await t3.type('input[aria-label="Share link"]', link); await t3.clickWithin('A share link', '^Open$'); await sleep(2500);
      await t3.shot(join(ctx.out, '06-profile3-share.jpg'));
      const ex3 = await F.downloadScene(t3, b3.downloadDir, join(ctx.out, 'design-8-shared-in-profile3.json')); const g8 = F.digest(F.sceneJson(ex3)); dump(ctx, 'digest-8.json', g8);
      check(ctx, 'share link in a third profile keeps design/locks/overrides (as a new unsaved copy)', JSON.stringify({ ...gAdd, name: 0 }) === JSON.stringify({ ...g8, name: 0 }) || JSON.stringify({ ...g1, name: 0 }) === JSON.stringify({ ...g8, name: 0 }), `items ${g8.nItems}, fish ${g8.nFish}, locks ${JSON.stringify((g8.locks?.objects ?? []).map(o => o.target))}, prices ${JSON.stringify(g8.prices)}`);
      info(ctx, 'console (profile 3)', JSON.stringify(F.quietConsole(t3)));
    } finally { b3.close(); }
  } finally { b.close(); }
}
