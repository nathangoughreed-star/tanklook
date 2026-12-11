// HN1 (R313): live check of B-11 + B-22 on the deployed site, DOM only (production has no window.__gb). Scenes come from
// scripts/hn1-live-scenes.ts (saved scenes put in the autosave slot, as a returning visitor's would be). Shots: research/screens/HN1/live-*.jpg
// Run: URL=https://tanklook.com/ node scripts/hn1-live-shots.mjs [probe]
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'https://tanklook.com/', PORT = 9397, PROBE = process.argv[2] === 'probe';
mkdirSync('research/screens/HN1', { recursive: true });
const SC = JSON.parse(readFileSync('research/screens/HN1/scenes.json', 'utf8'));
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,1000', '--user-data-dir=' + (tempProfile('hn1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 120) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); writeFileSync(`research/screens/HN1/${name}.jpg`, Buffer.from(r.result.data, 'base64')); console.log('shot', name); };
let fails = 0; const ok = (n, c, x = '') => { console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' :: ' + x : ''}`); if (!c) fails++; };
const ready = async () => { for (let i = 0; i < 90; i++) { if (await ev(`document.querySelectorAll('button').length > 5`).catch(() => false)) break; await sleep(1000); } await sleep(3000); };
const closeStart = () => ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); [...document.querySelectorAll('button,a')].find(b => /just look around/i.test(b.innerText))?.click()`);
const load = async name => { await send('Page.navigate', { url: URL }); await ready(); await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(SC[name])}); localStorage.removeItem('tanklook.scene.cam')`); await send('Page.navigate', { url: URL }); await ready(); await closeStart(); await sleep(800); };
const clickText = re => ev(`(() => { const b = [...document.querySelectorAll('button,[role=tab],summary,a')].find(x => ${re}.test((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '') + ' ' + (x.title || ''))); if (!b) return 'missing'; b.click(); return 'ok'; })()`);
const text = () => ev(`document.body.innerText`);
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
const live = await (async () => { await send('Page.navigate', { url: URL }); await ready(); return ev(`document.querySelector('meta[name=build]')?.content ?? document.documentElement.dataset.build ?? ''`); })();
console.log('build marker:', live);
// open the Habitat check and every details section, then read the drawer text and the water notes
const habitat = async name => { await load(name); await clickText(/Habitat/); await sleep(2000); await ev('document.querySelectorAll("details").forEach(d => d.open = true)'); await sleep(500); return { t: await text(), notes: await ev(`[...document.querySelectorAll('[data-waternote]')].map(e => e.innerText).join(' ## ')`) }; };
if (!PROBE && !process.argv[2]) {
  let h = await habitat('arowanaNeon');
  ok('B-11: arowana + neon says predation is not researched', /Predation not researched for Silver arowana/.test(h.t));
  ok('B-19: arowana + neon gives the default predation Caution', /Silver arowana with Neon tetra: may eat it: its mouth takes fish and shrimp/.test(h.t));
  ok('B-11: the not-researched line does not turn Behavior into a Problem', !/Behavior\s+Problem/.test(h.t));
  await shot('live-1-arowana-neon');
  h = await habitat('jackdempsey'); ok('B-22: a Jack Dempsey pair defends much of a 48 x 13 in floor', /Jack Dempsey cichlid breeding pair defends much of this floor/.test(h.t)); await shot('live-2-jackdempsey-guard');
  h = await habitat('kribensis'); ok('B-22: a kribensis pair does not on the same floor (smaller guard area)', !/breeding pair defends much of this floor/.test(h.t));
  h = await habitat('mbuna'); ok('B-22: all-mbuna shows the high-pH ammonia note', /10 times/.test(h.notes), h.notes.slice(0, 80)); await shot('live-3-mbuna-ammonia-note');
  h = await habitat('reef'); ok('B-22: a reef tank shows the ammonia note', /10 times/.test(h.notes), h.notes.slice(0, 80));
  h = await habitat('neonCory'); ok('B-22: neon + cory shows no water note', h.notes === '');
  h = await habitat('neonSix'); ok('B-22: neon group line carries the Saxby evidence', /Saxby et al\. 2010/.test(h.t)); await shot('live-4-neon-group-evidence');
  h = await habitat('betta'); ok('B-22: two male bettas line carries the Oldfield and Murphy evidence', /Oldfield/.test(h.t));
  h = await habitat('nitrate'); ok('B-22: the nitrate line cites Camargo et al. 2005', /Camargo et al\. 2005/.test(h.t)); await shot('live-5-nitrate-evidence');
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
}
if (process.argv[2] === 'probe2') {
  const n = process.argv[3] ?? 'arowanaNeon'; await load(n);
  console.log(await clickText(/Habitat/)); await sleep(2000); await ev('document.querySelectorAll("details").forEach(d => d.open = true)'); await sleep(500);
  const t = await text(); const re = new RegExp(process.argv[4] ?? 'defend|breeding pair|sight breaks', 'i');
  console.log(t.split(String.fromCharCode(10)).filter(l => re.test(l)).join(' ## ').slice(0, 2000)); console.log('ftNBody:', await ev(`(document.querySelector('.ftNBody')?.textContent ?? 'NONE').slice(0, 1800)`)); console.log('ftCompat:', await ev(`[...document.querySelectorAll('.ftCompat')].map(e => e.innerText).join(' ## ')`), '| title:', await ev(`[...document.querySelectorAll('[title]')].map(e => e.title).filter(t => /defend|breeding pair/.test(t)).join(' ## ')`)); await shot('probe-' + n);
}
if (process.argv[2] === 'probe3') {
  const n = process.argv[3] ?? 'mbuna'; await load(n);
  for (const lbl of process.argv.slice(4)) { console.log(lbl, await clickText(new RegExp(lbl))); await sleep(1500); }
  await ev('document.querySelectorAll("details").forEach(d => d.open = true)'); await sleep(500);
  console.log('ftN count:', await ev(`document.querySelectorAll('.ftN').length`), await ev(`(document.body.textContent.match(/.{60}(times more toxic|blackwater|Where the ammonia).{160}/g) || []).join(' ## ')`));
  await shot('probe3-' + n);
}
ch.kill(); ws.close(); process.exit(fails ? 1 : 0);
