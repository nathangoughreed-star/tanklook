// Headless build-B fish pictures (method row 58): starts its own vite dev server and headless Chrome, opens /?photoart and runs
// scripts/fish-shots.js for each fish, so no Browser pane, no launch.json server and no hand steps. Shots land in shots/ as usual.
//   node scripts/fish-autoshot.mjs <id>:<tl_mm> [<id>:<tl_mm> ...] [--tag T] [--views side,top] [--url http://localhost:5197/] [--behind <species>]
// --url reuses a running dev server instead of starting one. Prints one JSON line: {"ok":[files...],"fail":[...]}.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const fish = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))).map(a => { const [id, tl] = a.split(':'); return { id, tl: +tl }; });
if (!fish.length || fish.some(f => !f.id || !(f.tl > 0))) { console.error('usage: node scripts/fish-autoshot.mjs <id>:<tl_mm> ... [--tag T] [--views a,b] [--url U]'); process.exit(2); }
const TAG = opt('--tag') ?? '', VIEWS = (opt('--views') ?? 'face,face34,user,user2').split(','), sleep = ms => new Promise(r => setTimeout(r, ms));
// free ports from the OS: two runs at once (batch builder + a hand run, 2026-11-24) drew the same random port, and one drove the
// other's page, so the betta was measured and shot as the angelfish
import { createServer } from 'node:net';
const freePort = () => new Promise(r => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const VPORT = await freePort(), CPORT = await freePort();
const BASE = opt('--url') ?? `http://localhost:${VPORT}/`;
const kids = [], profiles = [];   // profiles: temp Chrome user-data dirs, removed on exit (1145 stale fishshot-* dirs filled the disk, 2026-12-11)
const done = code => { for (const k of kids) { try { process.platform === 'win32' ? spawn('taskkill', ['/pid', String(k.pid), '/T', '/F'], { stdio: 'ignore' }) : k.kill(); } catch {} } setTimeout(() => { for (const d of profiles) try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exit(code); }, 800); };
mkdirSync('shots', { recursive: true });
process.on('exit', () => { for (const d of profiles) try { rmSync(d, { recursive: true, force: true }); } catch {} });   // also after a crash

if (!opt('--url')) kids.push(spawn('npx', ['vite', '--port', String(VPORT), '--strictPort'], { stdio: 'ignore', shell: true }));
const up = async (url, ms) => { const t = Date.now(); while (Date.now() - t < ms) { try { if ((await fetch(url)).ok) return true; } catch {} await sleep(500); } return false; };
if (!await up(BASE, 60000)) { console.log(JSON.stringify({ ok: [], fail: ['dev server did not start at ' + BASE] })); done(1); }
else {
  const profile = process.env.TEMP + '/fishshot-' + Date.now(); profiles.push(profile);
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${CPORT}`, '--window-size=1400,900',
    '--user-data-dir=' + profile, '--no-first-run', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'], { stdio: 'ignore' });
  kids.push(ch);
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${CPORT}/json`)).json(); if (tabs.length) break; } catch {} await sleep(500); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++n; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.error || !r.result) throw new Error('CDP: ' + JSON.stringify(r.error ?? r).slice(0, 300));   // e.g. a page reload mid-evaluate
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const waitFor = async (expr, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(700); } return false; };
  const ok = [], fail = [];
  // the first navigate after a server start can land on / without the flag (handoff quirk): navigate until the flag is there
  for (let i = 0; i < 3; i++) { await send('Page.navigate', { url: BASE + '?photoart' }); if (await waitFor(`location.search.includes('photoart') && !!window.__gb?.viewer`, 90000)) break; }
  await sleep(4000);
  if (!await ev(`location.search.includes('photoart')`).catch(() => false)) fail.push('page never kept ?photoart');
  else for (const f of fish) {
    try {
      const MODES = (opt('--modes') ?? 'full').split(',');   // full | nofront | notop | noproj : hide the projected face layers (BB5 probe)
      for (const mode of MODES) {
        const hide = `(() => { const vp = __gb.viewer.active[0] ?? __gb.viewer; let i = 0; const out = []; const M = '${mode}'; const hs = M.startsWith('h') ? M.slice(1).split('_').map(Number) : []; (__gb.viewer.scene ?? vp.scene).traverse(o => { if (o.isMesh && o.geometry?.attributes?.position && o.geometry.attributes.position.count > 6) { const k = i++; if (hs.includes(k)) o.visible = false; const m = o.material; if (M === 'list') { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; out.push(k + ' n=' + o.geometry.attributes.position.count + ' ro=' + o.renderOrder + ' mat=' + (m?.type) + ' tr=' + m?.transparent + ' col=' + (m?.color?.getHexString?.()) + ' map=' + !!m?.map + ' uv1=' + !!o.geometry.attributes.uv1 + ' bb=' + [bb.min.x, bb.max.x, bb.min.y, bb.max.y].map(v => v.toFixed(2)).join(',') + ' sc=' + o.parent?.scale?.x?.toFixed?.(0)); } } }); return out.join('\\n'); })()`;
        for (const view of VIEWS) {
          await ev(`import('/scripts/fish-shots.js').then(m => { m.VIEWS.user = { yaw: 0, az: 90, el: 55, z: 2.6 }; m.VIEWS.user2 = { yaw: 0, az: 90, el: 75, z: 2.6 }; return 1; })`);
          await ev(`import('/scripts/fish-shots.js').then(m => m.shootFish(${JSON.stringify(f.id)}, ${f.tl}, ${JSON.stringify({ tag: TAG + '-' + mode, views: [view] })}))`);
          if (mode !== 'full') {
            console.error(mode, view, await ev(hide));
            const nm = `${f.id}-${view}-${TAG}-${mode}`;
            await ev(`(async () => { const v = __gb.viewer, c = v.renderer.domElement; for (let i = 0; i < 3; i++) { v.dirty = true; v.draw(); await new Promise(r => setTimeout(r, 300)); } v.dirty = true; v.draw(); const url = c.toDataURL('image/png'); const blob = await (await fetch(url)).blob(); const r = await fetch('/__shot?name=' + encodeURIComponent(${JSON.stringify(nm)}), { method: 'POST', body: blob }); return r.status; })()`);
          }
          ok.push(f.id + '-' + view + '-' + mode);
        }
      }
    }
    catch (e) { fail.push(f.id + ': ' + e.message); }
  }
  console.log(JSON.stringify({ ok, fail }));
  ws.close(); done(fail.length ? 1 : 0);
}
