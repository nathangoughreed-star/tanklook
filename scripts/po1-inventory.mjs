// PO1 scene inventory (R300): what a scene actually submits, by kind, and how much of the plant index is removable (P-G1 gate).
//   node scripts/po1-inventory.mjs --dist dist-perf-base --scenes stress=research/perf/stress-scene.json,planted=src/examples/planted.json --dir research/perf/po1/inventory
// Page side reads only (no scene change). Per scene: meshes / triangles / calls by kind (plant, fish, hardscape, other), the top plant
// meshes by triangles, and for every plant mesh the triangles whose three vertices all have shader growth state s <= 0 at the mesh's
// current growth (exact float32 GROW_VERT semantics, handoff section 3), i.e. the triangles P-G1 could drop. Also unique index buffers
// (shared buffers counted once) and the settings the scene was drawn with (quality level, fx, canvas).
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-perf-base'), DIR = opt('dir', 'research/perf/po1/inventory'), W = 1050, H = 850;
const SCENES = opt('scenes').split(',').map(s => s.split('='));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(DIST, p); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);

const PAGE = `(() => {
  const v = __gb.viewer, f = Math.fround, out = { kinds: {}, plants: [], uniqIdx: 0 }, seen = new Set();
  const kindOf = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material, u = (m && m.userData) || {};
    return u.plantClip || o.geometry?.attributes?.aGrow ? 'plant' : u.fish || u.fishCard || o.userData.swimmer || o.userData.roam ? 'fish' : u.solid ? 'hardscape' : 'other'; };
  const sc = v.vps[0].scene; let n = 0;
  sc.traverse(o => {
    if (!o.isMesh || !o.visible) return; n++;
    const g = o.geometry, idx = g.index, tri = (idx ? idx.count : g.attributes.position.count) / 3, k = kindOf(o);
    const K = out.kinds[k] ??= { meshes: 0, tris: 0 }; K.meshes++; K.tris += tri * (o.isInstancedMesh ? o.count : 1);
    if (k === 'other') { const m = Array.isArray(o.material) ? o.material[0] : o.material, key = [o.parent?.name || o.parent?.type, m?.type, Object.keys(o.userData).slice(0, 4).join('+'), Object.keys(m?.userData || {}).slice(0, 3).join('+'), o.isInstancedMesh ? 'inst' : '', m?.transparent ? 'transp' : ''].join(' | '); const e = (out.otherBy ??= {})[key] ??= { meshes: 0, tris: 0, maxTris: 0 }; e.meshes++; e.tris += tri * (o.isInstancedMesh ? o.count : 1); e.maxTris = Math.max(e.maxTris, tri); }
    if (k !== 'plant' || !g.attributes.aGrow || !idx) return;
    if (!seen.has(idx)) { seen.add(idx); out.uniqIdx += idx.count; }
    const T = g.attributes.aGrow.array, N = g.attributes.aGrow.count, u = f(g.userData.growth ?? (g.attributes.aGrowth ? g.attributes.aGrowth.array[0] : 1));
    const s = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = T[i * 4], w = T[i * 4 + 1], e = T[i * 4 + 2], c = T[i * 4 + 3]; let q = w > 0 ? f(f(u - a) / w) : u >= a ? 1 : -1; if (e > 0.5 && e < 2.5 && ((e < 1.5) === (u >= c))) q = -1; s[i] = q; }
    const I = idx.array; let dead = 0, mixed = 0, full = 0;
    for (let t = 0; t < I.length; t += 3) { const a = s[I[t]], b = s[I[t + 1]], c = s[I[t + 2]]; if (a <= 0 && b <= 0 && c <= 0) dead++; else if (a >= 1 && b >= 1 && c >= 1) full++; else mixed++; }
    out.plants.push({ name: o.name || o.parent?.name || '', species: o.userData.species ?? o.parent?.userData?.species ?? null, growth: u, tris: I.length / 3, dead, mixed, full, verts: N });
  });
  const P = out.plants; out.plantMeshes = P.length; out.plantTris = P.reduce((a, p) => a + p.tris, 0); out.plantDeadTris = P.reduce((a, p) => a + p.dead, 0);
  out.plantMixedTris = P.reduce((a, p) => a + p.mixed, 0); out.plantFullTris = P.reduce((a, p) => a + p.full, 0);
  out.growthHist = P.reduce((h, p) => { const b = (Math.round(p.growth * 10) / 10).toFixed(1); h[b] = (h[b] || 0) + 1; return h; }, {});
  out.top = [...P].sort((a, b) => b.tris - a.tris).slice(0, 12);
  out.bySpecies = P.reduce((h, p) => { const k = String(p.species ?? p.name); const e = h[k] ??= { meshes: 0, tris: 0, dead: 0 }; e.meshes++; e.tris += p.tris; e.dead += p.dead; return h; }, {});
  out.otherBy = Object.fromEntries(Object.entries(out.otherBy || {}).sort((a, b) => b[1].tris - a[1].tris).slice(0, 12)); out.plants = undefined; out.meshes = n;
  out.render = { level: __gb.viewer.renderer.info.render.calls, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], ratio: v.renderer.getPixelRatio(), fx: window.__fx?.get() };
  return out;
})()`;

mkdirSync(DIR, { recursive: true });
for (const [name, path] of SCENES) {
  const profile = tempProfile('po1i-'); let proc, ws;
  try {
    proc = spawn(exe, ['--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
    const pf = join(profile, 'DevToolsActivePort'); for (let i = 0; i < 300 && !existsSync(pf); i++) await sleep(100);
    const [port, p] = readFileSync(pf, 'utf8').trim().split('\n');
    ws = new WebSocket(`ws://127.0.0.1:${port}${p}`); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
    let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); const q = m.id && pend.get(m.id); if (q) { pend.delete(m.id); m.error ? q.rej(new Error(m.error.message)) : q.res(m.result); } };
    const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, q) => send(m, q, sessionId); await s('Page.enable'); await s('Runtime.enable'); await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const ev = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, timeout: 600000 }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    await s('Page.navigate', { url: base }); await ev(`localStorage.clear(); localStorage.setItem('tanklook.scene', ${JSON.stringify(readFileSync(path, 'utf8'))}); 1`);
    await s('Page.navigate', { url: base });
    for (let i = 0; i < 300; i++) { if (await ev('!!window.__gb && __gb.viewer.renderer.info.render.calls > 0')) break; await sleep(200); }
    for (let i = 0; i < 300; i++) { if (await ev('!__gb.viewer.reveal && !__gb.viewer.needsBuild')) break; await sleep(200); }
    for (let i = 0; i < 40; i++) { await ev("[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Done')?.click(); 1"); await sleep(500); if (await ev(`__gb.viewer.renderer.domElement.width > ${Math.round(W * 0.85)}`)) break; }
    await sleep(2000); await ev('__gb.viewer.draw(); 1');
    const r = await ev(PAGE); writeFileSync(join(DIR, `${name}.json`), JSON.stringify(r, null, 1));
    console.log(name, 'meshes', r.meshes, JSON.stringify(r.kinds), 'plantTris', r.plantTris, 'dead', r.plantDeadTris, 'mixed', r.plantMixedTris, 'growth', JSON.stringify(r.growthHist));
  } catch (e) { console.log(name, 'FAILED', e.message.split('\n')[0]); }
  finally { try { ws?.close(); } catch { /* gone */ } try { proc?.kill(); } catch { /* gone */ } await sleep(800); try { rmSync(profile, { recursive: true, force: true }); } catch { /* busy */ } }
}
process.exit(0);
