// FA1: per-species fold inputs the live sim feeds while fish live in a tank. node stats.mjs PORT OUT.json SECONDS
import { writeFileSync, readFileSync } from 'node:fs';
import { open, sleep } from './cdp.mjs';
const [PORT, OUT, SECS = '60'] = process.argv.slice(2);
const live = Object.keys(JSON.parse(readFileSync('src/data/fishLive.json', 'utf8')).live);
const { ev, close } = await open(`http://localhost:${PORT}/`);
try {
  await ev(`(() => { const gb = __gb, sp = ${JSON.stringify(live)}; gb.viewer.swim = true;
    gb.store.update(s => { const t = s.tanks[s.active]; t.tank = { L: 144 * 25.4, H: 30 * 25.4, D: 36 * 25.4 }; t.fish = sp.map((k, i) => ({ id: 1000 + i, species: k, x: (0.05 + 0.9 * ((i % 12) + 0.5) / 12) * t.tank.L, y: (0.3 + 0.4 * ((i * 7) % 11) / 10) * t.tank.H, depth: (0.1 + 0.8 * Math.floor(i / 12) / 10) * t.tank.D, yaw: 0, pitch: 0, roll: 0, bend: 0 })); }); return 1; })()`);
  await sleep(25000);
  const n = await ev(`(() => { const r = []; __gb.viewer.vps.forEach(vp => vp.scene && vp.scene.traverse(o => { if (o.userData && o.userData.roam) r.push(o); })); window.__fa = r; window.__acc = {}; return r.length + ' ' + JSON.stringify(Object.keys(r[0]?.userData.roam.spec ?? {})); })()`);
  console.log('roam roots', n);
  const t0 = Date.now(); let k = 0;
  while (Date.now() - t0 < +SECS * 1000) {
    await ev(`(() => { for (const o of __fa) { const u = o.userData, id = u.roam.spec.kind ?? u.roam.spec.species ?? u.roam.spec.id, a = (__acc[id] ??= { n: 0, df: 0, dfHi: 0, fc: 0, fcHi: 0, ct: 0, fl: 0, calm: 0, flT: 0 });
      a.n++; a.df += u.dfold ?? 0; if ((u.dfold ?? 0) > 0.25) a.dfHi++; a.fc += u.finCalm ?? 0; if ((u.finCalm ?? 0) > 0.5) a.fcHi++; if ((u.contact ?? 0) > 0.2) a.ct++; if ((u.flare ?? 0) > 0.05) a.flT++; a.calm += u.calm ?? 1; } return 1; })()`);
    k++; await sleep(250);
  }
  const acc = await ev('__acc'); console.log('samples', k, 'species', Object.keys(acc).length);
  writeFileSync(OUT, JSON.stringify(acc, null, 1));
} catch (e) { console.log('ERR', e.message); } finally { close(); process.exit(0); }
