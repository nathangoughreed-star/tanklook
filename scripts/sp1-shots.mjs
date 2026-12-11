// Lane SP1 (R269): "stock photo" tank scenes. Builds each spec in the live app code (starter layouts, applyCount, store), saves the scene JSON and a 1920x1080 PNG.
//   node scripts/sp1-shots.mjs url=http://localhost:5183/ ids=08,01 [out=research/stock-photos]
// Needs a dev server already running at url. Headless Edge / Chrome over CDP, one browser at a time (run through scripts/lowprio.ps1).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SPECS } from './sp1-specs.mjs';

const opt = (k, d) => process.argv.slice(2).find(a => a.startsWith(k + '='))?.slice(k.length + 1) ?? d;
const URL0 = opt('url', 'http://localhost:5183/'), OUT = opt('out', 'research/stock-photos'), IDS = opt('ids', '').split(',').filter(Boolean);
const only = IDS.length ? SPECS.filter(s => IDS.includes(s.id)) : SPECS;
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const BROWSERS = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
const exe = process.env.BROWSER_EXE ?? BROWSERS.find(existsSync);
const profile = tempProfile('sp1-');
const proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

// Page side: build one spec into the store. Runs inside the app (dynamic imports of the app's own modules).
const BUILD = `async (spec) => {
  const { store, viewer } = window.__gb;
  const base = (await import('/src/examples/' + spec.base + '.json')).default;
  const { parseScene } = await import('/src/scene/validate.ts');
  const { regenerate } = await import('/src/scene/starter.ts');
  const { applyCount } = await import('/src/scene/stockEdit.ts');
  const { getSpecies } = await import('/src/data/species.ts');
  const { scene } = parseScene(JSON.parse(JSON.stringify(base)));
  const S = scene.tanks[0], IN = 25.4;
  scene.tanks = [S]; scene.active = 0; scene.name = spec.name; scene.units = 'in';
  const [L, D, H] = spec.tank; S.tank = { L: L * IN, H: H * IN, D: D * IN }; delete S.customTank; delete S.product; delete S.integrated;
  S.water.salt = !!spec.salt; Object.assign(S.water, spec.water ?? {}); S.water.on = true; S.water.level = 1;
  S.layout = { id: spec.layout.id, seed: spec.layout.seed ?? 1, dens: { hard: 2, plant: 2, animal: 0, ...(spec.layout.dens ?? {}) }, ...(spec.layout.comp ? { comp: spec.layout.comp } : {}), ground: true };
  if (spec.substrate) Object.assign(S.substrate, spec.substrate);
  S.fish = []; S.items = []; S.patches = []; S.terrain = { on: false, cols: 7, rows: 4, h: [], pools: [] };
  if (spec.backdrop) S.backdrop = spec.backdrop; else S.backdrop = { kind: 'none', depth: 50, seed: 1 };
  regenerate(S, 'all', 1);
  if (spec.stoneScale) for (const it of S.items) if (it.kind === 'stone') it.size *= spec.stoneScale;
  if (spec.itemsKeep) S.items = S.items.filter(spec.itemsKeep);
  let nextId = 5000;
  for (const [sp, n, o] of spec.fish) { const s = getSpecies(sp); if (!s) throw new Error('no species ' + sp); applyCount(S, s, () => n, undefined, { first: nextId, seed: (o?.seed ?? 7) + nextId, pct: o?.pct ?? 100 }); nextId += 200; }
  if (spec.tls) for (const [sp, tl] of spec.tls) for (const f of S.fish) if (f.species === sp) f.tl = tl * IN;
  if (spec.fishBox) { let k = 1; for (const f of S.fish) { const b = spec.fishBox[f.species]; if (!b) continue; const r = a => { k++; const v = Math.sin(k * 12.9898 + f.id * 78.233) * 43758.5453; return v - Math.floor(v); };
    f.x = (b[0] + r() * (b[1] - b[0])) * S.tank.L; f.y = (b[2] + r() * (b[3] - b[2])) * S.tank.H; if (b[4]) f.depth = (b[4][0] + r() * (b[4][1] - b[4][0])) * S.tank.D; } }
  Object.assign(S.light, spec.light ?? {});
  S.condition = { level: spec.algae ?? 0 };
  if (spec.grow) S.grow = { ...S.grow, ...spec.grow };
  if (spec.stand) Object.assign(S.stand, spec.stand);
  if (spec.wall) Object.assign(S.wall, spec.wall);
  if (spec.render) Object.assign(S.render, spec.render);
  if (spec.lid) S.lid = spec.lid;
  if (!spec.gear) { S.tech = { rows: Object.fromEntries(['filter','heater','chiller','co2','ferts','air','uv','skimmer','flow','ato','surfskim'].map(k => [k, 'none'])), heaters: [], filters: [] }; S.stockFirst = true; }
  S.person = { ...S.person, show: false };
  S.camera = { ...S.camera, ...spec.camera };
  store.replace(scene);
  await new Promise(r => setTimeout(r, 400));
  return { fish: S.fish.length, items: S.items.map(i => i.variant).join(','), json: JSON.stringify(store.scene) };
}`;
const FULLSCREEN = `(() => { const h = window.__gb.viewer.host; if (!window.__sp1css) { const st = document.createElement('style'); st.textContent =
  'body > * { visibility: hidden !important } ' + '#__sp1host, #__sp1host * { visibility: visible !important }'; document.head.appendChild(st); window.__sp1css = 1; }
  let n = h; while (n && n !== document.body) { n.style.setProperty('position', 'fixed', 'important'); n.style.setProperty('inset', '0', 'important'); n.style.setProperty('width', '100vw', 'important'); n.style.setProperty('height', '100vh', 'important'); n.style.setProperty('z-index', '99999', 'important'); n.style.setProperty('visibility', 'visible', 'important'); n.style.setProperty('margin', '0', 'important'); n.style.setProperty('padding', '0', 'important'); n.style.setProperty('transform', 'none', 'important'); n = n.parentElement; }
  h.id = '__sp1host'; window.dispatchEvent(new Event('resize')); return h.getBoundingClientRect().width + 'x' + h.getBoundingClientRect().height; })()`;
try {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(100);
  await sleep(300);
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') log('PAGE EXC', (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300)); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') log('PAGE ERR', m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300)); const p = m.id && pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  const ev = async expression => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  await s('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url: URL0 }); await sleep(7000);
  log('dismiss', await ev(`(() => { const b = [...document.querySelectorAll('button,a,[role=button]')].find(e => e.textContent.trim() === 'Just look around'); if (b) b.click(); return !!b; })()`)); await sleep(1500);
  await ev(`(${BUILD})(${JSON.stringify(only[0])})`); await ev(FULLSCREEN); await sleep(10000); // warm-up: the first scene after a load draws blank
  for (const sp of only) {
    log('build', sp.id, sp.name);
    const r = await ev(`(${BUILD})(${JSON.stringify(sp)})`);
    log('  fish', r.fish, 'items', r.items.split(',').length);
    writeFileSync(join(OUT, `${sp.id}-${sp.slug}.json`), JSON.stringify(JSON.parse(r.json), null, 1));
    if (opt('full', '1') === '1') log('  full', await ev(FULLSCREEN)); await sleep(9000);
    const { data } = await s('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${sp.id}-${sp.slug}.png`), Buffer.from(data, 'base64')); log('  saved', sp.id);
  }
} finally { proc.kill(); }
process.exit(0);
