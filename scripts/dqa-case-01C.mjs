// DQA-01C concurrent tabs (gh#10 comment 7505342043): two tabs, one disposable profile, shared localStorage.
// C1  A adds a rock and waits for the save; B only orbits, then closes.            -> A's rock must be retained on reopen
// C2a A saved first; B makes a real edit; B presses Reload.                          -> B shows A's design (B's edit is dropped, explicitly)
// C2b same; B presses Keep mine.                                                      -> B's version replaces A's (explicit overwrite)
// C2c same; B closes with the conflict open.                                          -> a recoverable copy (other-tab key) opens in a new tab: Download / Open them
// C2d B edits and closes before its 400 ms debounce, A edits right after.            -> pagehide write; A finds the conflict
import { join } from 'node:path';
import * as F from './dqa-flow.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
const { sleep } = F;
const SLOT = 'tanklook.scene', OTHER = 'tanklook.scene.other-tab';
const variantsOf = raw => { try { const s = JSON.parse(raw); return (s.tanks?.[s.active ?? 0]?.items ?? []).map(i => i.variant).sort().join(','); } catch { return raw == null ? '(none)' : '(unparseable)'; } };
const noticeOf = t => t.ev(`(document.querySelector('.savebar')||{}).innerText||''`);

async function baseline(ctx, tag) {
  const b = await F.newBrowser(`01c-${tag}`, ctx.out);
  const A = await F.openApp(b, ctx.url, 'A');
  await F.blankFresh(A); await F.pickTank(A, '20 long', 'Marineland Standard Rectangular 20 long'); await F.addPlant(A, 'Cryptocoryne');
  await F.rename(A, 'QA-DQA01C'); await sleep(1500);
  const base = (await A.storage())[SLOT];
  const B = await b.tab('about:blank', { label: 'B', inject: [(await import('./dqa-lib.mjs')).BUILD_WATCH] }); await B.goto(ctx.url); await sleep(1500);
  return { b, A, B, base };
}

export async function run01C(ctx) {
  // ---- probe: does closing a CDP tab run pagehide the way a user closing the tab does?
  {
    const b = await F.newBrowser('01c-probe', ctx.out);
    try {
      const P = await b.tab('about:blank', { label: 'probe', inject: [`addEventListener('pagehide', () => { try { localStorage.setItem('__qa_pagehide', String(Date.now())); } catch {} })`] }); await P.goto(ctx.url);
      const Q = await b.tab('about:blank', { label: 'probe2' }); await Q.goto(ctx.url, { wait: false }); await sleep(1500);
      await P.close(); await sleep(800); const v = await Q.ev(`localStorage.getItem('__qa_pagehide')`);
      check(ctx, 'harness probe: Target.closeTarget runs pagehide (so a closed tab flushes like a user-closed one)', !!v, String(v));
    } finally { b.close(); }
  }
  // ---- C1
  {
    const { b, A, B, base } = await baseline(ctx, 'c1');
    try {
      await header(ctx, b, A);
      info(ctx, 'C1 baseline slot items', variantsOf(base));
      await A.front(); await F.addRock(A, '^River stone'); await sleep(1500);
      const afterA = (await A.storage())[SLOT]; check(ctx, 'C1: A saved the rock to the autosave slot', variantsOf(afterA) !== variantsOf(base), `${variantsOf(base)} -> ${variantsOf(afterA)}`);
      await B.front(); await sleep(800);
      const nB = await noticeOf(B); info(ctx, 'C1: B (no edits) after A saved: notice', nB.replace(/\n+/g, ' | ') || '(none)');
      await B.shot(join(ctx.out, 'c1-B-after-A-save.jpg'));
      // B only orbits
      await B.drag(700, 500, 820, 470); await sleep(900);
      await B.close();
      const slotAfterClose = (await A.storage())[SLOT]; const other = (await A.storage())[OTHER];
      check(ctx, 'C1: after B orbited and closed the slot still holds A\'s rock', variantsOf(slotAfterClose) === variantsOf(afterA), variantsOf(slotAfterClose));
      info(ctx, 'C1: recovery copy key after B closed', other ? 'present' : 'none');
      const C = await b.tab('about:blank', { label: 'C' }); await C.goto(ctx.url); await sleep(1200);
      const fC = F.sceneJson(await F.downloadScene(C, b.downloadDir, join(ctx.out, 'c1-reopened-design.json')));
      check(ctx, 'C1: reopened tab shows A\'s rock', /river/.test(variantsOf(JSON.stringify(fC))), variantsOf(JSON.stringify(fC)));
      await C.shot(join(ctx.out, 'c1-reopened.jpg'));
      info(ctx, 'C1 console (A, C)', JSON.stringify([...F.quietConsole(A), ...F.quietConsole(C)]));
    } finally { b.close(); }
  }
  // ---- C2 shared start: A saved a rock first, then B (still on the old baseline) makes a real edit
  const conflict = async tag => {
    const s = await baseline(ctx, tag); const { b, A, B, base } = s;
    await A.front(); await F.addRock(A, '^River stone'); await sleep(1500);
    const aSlot = (await A.storage())[SLOT];
    await B.front(); await sleep(600);
    const nB0 = await noticeOf(B);
    await F.addPlant(B, 'Anubias'); await sleep(1500);   // B's real edit (B is on the old baseline)
    const nB = await noticeOf(B); const slot1 = (await B.storage())[SLOT];
    return { ...s, aSlot, nB0, nB, slot1 };
  };
  { // C2a Reload
    const s = await conflict('c2a'); const { b, A, B, aSlot } = s;
    try {
      info(ctx, 'C2a: B notice right after A saved (before B edit)', s.nB0.replace(/\n+/g, ' | ') || '(none)');
      info(ctx, 'C2a: B notice after B edited', s.nB.replace(/\n+/g, ' | ') || '(none)'); await B.shot(join(ctx.out, 'c2a-B-conflict.jpg'));
      check(ctx, 'C2a: B\'s edit did not overwrite A\'s saved design (slot unchanged)', s.slot1 === aSlot, `${variantsOf(aSlot)} vs ${variantsOf(s.slot1)}`);
      check(ctx, 'C2a: B shows an explicit Reload / Keep mine notice', /Reload/.test(s.nB) && /Keep mine/.test(s.nB), s.nB.slice(0, 120));
      await B.clickText('^Reload$'); await sleep(2500);
      const dl = F.sceneJson(await F.downloadScene(B, b.downloadDir, join(ctx.out, 'c2a-B-after-reload.json')));
      check(ctx, 'C2a: Reload shows A\'s design (rock, no Anubias): B\'s edit dropped by explicit choice', /river/.test(variantsOf(JSON.stringify(dl))) && !/anubias/.test(variantsOf(JSON.stringify(dl))), variantsOf(JSON.stringify(dl)));
      const stR = await B.storage(); const nR = await noticeOf(B);
      check(ctx, 'C2a: slot still A\'s design', stR[SLOT] === aSlot, variantsOf(stR[SLOT]));
      check(ctx, 'C2a: no leftover recovery copy of the edit the person just chose to drop (Reload)', !stR[OTHER], stR[OTHER] ? `recovery key PRESENT holding ${variantsOf(stR[OTHER])}; notice after reload: "${nR.replace(/\n+/g, ' | ').slice(0, 130)}"` : 'none');
      await B.shot(join(ctx.out, 'c2a-B-after-reload.jpg'));
    } finally { b.close(); }
  }
  { // C2b Keep mine
    const s = await conflict('c2b'); const { b, A, B, aSlot } = s;
    try {
      await B.clickText('^Keep mine$'); await sleep(1500);
      const slot = (await B.storage())[SLOT];
      check(ctx, 'C2b: Keep mine writes B\'s design explicitly (Anubias present)', /anubias/.test(variantsOf(slot)), `${variantsOf(aSlot)} -> ${variantsOf(slot)}`);
      info(ctx, 'C2b: A\'s rock after B overwrote', /river/.test(variantsOf(slot)) ? 'rock still present (B had it)' : 'rock gone from the slot (A\'s version replaced: explicit overwrite)');
      const nA = await (async () => { await A.front(); await sleep(800); return noticeOf(A); })();
      info(ctx, 'C2b: A notice after B Keep mine', nA.replace(/\n+/g, ' | ') || '(none)'); await A.shot(join(ctx.out, 'c2b-A-after-B-keepmine.jpg'));
      const bNotice = await noticeOf(B); check(ctx, 'C2b: B conflict notice cleared and status truthful', !/changed in another tab/.test(bNotice), bNotice.slice(0, 80));
    } finally { b.close(); }
  }
  { // C2c close with the conflict open -> recoverable copy
    const s = await conflict('c2c'); const { b, A, B, aSlot } = s;
    try {
      await B.close(); await sleep(600);
      const st = await A.storage(); const other = st[OTHER];
      check(ctx, 'C2c: closing B with its edit in conflict leaves a recoverable copy (other-tab key) holding B\'s edit', !!other && /anubias/.test(variantsOf(other)), other ? variantsOf(other) : 'none');
      check(ctx, 'C2c: A\'s design in the slot untouched by the closing tab', st[SLOT] === aSlot);
      const C = await b.tab('about:blank', { label: 'C' }); await C.goto(ctx.url); await sleep(1500);
      const nC = await noticeOf(C); info(ctx, 'C2c: reopened tab notice', nC.replace(/\n+/g, ' | ')); await C.shot(join(ctx.out, 'c2c-C-recovery-notice.jpg'));
      check(ctx, 'C2c: reopened tab offers Open them / Download / Discard', /Open them/.test(nC) && /Download/.test(nC) && /Discard/.test(nC));
      await C.clickText('^Download$'); await sleep(1200);
      const dlOther = require_(b.downloadDir);
      info(ctx, 'C2c: recovery Download file', dlOther ?? 'no file');
      if (dlOther) { const j = F.sceneJson(dlOther); dump(ctx, 'c2c-recovery-download.json', j); check(ctx, 'C2c: recovery Download contains B\'s edit', /anubias/.test(variantsOf(JSON.stringify(j))), variantsOf(JSON.stringify(j))); }
      check(ctx, 'C2c: after Download the recovery copy is still kept', !!(await C.storage())[OTHER]);
      await C.clickText('^Open them$'); await sleep(1500);
      const afterOpen = await C.storage(); info(ctx, 'C2c: after Open them (storage ok), recovery key', afterOpen[OTHER] ? 'still present' : 'dropped'); info(ctx, 'C2c: slot after Open them (a normal autosave run)', variantsOf(afterOpen[SLOT]));
      await C.shot(join(ctx.out, 'c2c-C-after-open-them.jpg'));
    } finally { b.close(); }
  }
  { // C2d edit and close before the debounce, A edits right after
    const s = await baseline(ctx, 'c2d'); const { b, A, B } = s;
    try {
      await B.front();
      await B.clickText('^Plants$'); await sleep(1200);
      const p = await B.locate('button', '^Add$'); // an Add button of the first plant tile (B's real edit)
      await B.mouse(p.x, p.y);                    // no wait: close inside the 400 ms debounce
      await B.close();
      await sleep(500);
      const st = await A.storage();
      info(ctx, 'C2d: slot after B edited + closed inside the debounce', variantsOf(st[SLOT]) + '; recovery key ' + (st[OTHER] ? 'present' : 'none'));
      check(ctx, 'C2d: B\'s pending edit was written on pagehide (slot changed from baseline)', variantsOf(st[SLOT]) !== variantsOf(s.base), `${variantsOf(s.base)} -> ${variantsOf(st[SLOT])}`);
      await A.front(); await sleep(800);
      const nA = await noticeOf(A); info(ctx, 'C2d: A notice after B\'s pagehide write', nA.replace(/\n+/g, ' | ') || '(none)');
      await F.addRock(A, '^River stone'); await sleep(1500);
      const nA2 = await noticeOf(A); const st2 = await A.storage();
      info(ctx, 'C2d: A after its own edit: notice', nA2.replace(/\n+/g, ' | ') || '(none)'); await A.shot(join(ctx.out, 'c2d-A-conflict.jpg'));
      check(ctx, 'C2d: A\'s edit did not silently overwrite B\'s saved design', st2[SLOT] === st[SLOT] && /Reload/.test(nA2), `slot same=${st2[SLOT] === st[SLOT]}`);
    } finally { b.close(); }
  }
}
import { readdirSync, statSync } from 'node:fs';
function require_(dir) { const f = readdirSync(dir).filter(x => !x.endsWith('.crdownload')).map(x => ({ x, t: statSync(join(dir, x)).mtimeMs })).sort((a, b) => b.t - a.t)[0]; return f ? join(dir, f.x) : null; }
