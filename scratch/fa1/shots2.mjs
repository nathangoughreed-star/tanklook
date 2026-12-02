// FA1: live-sim shots of bottom / cling fish (crawl + cling sims left running). node shots2.mjs PORT OUTDIR TAG species,list
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, sleep } from './cdp.mjs';
const [PORT, OUT, TAG, SPS] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const { ev, close } = await open(`http://localhost:${PORT}/`, 1100, 760);
try {
  for (const sp of SPS.split(',')) {
    await ev(`(() => { const gb = __gb, v = gb.viewer; v.swim = true; v.sway = false;
      gb.store.update(s => { const t = s.tanks[s.active]; t.tank = { L: 36 * 25.4, H: 18 * 25.4, D: 18 * 25.4 }; t.fish = [{ id: 901, species: '${sp}', x: 0.5 * t.tank.L, y: 0.15 * t.tank.H, depth: 0.5 * t.tank.D, yaw: 0, pitch: 0, roll: 0, bend: 0 }]; t.camera = { ...t.camera, az: 0, el: 0, zoom: 1.0 }; }); return 1; })()`);
    await sleep(3000);
    for (let k = 0; k < 4; k++) {
      await sleep(2500);
      const url = await ev(`(async () => { const v = __gb.viewer, c = v.renderer.domElement; v.swim = true; v.lastInput = performance.now(); for (let i = 0; i < 3; i++) { v.dirty = true; v.draw(); await new Promise(r => setTimeout(r, 150)); } v.dirty = true; v.draw(); return c.toDataURL('image/png'); })()`);
      writeFileSync(join(OUT, `${sp}-${TAG}-k${k}.png`), Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log('shot', sp);
  }
} catch (e) { console.log('ERR', e.message); } finally { close(); process.exit(0); }
