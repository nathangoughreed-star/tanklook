// R279 driver: runs src/behavior/pulseTurn.ts (variants A, D) at 2 ms through the bodyFlex.ts mirror. node --experimental-strip-types scripts/r279-bend-sim.mjs <out.json>; then python -I scripts/r279-bend-compare.py <out.json> <png>
import { writeFileSync } from 'node:fs';
const root = 'file:///C:/Users/nreed/Glass-Box-r279/src/behavior/';
const out = {};
for (const variant of ['A','D']) {
  globalThis.window = { __pulseVar: variant };
  const { makePulse } = await import(root + 'pulseTurn.ts?v=' + variant);
  const { lateral } = await import(root + 'bodyFlex.ts?v=' + variant);
  for (const dphi of [40, 48, 80]) {
    const c = makePulse(1); const P = { curl: 0, bend: 0, yaw: 0, calm: 1 };
    c.start(0, dphi, 0, 2, true);
    const rows = []; const dt = 0.002;
    for (let k = 0; k < 150; k++) { // 0..300 ms
      c.step(0, dt); P.curl = 0; P.bend = 0; P.yaw = 0; P.calm = 1; c.pose(0, P);
      const fi = { calm: 0, thrust: 0, und: 0, bend: P.bend, curl: P.curl, ss: 0, beat: 1 }; // beat wave off: pure pulse shape
      const m = Array.from({ length: 41 }, (_, i) => lateral(fi, 50, i / 40, 0));
      rows.push({ t: (k + 1) * dt, m, yawHead: c.yaw(0), P: { curl: P.curl, bend: P.bend } });
    }
    out[variant + dphi] = rows;
  }
}
writeFileSync(process.argv[2], JSON.stringify(out));
