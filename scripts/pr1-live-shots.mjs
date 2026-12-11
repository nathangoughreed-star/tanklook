// PR1 (R315, B-16): live check of the per-line price override on the deployed site, DOM only (production has no window.__gb).
// Run: URL=https://tanklook.com/ node scripts/pr1-live-shots.mjs   Shots: research/screens/PR1/live-*.jpg
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'https://tanklook.com/', PORT = 9393;
mkdirSync('research/screens/PR1', { recursive: true });
const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,1000', '--user-data-dir=' + (tempProfile('pr1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 120) + ' :: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 55 }); writeFileSync(`research/screens/PR1/${name}.jpg`, Buffer.from(r.result.data, 'base64')); console.log('shot', name); };
let fails = 0; const ok = (n, c, x = '') => { console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' :: ' + x : ''}`); if (!c) fails++; };
const costText = () => ev(`(document.querySelector('[data-ownprices]')?.closest('section,aside,.drawer,div[class*=drawer]') ?? document.body).innerText.slice(0, 1500)`);
// set a number input the way a user would (native setter + input/change events), then blur
const setPrice = (key, val) => ev(`(() => { const i = document.querySelector('[data-price-input="${key}"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; i.focus(); set.call(i, '${val}'); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); i.blur(); return true })()`);

const closeStart = () => ev(`[...document.querySelectorAll('button,a')].find(b => /just look around/i.test(b.innerText))?.click()`);
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: URL });
for (let i = 0; i < 90; i++) { if (await ev(`document.querySelectorAll('button').length > 5`).catch(() => false)) break; await sleep(1000); }
await sleep(3000); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`); await closeStart(); await sleep(500);
console.log('buttons:', await ev(`[...document.querySelectorAll('button,[role=tab],summary')].map(b => (b.getAttribute('aria-label') || b.innerText || b.title || '').trim().slice(0, 28)).filter(Boolean).slice(0, 60).join(' | ')`));
// open Cost and time
const opened = await ev(`(() => { const b = [...document.querySelectorAll('button,[role=tab],summary,a')].find(x => /cost and time|^cost/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '') + ' ' + (x.title || ''))); if (!b) return 'none'; b.click(); return (b.innerText || b.getAttribute('aria-label') || '').slice(0, 40) })()`);
console.log('opened:', opened); await sleep(1500);
ok('Cost drawer has the Your own prices block', await ev(`!!document.querySelector('[data-ownprices]')`));
await ev(`const d = document.querySelector('[data-ownprices]'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }) }`); await sleep(600);
const keys = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-price-input]')].map(i => [i.dataset.priceInput, i.placeholder, i.getAttribute('aria-label')]))`));
console.log('price lines:', JSON.stringify(keys));
ok('priced lines are listed', keys.length > 0, String(keys.length));
const total = () => ev(`(() => { const t = document.body.innerText, i = t.toUpperCase().indexOf('TO SET UP'); return i < 0 ? '' : t.slice(i, i + 24).split(String.fromCharCode(10)).slice(0, 2).join(' ') })()`);
const t0 = await total(); console.log('total before:', t0); await shot('live-0-before');
const k = keys[0]?.[0], guess = keys[0]?.[1];
await setPrice(k, '120'); await sleep(1200);
ok('line marked (your figure)', await ev(`!!document.querySelector('[data-priceown="${k}"] b') && /your figure/.test(document.querySelector('[data-priceown="${k}"]').innerText)`));
const t1 = await total(); console.log('total after 120:', t1, '(guess was', guess + ')'); ok('total changed', t1 !== t0, `${t0} -> ${t1}`);
await ev(`document.querySelector('[data-ownprices]').scrollIntoView({ block: 'center' })`); await sleep(400); await shot('live-1-your-figure-line-120');
// reload keeps it (the page autosaves to local storage)
await sleep(1500); await send('Page.reload'); await sleep(2000);
for (let i = 0; i < 90; i++) { if (await ev(`document.querySelectorAll('button').length > 5`).catch(() => false)) break; await sleep(1000); }
await sleep(3000); await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`); await closeStart(); await sleep(500);
await ev(`(() => { const b = [...document.querySelectorAll('button,[role=tab],summary,a')].find(x => /cost and time|^cost/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '') + ' ' + (x.title || ''))); if (b) b.click() })()`); await sleep(1500);
await ev(`const d = document.querySelector('[data-ownprices]'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }) }`); await sleep(500);
ok('after reload the line is still (your figure) at 120', await ev(`document.querySelector('[data-price-input="${k}"]')?.value === '120' && /your figure/.test(document.querySelector('[data-priceown="${k}"]')?.innerText ?? '')`));
const t2 = await total(); ok('total after reload equals total before reload', t2 === t1, `${t1} vs ${t2}`);
await shot('live-2-after-reload-kept');
// undo: the page's Undo button (the override was typed before the reload, so undo history is gone; use "Use guess" and the undo button for a fresh edit)
await setPrice(k, '77'); await sleep(1000);
await ev(`[...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Undo')?.click()`); await sleep(1000);
ok('Undo puts the 120 back', await ev(`document.querySelector('[data-price-input="${k}"]')?.value === '120'`));
await ev(`document.querySelector('[data-price-reset="${k}"]')?.click()`); await sleep(1000);
ok('Use guess puts the guess back (no your-figure mark)', await ev(`!/your figure/.test(document.querySelector('[data-priceown="${k}"]')?.innerText ?? '')`));
const t3 = await total(); ok('total back to the original', t3 === t0, `${t0} vs ${t3}`);
await ev(`document.querySelector('[data-ownprices]')?.scrollIntoView({ block: 'center' })`); await sleep(400); await shot('live-3-guess-back');
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); ch.kill(); process.exit(fails ? 1 : 0);
