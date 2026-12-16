// R279 stage 1 driver: danio pulse turn (variant D) BEFORE vs AFTER the ?pulsebend flag, through the bodyFlex.ts shader mirror, 400 ms at 2 ms. 
// node --experimental-strip-types scripts/r279-bend-stage1.mjs <out.json>; then python -I scripts/r279-bend-stage1.py <out.json> <ref-compare-png> <out.png>
import { writeFileSync } from 'node:fs';
const root = 'file:///C:/Users/nreed/Glass-Box-r279/src/behavior/';
const out = {};
for (const mode of ['before', 'after']) {
  globalThis.window = { __pulseVar: 'D', __pulseBend: mode === 'after' };
  const { makePulse } = await import(root + 'pulseTurn.ts?v=' + mode);
  const { lateral } = await import(root + 'bodyFlex.ts?v=' + mode);
  for (const [dphi, spd] of [[48, 2], [48, 0.5], [90, 2], [25, 2]]) {
    const c = makePulse(1); const P = { curl: 0, bend: 0, yaw: 0, calm: 1 };
    c.start(0, dphi, 0, spd, true);
    const rows = []; const dt = 0.002;
    for (let k = 0; k < 200; k++) {
      c.step(0, dt); P.curl = 0; P.bend = 0; P.yaw = 0; P.calm = 1; c.pose(0, P);
      const fi = { calm: 0, thrust: 0, und: 0, bend: P.bend, curl: P.curl, ss: 0, beat: 1 };
      const fb = { calm: P.calm, thrust: -1, und: 0, bend: P.bend, curl: P.curl, ss: 0, beat: 1 };   // m2 = the same pose WITH the ordinary tail beat (calm fades through the pulse and returns), for the twitch metric
      rows.push({ t: (k + 1) * dt, m2: Array.from({ length: 41 }, (_, i) => lateral(fb, 50, i / 40, (k + 1) * dt)), m: Array.from({ length: 41 }, (_, i) => lateral(fi, 50, i / 40, 0)) });
    }
    out[`${mode}_${dphi}_${spd}`] = rows;
  }
}
writeFileSync(process.argv[2], JSON.stringify(out));
