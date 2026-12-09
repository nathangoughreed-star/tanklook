// QA-005 retest (QA comment 7536001270): Save -> reload -> File > New / Blank tank / Open saved must NOT claim unsaved work for an unchanged saved design;
// a genuine edit afterwards must still prompt. Same fixture as DQA-01A (named 20-long, 8 neon, cryptocoryne, rock Keep, tank Keep, filter price override). Real clicks only.
import { join } from 'node:path';
import * as G from './dqa-flow2.mjs';
import { check, info, dump, header, build01A } from './dqa-cases-01.mjs';
const { F } = G; const { sleep } = F;
const dlg = t => F.dialogText(t);
const PROMPT = /Replace your project|not saved|unsaved/i;
const openSaved = async t => { await F.fileMenu(t, '^Open'); await sleep(800); await t.clickText('Saved tanks', { optional: true }); await sleep(500); };

export async function run05A(ctx) {
  const b = await F.newBrowser('05a', ctx.out);
  try {
    const t = await F.openApp(b, ctx.url, 'A'); await header(ctx, b, t);
    await build01A(t, ctx); await F.rename(t, 'QA-RT05A');
    await t.clickText('^Save$'); await sleep(1500);
    info(ctx, 'Save toast', await t.ev(`(document.querySelector('.toast,[role=status]')||{}).innerText||''`));
    dump(ctx, 'storage-after-save.json', await t.storage());
    await t.goto(ctx.url); await sleep(1500);
    await t.shot(join(ctx.out, '01-after-reload.jpg'));
    // A: saved Open comparison: the open design equals the saved copy
    await openSaved(t); await t.shot(join(ctx.out, '02-open-dialog.jpg'));
    info(ctx, 'Open dialog (saved list)', (await dlg(t)).replace(/\n/g, ' | ').slice(0, 250));
    await t.click('.libopen', 'QA-RT05A'); await sleep(1800);
    let d = await dlg(t); await t.shot(join(ctx.out, '03-after-open-saved.jpg'));
    info(ctx, 'after clicking the saved entry (current design equals saved)', d.replace(/\n/g, ' | ').slice(0, 250) || '(no dialog, opened directly)');
    check(ctx, 'QA-005: opening the saved copy over the identical unchanged design raises no "Replace your project?" prompt', !PROMPT.test(d), d.slice(0, 160));
    if (/Replace/.test(d)) await t.clickText('^Replace$', { optional: true });
    await sleep(800);
    // B: File > New > Blank tank > Freshwater on the unchanged reloaded design
    await t.goto(ctx.url); await sleep(1500);
    await F.fileMenu(t, '^New'); await sleep(1000);
    d = await dlg(t); await t.shot(join(ctx.out, '04-file-new.jpg'));
    check(ctx, 'QA-005: after Save + reload, File > New shows no unsaved-changes prompt', !PROMPT.test(d), d.replace(/\n/g, ' | ').slice(0, 120));
    await t.clickText('Blank tank'); await t.clickText('^Freshwater', { optional: true }); await sleep(1200);
    d = await dlg(t); await t.shot(join(ctx.out, '05-blank-tank.jpg'));
    check(ctx, 'QA-005: Blank tank > Freshwater after Save + reload raises no unsaved-work prompt (the 01A observation)', !PROMPT.test(d) && !/locks/i.test(d), d.replace(/\n/g, ' | ').slice(0, 200) || '(no dialog; blank tank started)');
    // C: reopen saved, make a genuine edit, New must ask
    await openSaved(t); await t.click('.libopen', 'QA-RT05A'); await sleep(1800); await t.clickText('^Replace$', { optional: true }); await sleep(800);
    await F.addPlant(t, 'Anubias'); await sleep(1200);
    await F.fileMenu(t, '^New'); await sleep(1000); await t.clickText('Blank tank'); await t.clickText('^Freshwater', { optional: true }); await sleep(1200);
    d = await dlg(t); await t.shot(join(ctx.out, '06-new-after-edit.jpg'));
    check(ctx, 'QA-005 control: after a genuine edit (added plant) Blank tank still asks before replacing', /Replace your project|not saved|unsaved|changes/i.test(d), d.replace(/\n/g, ' | ').slice(0, 200));
    await t.clickText('^Cancel$', { optional: true }); await sleep(600);
    check(ctx, 'QA-005 control: Cancel keeps the design (project still named QA-RT05A)', /QA-RT05A/.test((await t.text()).slice(0, 300)), (await t.text()).slice(0, 80).replace(/\n/g, ' '));
    info(ctx, 'console', JSON.stringify(F.quietConsole(t)));
  } finally { b.close(); }
}
