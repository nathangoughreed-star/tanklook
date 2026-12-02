// FA1: tank-look side shots of each live build-B fish. node shots.mjs PORT OUTDIR TAG [species,list] [times]
// One fish, 72 in tank, side-on, swim shader at fixed times, calm 1 (cruising) unless --calm.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { open, sleep } from './cdp.mjs';
const [PORT, OUT, TAG, SPS = '', TIMES = '3.1,7.3', CALM = '1'] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const live = Object.keys(JSON.parse(readFileSync('src/data/fishLive.json', 'utf8')).live);
const list = SPS ? SPS.split(',') : live, times = TIMES.split(',').map(Number);
const { ev, close } = await open(`http://localhost:${PORT}/`, 1100, 760);
try {
  for (const sp of list) {
    const len = await ev(`(() => { const d = (window.__gb.species ?? null); return 0; })()`);
    await ev(`(() => { const gb = __gb, v = gb.viewer; if (v.__scan) v.scanMovers = v.__scan; v.swim = true; v.sway = false;
      gb.store.update(s => { const t = s.tanks[s.active]; t.tank = { L: 72 * 25.4, H: 24 * 25.4, D: 24 * 25.4 }; t.fish = [{ id: 901, species: '${sp}', x: 0.5 * t.tank.L, y: 0.5 * t.tank.H, depth: 0.5 * t.tank.D, yaw: 0, pitch: 0, roll: 0, bend: 0 }]; t.camera = { ...t.camera, az: 0, el: 0, zoom: 1 }; }); return 1; })()`);
    await sleep(3500);
    // zoom to fit: read the fish's body length (mm) from the roam spec and set zoom so it spans ~60 % of the 1100 px frame
    const L = await ev(`(() => { let L = 0; __gb.viewer.vps.forEach(vp => vp.scene && vp.scene.traverse(o => { if (o.userData && o.userData.roam) L = o.userData.roam.spec.len; })); return L; })()`);
    await ev(`(() => { const gb = __gb; gb.store.update(s => { const t = s.tanks[s.active]; t.camera = { ...t.camera, az: 0, el: 0, zoom: ${28 * 50} / ${L || 100} * 0.85 }; }); return 1; })()`);
    await sleep(1500);
    await ev(`(() => { const v = __gb.viewer; v.__scan = v.scanMovers; v.drifters.length = 0; v.crawlers.length = 0; v.clingers.length = 0; v.scanMovers = () => {}; return 1; })()`);
    for (const T of times) {
      const url = await ev(`(async () => { const v = __gb.viewer, c = v.renderer.domElement; v.swim = true; v.lastInput = performance.now();
        const roots = []; v.vps.forEach(vp => vp.scene && vp.scene.traverse(o => { if (o.userData && ("calm" in o.userData || o.userData.roam)) roots.push(o); })); roots.forEach(o => { o.userData.calm = ${CALM}; Object.assign(o.userData, ${process.env.UD || "{}"}); });
        for (let i = 0; i < 3; i++) { v.swayAt = 0; v.swayT = ${T} * 1000; v.roamT = v.swayT; v.dirty = true; v.draw(); await new Promise(r => setTimeout(r, 120)); }
        v.swayAt = 0; v.swayT = ${T} * 1000; v.roamT = v.swayT; v.dirty = true; v.draw(); return c.toDataURL('image/png'); })()`);
      writeFileSync(join(OUT, `${sp}-${TAG}-t${T}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log('shot', sp, L);
  }
} catch (e) { console.log('ERR', e.message); } finally { close(); process.exit(0); }
