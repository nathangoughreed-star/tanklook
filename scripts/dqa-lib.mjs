// DQA runner library (lane QA3, gh#10 batches DQA-01 / DQA-02): drive a LOCAL PRODUCTION build (or the deployed site, read-only) in a headless
// Edge/Chrome over the DevTools protocol, the way scripts/pr1-live-shots.mjs does, with a FRESH disposable profile per browser.
//   - serve(dir, port)            static server for dist/ (localhost only)
//   - Browser.launch({name,...})  fresh profile under the temp folder, sandbox ON, ends the browser on exit (edge-reap.mjs)
//   - tab.click / clickText / type / key use real mouse and keyboard events (no Store calls, no production handles)
//   - tab.storage()               reads the isolated profile's localStorage (all keys) for the page's origin
//   - Browser.download dir        Browser.setDownloadBehavior; files land in <dir>
//   - tab.inject(src)             Page.addScriptToEvaluateOnNewDocument (fault injection only; label such cases "injected")
// Use: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/dqa-run.mjs <case>
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { reapOnExit, killProfile } from './edge-reap.mjs';

export const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };

export function serve(dir, port) {
  const srv = createServer((req, res) => {
    let p = decodeURIComponent((req.url || '/').split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    let f = normalize(join(dir, p)); if (!f.startsWith(normalize(dir))) { res.writeHead(403); return res.end(); }
    if (!existsSync(f) || statSync(f).isDirectory()) f = join(dir, 'index.html');
    res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); res.end(readFileSync(f));
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}

const EXES = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];

export class Browser {
  static async launch({ name = 'dqa', exe = EXES.find(existsSync), profile, args = [], downloadDir } = {}) {
    profile ??= tempProfile(`dqa-${name}-`);
    reapOnExit(profile);
    const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-port=0', `--user-data-dir=${profile}`, ...args, 'about:blank'], { stdio: 'ignore' });
    const portFile = join(profile, 'DevToolsActivePort');
    let port, path;
    for (let i = 0; i < 300 && !path; i++) { await sleep(100); try { [port, path] = readFileSync(portFile, 'utf8').trim().split(/\r?\n/); } catch { /* not written yet or locked */ } }
    const b = new Browser(profile, proc, `ws://127.0.0.1:${port}${path}`);
    await b.ready();
    if (downloadDir) { mkdirSync(downloadDir, { recursive: true }); b.downloadDir = downloadDir; await b.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir, eventsEnabled: true }); }
    return b;
  }
  constructor(profile, proc, url) { this.profile = profile; this.proc = proc; this.url = url; this.id = 0; this.pending = new Map(); this.listeners = []; this.tabs = []; }
  async ready() {
    this.ws = new WebSocket(this.url);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data), p = m.id && this.pending.get(m.id);
      if (p) { this.pending.delete(m.id); m.error ? p.rej(new Error(`${m.error.message}`)) : p.res(m.result); } else for (const l of this.listeners) l(m);
    };
  }
  send(method, params = {}, sessionId) { return new Promise((res, rej) => { const i = ++this.id; this.pending.set(i, { res, rej }); this.ws.send(JSON.stringify({ id: i, method, params, sessionId })); }); }
  async version() { return (await this.send('Browser.getVersion')).product; }
  /** open a tab; viewport {w,h,mobile}; inject = scripts run before any page script on every document */
  async tab(url = 'about:blank', { w = 1400, h = 1000, mobile = false, inject = [], label = 'tab' } = {}) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const t = new Tab(this, targetId, sessionId, label); this.tabs.push(t);
    await t.init({ w, h, mobile });
    for (const s of inject) await t.inject(s);
    if (url !== 'about:blank') await t.goto(url);
    return t;
  }
  close() { try { this.ws?.close(); } catch {} killProfile(this.profile); }
}

export class Tab {
  constructor(b, targetId, sessionId, label) { this.b = b; this.targetId = targetId; this.sid = sessionId; this.label = label; this.console = []; this.trace = []; this.closed = false; this.shots = 0; }
  send(m, p) { return this.b.send(m, p, this.sid); }
  async init({ w, h, mobile }) {
    await this.send('Page.enable'); await this.send('Runtime.enable'); await this.send('Log.enable');
    await this.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    this.viewport = `${w}x${h}${mobile ? ' (mobile emulation)' : ''}`;
    await this.send('Page.setLifecycleEventsEnabled', { enabled: true }).catch(() => {});
    this.dialogs = [];
    this.b.listeners.push(m => {
      if (m.sessionId !== this.sid) return;
      if (m.method === 'Page.javascriptDialogOpening') {   // a real dialog the page opened (e.g. the share-link prompt): recorded, then answered OK like a person would
        this.dialogs.push({ type: m.params.type, message: m.params.message, defaultPrompt: m.params.defaultPrompt }); this.log(`dialog ${m.params.type}: ${m.params.message.slice(0, 80)}`);
        this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      }
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(m.params.type)) this.console.push(`${m.params.type}: ${m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300)}`);
      if (m.method === 'Runtime.exceptionThrown') this.console.push(`exception: ${(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300)}`);
      if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) this.console.push(`log-${m.params.entry.level}: ${m.params.entry.text} ${m.params.entry.url ?? ''}`.slice(0, 300));
    });
  }
  log(s) { this.trace.push(`[${this.label}] ${s}`); console.log(`  [${this.label}] ${s}`); }
  inject(src) { return this.send('Page.addScriptToEvaluateOnNewDocument', { source: src }); }
  async ev(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(expr.slice(0, 100) + ' :: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 300));
    return r.result.value;
  }
  async goto(url, { wait = true } = {}) {
    this.log(`navigate ${url}`); await this.send('Page.navigate', { url });
    if (wait) await this.waitApp();
  }
  /** the shell is up: header Save button or the Start sheet is there */
  async waitApp(ms = 120000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { if (await this.ev(`document.querySelectorAll('button').length > 5`).catch(() => false)) break; await sleep(500); }
    await sleep(2500);
  }
  /** the build string: the footer tag's title as seen at load (the shell later hides it) and /version.json of the served origin */
  async build() { return this.ev(`(async () => ({ domTitle: window.__qaBuildTitle || '', version: await fetch('/version.json', { cache: 'no-store' }).then(r => r.json()).catch(() => null), url: location.href }))()`); }
  /** upload a file through the page's <input type=file> (what the picker does) */
  async setFile(sel, path) {
    const { root } = await this.send('DOM.getDocument', {}); const { nodeId } = await this.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
    if (!nodeId) throw new Error('no ' + sel); this.log(`choose file ${path} for ${sel}`); await this.send('DOM.setFileInputFiles', { nodeId, files: [path] }); await sleep(800);
  }
  async text(sel = 'body') { return this.ev(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText || ''`); }
  async buttons(scope = 'document') { return this.ev(`[...${scope}.querySelectorAll('button,[role=tab],[role=menuitem],[role=switch],summary,a[href],input,select')].filter(e=>e.offsetParent!==null).map(b => (b.getAttribute('aria-label') || b.innerText || b.title || b.placeholder || b.value || '').trim().replace(/\\s+/g,' ').slice(0, 40)).filter(Boolean)`); }
  /** center of the first visible element matching selector (and, if text, whose label matches /text/i), scrolled into view */
  async locate(sel, text) {
    return this.ev(`(() => { const re = ${text ? `new RegExp(${JSON.stringify(text)}, 'i')` : 'null'};
      const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.disabled; })
        .filter(e => !re || [e.getAttribute('aria-label'), e.innerText, (e.innerText || '').split('\\n')[0], e.title, e.placeholder].some(f => f && re.test(f.trim())));
      const e = els[0]; if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, n: els.length, label: (e.getAttribute('aria-label') || e.innerText || e.title || '').trim().slice(0, 50) }; })()`);
  }
  async mouse(x, y, type = 'click') {
    this.nClicks = (this.nClicks ?? 0) + 1;
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  /** real mouse click on the first matching visible enabled element; throws if none */
  async click(sel, text, { optional = false } = {}) {
    const p = await this.locate(sel, text);
    if (!p) { if (optional) return false; throw new Error(`no visible enabled ${sel}${text ? ` /${text}/` : ''}; buttons: ${(await this.buttons()).slice(0, 50).join(' | ')}`); }
    this.log(`click ${sel}${text ? ` /${text}/` : ''} -> "${p.label}"${p.n > 1 ? ` (1 of ${p.n})` : ''}`);
    await this.mouse(p.x, p.y); await sleep(350); return true;
  }
  /** click the smallest visible element whose text matches (cards, rows and other non-button click targets) */
  async clickLabel(text, { optional = false } = {}) {
    const p = await this.ev(`(() => { const re = new RegExp(${JSON.stringify(text)}, 'i'); let best = null;
      for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || getComputedStyle(e).visibility === 'hidden') continue;
        if (!re.test(e.innerText || '')) continue; if (!best || (e.innerText || '').length < (best.innerText || '').length) best = e; }
      if (!best) return null; best.scrollIntoView({ block: 'center' }); const r = best.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 120), y: r.top + r.height / 2, label: (best.innerText || '').slice(0, 50) }; })()`);
    if (!p) { if (optional) return false; throw new Error(`no element /${text}/`); }
    this.log(`click label /${text}/ -> "${p.label.split(String.fromCharCode(10)).join(' / ')}"`); await this.mouse(p.x, p.y); await sleep(350); return true;
  }
  /** click the button /btn/ inside the smallest card whose text matches /card/ (e.g. the Add button of one plant tile) */
  async clickWithin(card, btn, { optional = false } = {}) {
    const p = await this.ev(`(() => { const re = new RegExp(${JSON.stringify(card)}, 'i'), rb = new RegExp(${JSON.stringify(btn)}, 'i'); let best = null, bb = null;
      for (const e of document.querySelectorAll('body *')) { if (!re.test(e.innerText || '')) continue;
        const b = [...e.querySelectorAll('button,[role=button],[role=switch]')].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !x.disabled && [x.getAttribute('aria-label'), x.innerText, x.title].some(f => f && rb.test(f.trim())); });
        if (b && (!best || (e.innerText || '').length < (best.innerText || '').length)) { best = e; bb = b; } }
      if (!bb) return null; bb.scrollIntoView({ block: 'center' }); const r = bb.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, label: (bb.getAttribute('aria-label') || bb.innerText || '').trim() }; })()`);
    if (!p) { if (optional) return false; throw new Error(`no button /${btn}/ in card /${card}/`); }
    this.log(`click /${btn}/ in card /${card}/ -> "${p.label}"`); await this.mouse(p.x, p.y); await sleep(450); return true;
  }
  clickText(text, opts) { return this.click('button,[role=tab],[role=menuitem],[role=switch],summary,a[href],.chip,.libopen,label', text, opts); }
  /** focus the input (real click) and replace its text by typing */
  async type(sel, value, text) {
    await this.click(sel, text);
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, commands: ['selectAll'] }); await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2 });
    await this.send('Input.insertText', { text: String(value) });
    this.log(`type "${value}" into ${sel}`); await sleep(200);
  }
  async key(key, code = key) { await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code }); await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code }); await sleep(250); }
  /** drag between two viewport points with real mouse events (orbit / slider) */
  async drag(x0, y0, x1, y1, steps = 12) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0 }); await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
    for (let i = 1; i <= steps; i++) { await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps, button: 'left', buttons: 1 }); await sleep(15); }
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 }); await sleep(300);
  }
  async shot(path) { const r = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); mkdirSync(join(path, '..'), { recursive: true }); writeFileSync(path, Buffer.from(r.data, 'base64')); this.log(`shot ${path}`); return path; }
  /** every localStorage key of this origin: { key: text } */
  storage() { return this.ev(`(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; })()`); }
  async waitFor(fn, ms = 10000, step = 250) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await this.ev(fn).catch(() => false)) return true; await sleep(step); } return false; }
  async front() { await this.b.send('Target.activateTarget', { targetId: this.targetId }); }
  /** closes the tab (Target.closeTarget: runs the page's unload path, so pagehide fires as for a user closing the tab) */
  async close() { this.closed = true; this.log('close tab'); await this.b.send('Target.closeTarget', { targetId: this.targetId }); await sleep(500); }
}

export function newestDownload(dir, after = 0) {
  const fs = readdirSync(dir).filter(f => !f.endsWith('.crdownload')).map(f => ({ f, t: statSync(join(dir, f)).mtimeMs })).filter(x => x.t >= after).sort((a, b) => b.t - a.t);
  return fs[0] ? join(dir, fs[0].f) : null;
}
export const writeJson = (p, o) => { mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, typeof o === 'string' ? o : JSON.stringify(o, null, 1)); };

export const BUILD_WATCH = `(() => { const f = () => { const b = document.getElementById('build'); if (b && b.title) window.__qaBuildTitle = b.title; }; new MutationObserver(f).observe(document, { subtree: true, childList: true, attributes: true }); document.addEventListener('DOMContentLoaded', f); })()`;
