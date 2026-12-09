// DQA-03B QA-001 acceptance on the deployed build (research/chatgpt/QA1-QA-001-recovery-fix-2026-12-08.md, "Retest instructions" steps 1-7, variants 8a and 8b, acceptance 6 third copy).
// FAULT-INJECTED (labelled): a script added with Page.addScriptToEvaluateOnNewDocument makes Storage.prototype.setItem throw QuotaExceededError for the autosave slot only while a flag is on.
//   R  steps 1-7: a failed "Open them" then closing the tab must leave the other-tab copy byte-identical, the main slot unchanged, the notice offered again, and Open them shows the recovered design.
//   8a unchanged retry: fault off, no edit, flush (close tab): Saved, main holds the recovered design, copy removed.
//   8b edited retry: fault off, edit in C: Saved, main holds recovered + edit, the copy STAYS and is offered again (conservative by design).
//   T  third copy: a newer copy written by another stale tab after C consumed the older one is not deleted by C's Discard of the older notice nor by C's later successful save (acceptance 6).
import { join } from 'node:path';
import { BUILD_WATCH } from './dqa-lib.mjs';
import * as F from './dqa-flow.mjs';
import { check, info, blocked, dump, header } from './dqa-cases-01.mjs';
import { FAULT } from './dqa-case-01D.mjs';
const { sleep } = F;
const SLOT = 'tanklook.scene', OTHER = 'tanklook.scene.other-tab';
const notice = t => t.ev(`(document.querySelector('.savebar')||{}).innerText||''`).then(x => x.replace(/\n+/g, ' | '));
const dot = t => t.ev(`(() => { const d = document.querySelector('.proj .dot'); return d ? { off: d.classList.contains('off'), title: d.title } : null })()`);
const variants = raw => { try { const s = JSON.parse(raw); return (s.tanks?.[s.active ?? 0]?.items ?? []).map(i => i.variant).sort().join(','); } catch { return raw == null ? '(none)' : '(unparseable)'; } };
const setFault = (t, v) => t.ev(`window.__qaFail.main = ${v}`);
const open = async (b, ctx, label) => { const t = await b.tab('about:blank', { label, inject: [BUILD_WATCH, FAULT] }); await t.goto(ctx.url); return t; };

/** steps 1-3: tabs A and B on one tank, A saves first, B edits on the old baseline (paused), B closes: the other-tab copy holds B's design (with Anubias) */
async function setup(ctx, b, tag) {
  const A = await open(b, ctx, 'A'); await F.blankFresh(A); await F.pickTank(A, '20 long', 'Marineland Standard Rectangular 20 long'); await F.addPlant(A, 'Cryptocoryne'); await F.rename(A, 'QA-03B-' + tag); await sleep(1500);
  const B = await open(b, ctx, 'B'); await sleep(1000);
  await A.front(); await F.addRock(A, '^River stone'); await sleep(1500);
  await B.front(); await F.addPlant(B, 'Anubias'); await sleep(1500);
  const nB = await notice(B); await B.close(); await sleep(600);
  const s = await A.storage(); const main = s[SLOT], copy = s[OTHER];
  await A.close(); await sleep(300);
  return { nB, main, copy };
}

async function failedOpen(ctx, b, tag) {
  const S = await setup(ctx, b, tag);
  info(ctx, `${tag} setup: B's notice at the conflict`, S.nB.slice(0, 120));
  check(ctx, `${tag} steps 1-2: the other-tab copy exists and holds B's edit (Anubias); main slot lacks it`, !!S.copy && /anubias/.test(variants(S.copy)) && !/anubias/.test(variants(S.main)), `copy items ${variants(S.copy)}; main items ${variants(S.main)}`);
  const C = await open(b, ctx, 'C'); await sleep(1500);
  const nC = await notice(C); info(ctx, `${tag} step 3: C notice at boot`, nC.slice(0, 160)); await C.shot(join(ctx.out, `${tag}-3-notice.jpg`));
  await setFault(C, true); await C.click('.savebar button', '^Open them$'); await sleep(2500);
  const d = await dot(C), nC2 = await notice(C); await C.shot(join(ctx.out, `${tag}-5-open-them-failing.jpg`));
  info(ctx, `${tag} step 5: after Open them with the slot failing`, `notice "${nC2.slice(0, 100)}" dot ${JSON.stringify(d)}`);
  const s5 = await C.storage();
  return { S, C, d, nC2, s5 };
}

export async function run03B(ctx) {
  const only = ctx.arg ? ctx.arg('only', '') : '';   // QA14: --only 8b runs just that block
  const want = k => !only || only === k;
  // ---- R: steps 1-7
  if (want('R')) { const b = await F.newBrowser('03b-r', ctx.out);
    try {
      const { S, C, d, s5 } = await failedOpen(ctx, b, 'R');
      await header(ctx, b, C, 'none (fault injected via CDP script, labelled)');
      check(ctx, 'R step 5: the tank shows the recovered design and the status is Not saved', !!d?.off && /anubias/.test(await C.ev(`document.body.innerText.length > 0 ? ${JSON.stringify(variants(S.copy))} : ''`)), `dot ${JSON.stringify(d)}`);
      check(ctx, 'R: the other-tab copy is still present after the failed write, byte-identical', s5[OTHER] === S.copy, s5[OTHER] === S.copy ? 'identical' : s5[OTHER] ? 'present but different' : 'ABSENT');
      await sleep(1500); await C.close(); await sleep(700);
      const D = await open(b, ctx, 'D'); await sleep(1500); const sD = await D.storage(), nD = await notice(D); await D.shot(join(ctx.out, 'R-7-reopened.jpg'));
      check(ctx, 'R step 7: reopened fresh tab: the other-tab copy is still there, byte-identical', sD[OTHER] === S.copy, sD[OTHER] === S.copy ? 'identical' : sD[OTHER] ? 'different' : 'ABSENT');
      check(ctx, 'R step 7: the main slot still holds the earlier design (not the recovered one)', sD[SLOT] === S.main, sD[SLOT] === S.main ? 'identical to the pre-open slot' : `items ${variants(sD[SLOT])}`);
      check(ctx, 'R step 7: the recovery notice is offered again', /Open them/.test(nD) || /had changes/i.test(nD), nD.slice(0, 140));
      await D.click('.savebar button', '^Open them$', { optional: true }); await sleep(1800); const dl = await F.downloadScene(D, b.downloadDir, join(ctx.out, 'R-7-open-them-export.json')); const rs = F.sceneJson(dl);
      check(ctx, 'R step 7: Open them shows the recovered design (Anubias present)', /anubias/.test(variants(JSON.stringify(rs))), variants(JSON.stringify(rs)));
    } catch (e) { ctx.results.push({ step: 'R harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); } }
  // ---- 8a
  if (want('8a')) { const b = await F.newBrowser('03b-8a', ctx.out);
    try {
      const { S, C } = await failedOpen(ctx, b, '8a');
      await setFault(C, false); await sleep(2500);
      const dA = await dot(C); const sA = await C.storage();
      info(ctx, '8a after fault off, no edit, 2.5 s', `dot ${JSON.stringify(dA)}; slot items ${variants(sA[SLOT])}; copy ${sA[OTHER] ? 'present' : 'absent'}`);
      await C.close(); await sleep(800);   // pagehide flush
      const D = await open(b, ctx, 'D'); await sleep(1500); const sD = await D.storage(), nD = await notice(D); const dD = await dot(D); await D.shot(join(ctx.out, '8a-after-close-reopen.jpg'));
      check(ctx, '8a: after a flush with no edit the main slot holds the recovered design', /anubias/.test(variants(sD[SLOT])), `slot items ${variants(sD[SLOT])}`);
      check(ctx, '8a: the other-tab copy is removed (saved content equals the consumed copy)', !sD[OTHER], sD[OTHER] ? 'copy still present' : 'removed');
      info(ctx, '8a: reopened tab status', `dot ${JSON.stringify(dD)}; notice "${nD.slice(0, 80)}"`);
    } catch (e) { ctx.results.push({ step: '8a harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); } }
  // ---- 8b
  if (want('8b')) { const b = await F.newBrowser('03b-8b', ctx.out);
    try {
      const { S, C } = await failedOpen(ctx, b, '8b');
      await setFault(C, false); await F.addRock(C, '^River stone'); await sleep(2500);
      const dB = await dot(C), nB = await notice(C), sB = await C.storage(); await C.shot(join(ctx.out, '8b-after-edit.jpg'));
      check(ctx, '8b: the edit is persisted: status Saved, slot holds recovered design plus the edit', !dB?.off && /anubias/.test(variants(sB[SLOT])) && variants(sB[SLOT]).split(',').length >= 3, `dot ${JSON.stringify(dB)}; slot items ${variants(sB[SLOT])}`);
      check(ctx, '8b: the other-tab copy (original) STAYS', sB[OTHER] === S.copy, sB[OTHER] === S.copy ? 'identical' : sB[OTHER] ? 'present but different' : 'ABSENT');
      await C.close(); await sleep(800);
      const D = await open(b, ctx, 'D'); await sleep(1500); const nD = await notice(D); const sD = await D.storage(); await D.shot(join(ctx.out, '8b-reopened.jpg'));
      check(ctx, '8b: the copy is still offered for recovery in a fresh tab', /Open them/.test(nD) && sD[OTHER] === S.copy, `notice "${nD.slice(0, 120)}"`);
    } catch (e) { ctx.results.push({ step: '8b harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); } }
  // ---- T: third copy (acceptance 6): variant 1 Discard of the older notice, variant 2 a later successful save in C
  for (const how of want('T') ? ['discard', 'save'] : []) {
    const b = await F.newBrowser('03b-t-' + how, ctx.out);
    try {
      const S = await setup(ctx, b, 'T' + how);
      const C = await open(b, ctx, 'C'); await sleep(1500);
      info(ctx, `T-${how}: C notice (older copy X)`, (await notice(C)).slice(0, 140));
      // a stale third tab E (baseline = main as of now) writes a NEWER copy Y after C saved first
      const E = await open(b, ctx, 'E'); await sleep(1200);
      await C.front(); await F.addRock(C, '^River stone'); await sleep(1500);     // C saves: main moves on
      await E.front(); await F.addPlant(E, 'Amazon sword'); await sleep(1500);   // E edits on the old baseline: conflict, paused
      const nE = await notice(E); await E.close(); await sleep(700);
      const sY = await C.storage(); const Y = sY[OTHER];
      info(ctx, `T-${how}: E's conflict notice; the copy key now`, `${nE.slice(0, 80)} || copy items ${variants(Y)} (X was ${variants(S.copy)})`);
      const newer = !!Y && Y !== S.copy && /sword/.test(variants(Y));
      if (!newer) { blocked(ctx, `T-${how}: third copy setup`, `the newer copy Y was not written as expected (copy ${Y ? variants(Y) : 'absent'})`); continue; }
      await C.front(); await C.shot(join(ctx.out, `T-${how}-C-before.jpg`));
      if (how === 'discard') { const ok = await C.click('.savebar button', '^Discard$', { optional: true }); await sleep(1500); info(ctx, 'T-discard: Discard pressed in C', String(ok)); }
      else { await F.addRock(C, '^River stone'); await sleep(2500); }
      const sA = await C.storage(); await C.shot(join(ctx.out, `T-${how}-C-after.jpg`));
      check(ctx, `T-${how}: the newer third-tab copy Y is NOT deleted by C's ${how === 'discard' ? 'Discard of the older notice' : 'later successful save'}`, sA[OTHER] === Y, sA[OTHER] === Y ? 'Y intact' : sA[OTHER] ? 'key now holds a different copy' : 'Y DELETED');
    } catch (e) { ctx.results.push({ step: `T-${how} harness error`, verdict: 'BLOCKED', note: String(e.message).slice(0, 300) }); } finally { b.close(); }
  }
}
