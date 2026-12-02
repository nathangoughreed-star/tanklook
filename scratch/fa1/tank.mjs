import { writeFileSync } from 'node:fs';
import { open, sleep } from './cdp.mjs';
const [PORT, OUT] = process.argv.slice(2);
const { ev, close } = await open(`http://localhost:${PORT}/`, 1400, 800);
try {
  await ev(`(() => { const gb = __gb, v = gb.viewer; v.swim = true; v.sway = false; const sp = ['oscar','oscar','kribensis','convict','angel','betta','jackdempsey','firemouth','peacock','neon'];
    gb.store.update(s => { const t = s.tanks[s.active]; t.tank = { L: 72 * 25.4, H: 24 * 25.4, D: 24 * 25.4 }; t.fish = sp.map((k, i) => ({ id: 900 + i, species: k, x: (0.15 + 0.7 * (i % 5) / 4) * t.tank.L, y: (0.45 + 0.3 * ((i * 3) % 5) / 4) * t.tank.H, depth: (0.3 + 0.4 * Math.floor(i / 5)) * t.tank.D, yaw: 0, pitch: 0, roll: 0, bend: 0 })); t.camera = { ...t.camera, az: 0, el: 0, zoom: 0.9 }; }); return 1; })()`);
  await sleep(30000);
  const url = await ev(`(async () => { const v = __gb.viewer, c = v.renderer.domElement; v.swim = true; v.lastInput = performance.now(); for (let i = 0; i < 3; i++) { v.dirty = true; v.draw(); await new Promise(r => setTimeout(r, 150)); } v.dirty = true; v.draw(); return c.toDataURL('image/png'); })()`);
  writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log('ok');
} catch (e) { console.log('ERR', e.message); } finally { close(); process.exit(0); }
