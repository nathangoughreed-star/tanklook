// QA33 (R357): the Habitat drawer with ?nitrate off vs on, for a planted freshwater, an unplanted freshwater and a marine tank, desktop and 412 px wide.
// Scripted headless Chrome over the dev-tools protocol on a LOCAL production build (dist/), a fresh disposable profile, no Browser pane. Takes the browser lock %TEMP%/gb-browser-c38.lock.
// Scenes come from a JSON file made from the house examples (SCENES = {planted, unplanted, marine}: scene file text): SCENES_JSON=<path>. Pictures + rows.json in research/screens/QA33/.
// Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa33-shots.mjs
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve, Browser, sleep } from './dqa-lib.mjs';
const OUT = 'research/screens/QA33', CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', LOCK = join(tmpdir(), 'gb-browser-c38.lock');
const SCENES = JSON.parse(readFileSync(process.env.SCENES_JSON, 'utf8')); mkdirSync(OUT, { recursive: true });
for (let i = 0; i < 80 && existsSync(LOCK); i++) await sleep(15000);
if (existsSync(LOCK)) { console.log('browser lock still held after 20 min; stopping'); process.exit(2); }
writeFileSync(LOCK, 'QA33'); const release = () => { try { rmSync(LOCK, { force: true }); } catch {} };
process.on('exit', release); process.on('SIGINT', () => { release(); process.exit(1); });
const srv = await serve('dist', 5741), log = [];
const b = await Browser.launch({ name: 'qa33', exe: CHROME });
const VIEWS = { desktop: { w: 1400, h: 1500, mobile: false }, '412': { w: 412, h: 2300, mobile: true } };
try {
  for (const [vname, vp] of Object.entries(VIEWS)) for (const [kind, text] of Object.entries(SCENES)) for (const flag of ['off', 'on']) {
    const t = await b.tab('about:blank', { w: vp.w, h: vp.h, mobile: vp.mobile, label: `${kind}-${flag}-${vname}`, inject: [`try { localStorage.setItem('tanklook.scene', ${JSON.stringify(text)}); localStorage.setItem('tanklook.seenStart','1'); } catch (e) {}`] });
    await t.goto(`http://127.0.0.1:5741/${flag === 'on' ? '?nitrate' : ''}`); await sleep(5000);
    await t.ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`).catch(() => {});
    const opened = await t.ev(`(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.offsetParent !== null); const h = bs.find(b => /^Habitat/i.test((b.getAttribute('aria-label') || b.innerText || '').trim())) || bs.find(b => /Habitat/i.test((b.getAttribute('aria-label') || b.innerText || b.title || ''))); if (!h) return 'no habitat button: ' + bs.map(b => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 20)).slice(0, 40).join(' | '); h.click(); return 'ok'; })()`);
    await sleep(1800);
    const info = await t.ev(`(() => { const d = document.querySelector('aside.drawer'); if (!d) return null; const n = d.querySelector('[data-nitrate]'); const r = d.getBoundingClientRect(); return { box: { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, innerHeight - r.y) }, nitrate: n ? n.innerText : null, title: d.querySelector('h2')?.innerText }; })()`);
    if (!info) { log.push({ kind, flag, vname, opened, error: 'no drawer' }); await t.shot(join(OUT, `${kind}-${flag}-${vname}-NODRAWER.jpg`)); continue; }
    const r = await t.send('Page.captureScreenshot', { format: 'png', clip: { ...info.box, scale: 1 } });
    writeFileSync(join(OUT, `${kind}-${flag}-${vname}.png`), Buffer.from(r.data, 'base64'));
    log.push({ kind, flag, vname, opened, title: info.title, nitrateBlockText: info.nitrate, console: t.console.filter(x => !/THREE\.WebGLProgram|GL_INVALID|X3595|glGetProgramiv/.test(x)).slice(0, 5) });
  }
} catch (e) { log.push({ error: String(e.message).slice(0, 400) }); } finally { b.close(); srv.close(); release(); }
writeFileSync(join(OUT, 'rows.json'), JSON.stringify(log, null, 1)); process.exit(0);
