// @ts-nocheck (uses node:fs)
// RV3 (R379): numbers for the tuned flag-off variants. Writes research/review/RV3-measure-<RV3_LABEL>.json; run: RV3_LABEL=before npx vitest run test/rv3Measure.test.ts
import { describe, expect, it } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import { makeSwimSim } from '../src/scene/swimSim';
import { nominalHz } from '../src/scene/beatSpeed';
import { BH_SPECIES, calmCory } from '../src/behavior/species';

describe('rv3 measure', () => {
  it('panda cory activity: fraction of time moving faster than 0.5 BL/s, mean BL/s, over 5 seeds x 300 s', () => {
    if (process.env.RV3_LABEL === 'after') calmCory(BH_SPECIES.pandacory);
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => f.species === 'pandacory'), out: Record<string, number> = { moveFrac: 0, meanBLs: 0 };
    let nS = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: 45, zone: 'bottom', band: [0.1, 0.6], kind: 'pandacory', sex: f.sex ?? 'm', tall: 45 * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as never));
      const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }), last = new Map<number, [number, number, number]>();
      for (let t = 0; t < 300; t += 0.1) { sim.step(0.1); if (t < 30) continue; for (const f of fish) { const p = sim.pose(f.id)!, l = last.get(f.id); if (l) { const v = Math.hypot(p.x - l[0], p.y - l[1], p.z - l[2]) / 0.1 / 45; out.meanBLs += v; if (v > 0.5) out.moveFrac++; nS++; } last.set(f.id, [p.x, p.y, p.z]); } }
    }
    out.moveFrac /= nS; out.meanBLs /= nS;
    mkdirSync('research/review', { recursive: true });
    writeFileSync(`research/review/RV3-measure-${process.env.RV3_LABEL ?? 'run'}-cory.json`, JSON.stringify(out, null, 1));
    expect(nS).toBeGreaterThan(0);
  });
});
