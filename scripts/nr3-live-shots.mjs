// NR3 owed shots (R320): flag-on nitrate texts on the live site, plus the same tank flag-off.
//   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/nr3-live-shots.mjs [--url https://tanklook.com/] [--out research/screens/NR3]
import { join, resolve } from 'node:path'; import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const URL0 = opt('url', 'https://tanklook.com/'), OUT = opt('out', 'research/screens/NR3'); mkdirSync(OUT, { recursive: true });
const { sleep } = F;
const b = await F.newBrowser('nr3', OUT); const log = {};
const nitrateText = t => t.ev(`(() => { const out = []; for (const e of document.querySelectorAll('*')) { if (e.children.length) continue; const x = e.textContent || ''; if (/nitrate target|source-water nitrate|hold nitrate near|cannot hold nitrate/i.test(x)) out.push(x.trim().slice(0, 400)); } return out; })()`);
const MATCH = `/nitrate target|source-water nitrate|hold nitrate near|cannot hold nitrate/i`;
const shot = async (t, name) => {
  // the caution row shows a clamped line ("..."): click it open, bring it to the middle of the panel, then crop the right-hand panel around it
  await t.ev(`(() => { const hs = [...document.querySelectorAll('*')].filter(e => !e.children.length && ${MATCH}.test(e.textContent || '')).sort((a, b) => a.textContent.length - b.textContent.length); const h = hs[0]; if (!h) return; h.scrollIntoView({ block: 'center' }); h.click(); const p = h.closest('summary,details,[aria-expanded],button'); if (p) p.click?.(); })()`);
  await sleep(900);
  const r = await t.ev(`(() => { const hs = [...document.querySelectorAll('*')].filter(e => !e.children.length && ${MATCH}.test(e.textContent || '') && e.offsetParent).sort((a, b) => b.textContent.length - a.textContent.length); const h = hs[0]; if (!h) return null; h.scrollIntoView({ block: 'center' }); const b = h.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; })()`);
  await sleep(400);
  const r2 = r && await t.ev(`(() => { const hs = [...document.querySelectorAll('*')].filter(e => !e.children.length && ${MATCH}.test(e.textContent || '') && e.offsetParent).sort((a, b) => b.textContent.length - a.textContent.length); const b = hs[0].getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, vw: innerWidth, vh: innerHeight }; })()`);
  const clip = r2 ? { x: Math.max(0, r2.x - 40), y: Math.max(0, r2.y - 170), width: Math.min(r2.vw - Math.max(0, r2.x - 40), r2.w + 80), height: Math.min(r2.vh - Math.max(0, r2.y - 170), r2.h + 300), scale: 1 } : undefined;
  const s = await t.send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) }); writeFileSync(join(OUT, name), Buffer.from(s.data, 'base64')); log[name] = { cropped: !!clip, rect: r2 };
};
try {
  const t = await F.openApp(b, URL0 + '?nitrogen=1', 'on'); await t.waitApp(); log.build = await t.build();
  await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
  log.tank = await t.ev(`document.body.innerText.slice(0, 300)`);
  let n = 0; await t.clickText('^Animals$'); await sleep(2500); await t.type('input', 'goldfish', 'Search species'); await sleep(2000);
  await t.clickText('Fits this tank').catch(e => { log.chipErr = String(e.message).slice(0, 80); }); await sleep(1200);   // show the held-back animals: their button reads "Add anyway"
  for (let i = 0; i < 6; i++) { const ok = await t.ev(`(() => { const bs = [...document.querySelectorAll('button')].filter(x => x.offsetParent && /^Add/.test(x.textContent.trim())); const bt = bs[bs.length - 1]; if (!bt) return 'no add'; bt.click(); return 'clicked ' + bt.textContent.trim() + ' of ' + bs.length; })()`); log['add' + i] = ok; if (/clicked/.test(ok)) n++; await sleep(1200); }
  await t.clickText('^Done$').catch(() => {}); await sleep(1000);
  log.schools = n;
  await sleep(2000); await t.clickText('^Habitat').catch(e => { log.habErr = String(e.message).slice(0, 100); }); await sleep(1500);
  await t.ev(`document.querySelector('.ftFeed') && (document.querySelector('.ftFeed').value = 'heavy', document.querySelector('.ftFeed').dispatchEvent(new Event('change', { bubbles: true })))`); await sleep(1500);
  log.flagOn1 = await nitrateText(t); log.head = await t.ev(`document.body.innerText.slice(0, 600)`);
  // The tap-nitrate control (.ftTap, fullnessTile) is not in the live single-tank UI, so the value is set the way a person could: Download the design, set water.tapNitrate in the file, File > Open it.
  const base = join(OUT, 'work-base.json'); await F.downloadScene(t, b.downloadDir, base);
  const setTap = async v => {
    const sc = JSON.parse(readFileSync(base, 'utf8')); let hits = 0; const walk = o => { if (o && typeof o === 'object') { if (o.water && typeof o.water === 'object' && !Array.isArray(o.water)) { if (v === '') delete o.water.tapNitrate; else o.water.tapNitrate = +v; hits++; } for (const k of Object.keys(o)) walk(o[k]); } }; walk(sc); log['setTap' + v] = { hits };
    const f = resolve(join(OUT, `work-tap-${v || 'none'}.json`)); writeFileSync(f, JSON.stringify(sc));
    await F.openOpenDialog(t); await t.clickText('File or link'); await sleep(500); await t.setFile('input[type=file]', f); await sleep(2500);
    log['dlg' + v] = await F.dialogText(t); if (/Replace your project/.test(log['dlg' + v] || '') || /Replace your project/.test(await F.dialogText(t))) { await t.clickText('^Replace$'); await sleep(2500); }
    if (!(await t.ev(`!![...document.querySelectorAll('*')].find(e => !e.children.length && /nitrate target|hold nitrate near/i.test(e.textContent))`))) { await t.clickText('^Habitat', { optional: true }).catch(() => {}); await sleep(2000); }
  };
  log.tapPresent = await t.ev(`!!document.querySelector('.ftTap')`);
  await shot(t, 'flagon-1-no-tap-assumed-0ppm.png'); log.t1 = await nitrateText(t);
  await setTap('5'); log.tapNow5 = await t.ev(`document.body.innerText.length`); await shot(t, 'flagon-2-tap-5ppm-schedule-too-small.png'); log.t2 = await nitrateText(t);
  await setTap('60'); await shot(t, 'flagon-3-tap-60ppm-at-or-above-target.png'); log.t3 = await nitrateText(t);
  await setTap(''); await sleep(1500);
  await t.goto(URL0); await t.waitApp(); await sleep(3000); await t.clickText('^Habitat').catch(e => { log.habErr2 = String(e.message).slice(0, 100); }); await sleep(2500);
  log.off = await nitrateText(t); log.offHead = await t.ev(`document.body.innerText.slice(0, 200)`);
  await shot(t, 'flagoff-same-tank-old-text.png');
} catch (e) { log.error = String(e.stack).slice(0, 500); } finally { b.close(); }
console.log(JSON.stringify(log, null, 1));
