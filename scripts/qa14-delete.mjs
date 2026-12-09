// QA14 copy of QA11's qa007-browser.mjs, pointed at a deployed URL instead of a dist dir (arg 1 = URL).
// QA11 / QA-007: bounded browser investigation of saved-tank deletion failures. INJECTED faults (Storage.prototype patched in the page; real
// browsers rarely fail removeItem). Usage: node qa007-browser.mjs <distDir> <variant: before|after> <case: payload|index|healthy> <outDir>
// Real clicks: File menu > Open > Saved > Delete > Delete for good. Fresh disposable profile per run. Run via scripts/dqa-lowprio.ps1-style low priority.
import { pathToFileURL } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
const R = process.env.GB_SCRIPTS + '/';
const F = await import(pathToFileURL(R + 'dqa-flow.mjs').href);
const L = await import(pathToFileURL(R + 'dqa-lib.mjs').href);
const { sleep } = F;
const [urlArg, variant, kase, out, shots] = process.argv.slice(2);
const url = urlArg; const srv = { close() {} };
mkdirSync(out, { recursive: true }); mkdirSync(shots, { recursive: true });
const log = { variant, case: kase, injected: kase !== 'healthy' ? (kase === 'payload' ? 'INJECTED: removeItem throws for A\'s payload key only' : 'INJECTED: setItem on tanklook.library throws after A\'s payload is removed') : 'none (control)' };
const b = await F.newBrowser('qa007', out);
const snap = async (t, label) => {
  const st = await t.storage(); const idx = JSON.parse(st['tanklook.library'] ?? '[]');
  return { label, indexNames: idx.map(e => e.name), indexBytes: (st['tanklook.library'] ?? '').length, payloadKeys: Object.entries(st).filter(([k]) => k.startsWith('tanklook.lib.')).map(([k, v]) => `${k.slice(13)}:${v.length}B:${JSON.parse(v).name}`), current: st['tanklook.libCurrent'] ?? null };
};
const listText = t => t.ev(`[...document.querySelectorAll('.libopen')].map(e => e.innerText.replace(/\\n/g, ' / '))`);
const toastText = t => t.ev(`[...document.querySelectorAll('.toast,[role=status],[role=alert]')].map(e => e.innerText).filter(Boolean).join(' | ')`);
try {
  const t = await F.openApp(b, url, 'T'); await F.blankFresh(t);
  log.ver = await b.version();
  await F.rename(t, 'QA-A'); await t.clickText('^Save$'); await sleep(1500);
  await F.rename(t, 'QA-B'); await t.clickText('^Save$'); await sleep(1500);
  log.afterSaves = await snap(t, 'saved A then B (B current)');
  const st0 = await t.storage(); const idx0 = JSON.parse(st0['tanklook.library']); const idA = idx0.find(e => e.name === 'QA-A').id;
  // make A the current one (open it from Saved), so a wrongly-cleared current marker is visible
  await F.openOpenDialog(t); await sleep(800);
  await t.clickText('Saved tanks', { optional: true }); await sleep(800);
  await t.click('.libopen', 'QA-A'); await sleep(2500);
  log.afterOpenA = await snap(t, 'A opened (A current)');
  const inj = kase === 'payload'
    ? `(() => { const r = Storage.prototype.removeItem; Storage.prototype.removeItem = function (k) { if (k === 'tanklook.lib.${idA}') throw new Error('INJECTED removeItem failure'); return r.call(this, k); }; return 'patched'; })()`
    : kase === 'index'
      ? `(() => { const r = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'tanklook.library' && this.getItem('tanklook.lib.${idA}') === null) throw new Error('INJECTED index write failure'); return r.call(this, k, v); }; return 'patched'; })()`
      : `'none'`;
  log.inject = await t.ev(inj);
  await F.openOpenDialog(t); await sleep(800); await t.clickText('Saved tanks', { optional: true }); await sleep(800);
  log.listBefore = await listText(t);
  await t.shot(`${shots}/${variant}-${kase}-1-saved-list.jpg`);
  await t.click('button', 'Delete QA-A'); await sleep(500);
  await t.shot(`${shots}/${variant}-${kase}-2-confirm.jpg`);
  await t.click('button', 'Delete for good'); await sleep(1200);
  log.listAfterDelete = await listText(t); log.toast = await toastText(t); log.dialogText = (await F.dialogText(t)).slice(0, 600);
  await t.shot(`${shots}/${variant}-${kase}-3-after-delete.jpg`);
  log.afterDelete = await snap(t, 'right after Delete for good');
  // reload (injection is gone: a fresh document), reopen the list, then use the list
  await t.goto(url); await sleep(4000);
  log.afterReload = await snap(t, 'after reload (before opening the list)');
  await F.openOpenDialog(t); await sleep(800); await t.clickText('Saved tanks', { optional: true }); await sleep(800);
  log.listAfterReload = await listText(t); log.afterReloadList = await snap(t, 'after reload + list opened (orphan repair runs on listing)');
  await t.shot(`${shots}/${variant}-${kase}-4-after-reload.jpg`);
  log.consoleErr = F.quietConsole(t).filter(x => /error/i.test(x)).slice(0, 6);
} catch (e) { log.error = String(e).slice(0, 400); }
finally { b.close(); srv.close(); }
writeFileSync(`${out}/qa007-${variant}-${kase}.json`, JSON.stringify(log, null, 1));
console.log(JSON.stringify(log).slice(0, 2500));
process.exit(0);
