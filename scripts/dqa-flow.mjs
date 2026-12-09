// DQA shared UI flows (lane QA3): everything goes through real clicks / typing (dqa-lib.mjs); nothing calls the Store.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { Browser, BUILD_WATCH, sleep, writeJson } from './dqa-lib.mjs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const SHA = () => execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
export const quietConsole = t => t.console.filter(x => !/THREE\.WebGLProgram|glGetProgramiv|GL_INVALID|X3595/.test(x));

/** open the app in a new tab (build watcher injected so the footer title is captured at load) */
export async function openApp(b, url, label, opts = {}) {
  const t = await b.tab('about:blank', { label, inject: [BUILD_WATCH, ...(opts.inject ?? [])], ...opts.viewport });
  await t.goto(url); return t;
}
/** from the Start sheet: Blank tank, Freshwater (a fresh profile shows the sheet) */
export async function blankFresh(t) {
  try { await t.clickText('Blank tank'); }
  catch (e) { t.log('Start sheet not there (slow cold load?): reloading once'); await t.ev('location.reload()').catch(() => {}); await sleep(7000); await t.clickText('Blank tank'); }
  await t.clickText('^Freshwater'); await sleep(1500);
}
export async function pickTank(t, search, nameRe) {
  await t.clickText('^Tank$'); await sleep(600); await t.clickText('Change…'); await sleep(600);
  await t.type('input', search, 'Search tanks'); await sleep(1500); await t.clickLabel(nameRe); await sleep(800); await t.clickText('^Done$'); await sleep(1000);
}
export async function lockTank(t) { await t.clickText('^Tank$'); await sleep(800); await t.clickText('Use this one for sure'); await sleep(500); await t.clickText('^Done$'); await sleep(800); }
export async function setFilterHeater(t, filterRe = 'Tetra Whisper IQ 20', heaterRe = 'AQUANEAT Adjustable Heater') {
  await t.clickText('^Equipment$'); await sleep(1500); await t.clickWithin(filterRe, '^Use$'); await sleep(800);
  await t.clickLabel('^Temperature Control'); await sleep(700); await t.clickLabel('^Heater$'); await sleep(900); await t.clickWithin(heaterRe, '^Use$'); await sleep(700);
  await t.clickText('^Done$'); await sleep(800);
}
export async function addSchool(t, search, nameRe, addRe) {
  await t.clickText('^Animals$'); await sleep(2500); await t.type('input', search, 'Search species'); await sleep(1500); await t.clickWithin(nameRe, addRe); await sleep(1500); await t.clickText('^Done$'); await sleep(800);
}
export async function addPlant(t, nameRe) { await t.clickText('^Plants$'); await sleep(1500); await t.clickWithin(nameRe, '^Add$'); await sleep(1200); await t.clickText('^Done$'); await sleep(800); }
/** Hardscape > Objects > click the tile (the placed piece is selected), optionally press its Keep */
export async function addRock(t, nameRe = '^River stone', { keep = false } = {}) {
  await t.clickText('^Hardscape$'); await sleep(1000); await t.waitFor(`!/Loading [A-Za-z]/.test(document.body.innerText)`, 20000); await sleep(600); await t.clickText('^Objects$'); await sleep(800); await t.clickLabel(nameRe); await sleep(1200);
  if (keep) { await t.click('button', '^Keep$'); await sleep(500); }
  await t.clickText('^Done$'); await sleep(800);
}
export async function costOpen(t) { await t.clickText('^\\$\\d'); await sleep(1500); }
export async function setPrice(t, key, value) {
  await t.ev(`(() => { const d = document.querySelector('[data-ownprices]'); if (d) d.open = true })()`); await sleep(400);
  await t.type(`[data-price-input="${key}"]`, value); await t.key('Tab'); await sleep(800);
}
export async function costClose(t) { await t.click('button', '^Close$', { optional: true }); await sleep(500); }
export async function rename(t, name) { await t.click('button.pnamebtn'); await t.type('input.pnameedit', name); await t.key('Enter'); await sleep(400); }
export async function fileMenu(t, label) { await t.click('button', 'File menu'); await sleep(300); await t.click('[role=menuitem]', label); await sleep(800); }
/** Download from the file menu; returns the path of the new file in the download dir */
export async function downloadScene(t, dir, saveTo) {
  const before = Date.now() - 50; await fileMenu(t, '^Download$');
  for (let i = 0; i < 40; i++) { await sleep(250); const f = readdirSync(dir).filter(x => !x.endsWith('.crdownload') && statSync(join(dir, x)).mtimeMs >= before).sort((a, b) => statSync(join(dir, b)).mtimeMs - statSync(join(dir, a)).mtimeMs)[0]; if (f) { await sleep(300); const out = join(saveTo); mkdirSync(join(saveTo, '..'), { recursive: true }); copyFileSync(join(dir, f), out); return out; } }
  throw new Error('no download appeared');
}
export const sceneJson = p => JSON.parse(readFileSync(p, 'utf8'));
/** the facts a QA reader compares: counts, positions, equipment, price overrides, locks */
export function digest(scene) {
  const T = scene.tanks?.[scene.active ?? 0] ?? scene.tank ?? scene;
  const fish = T.fish ?? [], items = T.items ?? [];
  const bySp = {}; for (const f of fish) bySp[f.species] = (bySp[f.species] ?? 0) + 1;
  const byVar = {}; for (const i of items) byVar[`${i.kind ?? ''}:${i.variant ?? ''}`] = (byVar[`${i.kind ?? ''}:${i.variant ?? ''}`] ?? 0) + 1;
  const r1 = v => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);
  return JSON.parse(JSON.stringify({ name: scene.name, tankModel: T.product?.model ?? null, tankKey: T.product?.key ?? null, dimsMm: T.tank ?? null, fishBySpecies: bySp, itemsByKind: byVar, nItems: items.length, nFish: fish.length,
    itemPositions: items.map(i => ({ uid: i.uid, variant: i.variant, x: r1(i.x), depth: r1(i.depth), lift: r1(i.lift), yaw: i.yaw, size: i.size })),
    fishPositions: fish.map(f => [f.uid, f.species, r1(f.x), r1(f.y), r1(f.depth)]),
    equipment: { tech: T.tech ?? null, gear: T.brief?.project?.gear ?? null, light: T.light ? { type: T.light.type, count: T.light.count } : null },
    prices: T.priceOverrides ?? null, locks: T.locks ?? null, designSha: createHash('sha1').update(designKey(scene)).digest('hex').slice(0, 12) }, sortKeys));
}
export function storageSummary(st) { return Object.fromEntries(Object.entries(st).map(([k, v]) => [k, `${v.length} chars`])); }
export async function newBrowser(name, outDir, extra = {}) {
  const downloadDir = join(process.env.TEMP ?? '.', `dqa-dl-${name}-${Date.now()}`); const b = await Browser.launch({ name, downloadDir, ...extra }); b.downloadDir = downloadDir; return b;
}
export async function grantClipboard(b, origin) { await b.send('Browser.grantPermissions', { origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }).catch(e => console.log('grant failed', e.message)); }
export { sleep, writeJson };

// ---- design comparison helpers (cameras are not part of the design) ----
const NO_CAM = (k, v) => (k === 'camera' || k === 'camLock' ? undefined : v);
const sortKeys = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : NO_CAM(k, v));
/** canonical (key-sorted) text of a design without its cameras: equal designs compare equal whatever the key order */
export const designKey = scene => JSON.stringify(scene, sortKeys);
export function diffPaths(a, b, limit = 12, path = '', out = []) {
  if (out.length >= limit || a === b) return out;
  if (typeof a !== 'object' || typeof b !== 'object' || a == null || b == null) { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${path}: ${JSON.stringify(a)?.slice(0, 40)} -> ${JSON.stringify(b)?.slice(0, 40)}`); return out; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (k === 'camera' || k === 'camLock') continue; diffPaths(a[k], b[k], limit, `${path}/${k}`, out); if (out.length >= limit) break; }
  return out;
}
/** click a range input at a fraction of its width (what dragging the thumb there does) */
export async function clickSliderAt(t, ariaLabel, frac) {
  const r = await t.ev(`(() => { const e = document.querySelector('input[type=range][aria-label=${JSON.stringify(ariaLabel)}]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; })()`);
  if (!r) throw new Error('no slider ' + ariaLabel);
  t.log(`click slider "${ariaLabel}" at ${Math.round(frac * 100)}%`); await t.mouse(r.l + r.w * frac, r.t + r.h / 2); await sleep(900);
}
/** File menu > Open... (a fresh profile may still show the Start sheet: its "Just look around" is pressed first) */
export async function openOpenDialog(t, shotPath) {
  await sleep(1500);
  for (let i = 0; i < 3; i++) {
    try { await fileMenu(t, '^Open'); return; }
    catch (e) { if (shotPath) await t.shot(shotPath.replace('.jpg', `-try${i}.jpg`)); t.log('open menu failed: ' + e.message.slice(0, 80));
      const blank = await t.ev(`!document.querySelector('button')`).catch(() => true);
      if (blank) { t.log('page rendered blank; reloading (slow cold load of a fresh profile)'); await t.ev('location.reload()').catch(() => {}); await sleep(6000); }
      await t.clickText('Just look around', { optional: true }); await t.key('Escape'); await sleep(800); }
  }
  throw new Error('could not open the Open dialog');
}
export const dialogText = t => t.ev(`[...document.querySelectorAll('.dlg,[role=dialog],[role=alertdialog]')].filter(e => e.getBoundingClientRect().width > 0).map(e => e.innerText).filter(Boolean).join(' | ')`);
export async function answerDialog(t, label) { await t.click('.dlg button', label); await sleep(900); }
