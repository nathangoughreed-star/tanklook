// R326 BV1 / L4-R5: `?levels` (default OFF) puts the common schoolers in their own part of the water column. Acceptance (L4 audit): in a danio + neon tank the two
// groups' height ranges (10th-90th percentile) overlap by under 30 %; with the flag off nothing changes.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { LEVELS, applyLevels } from '../src/behavior/levels';
import { levelsOn } from '../src/behavior/params';
import { BANDS } from '../src/scene/scatter';
import { makeSwimSim } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), field = map.field;
const mk = (kind: string, n: number, id0: number): SwimmerSpec[] => Array.from({ length: n }, (_, i) => ({ id: id0 + i, len: 40, zone: 'water', band: [...BANDS.mid] as [number, number], kind, tall: 8, group: { key: kind, tight: true }, home: { x: 300 + 30 * i, y: 150, z: -200, yaw: 0, pitch: 0, roll: 0 } } as unknown as SwimmerSpec));
function ranges(levels: boolean) {
  const danio = mk('danio', 8, 1), neon = mk('neon', 8, 20), specs = [...danio, ...neon];
  if (levels) applyLevels(specs);
  const sim = makeSwimSim(specs, field, 5), ys: Record<string, number[]> = { danio: [], neon: [] };
  const fl = (x: number, z: number) => map.env.floorAt(x, z);
  for (let i = 0; i < 6000; i++) { sim.step(0.05); if (i > 400 && i % 10 === 0) for (const s of specs) { const p = sim.pose(s.id)!, f = fl(p.x, p.z); ys[s.kind!].push((p.y - f) / (field.waterTop - f)); } }
  const pc = (a: number[], q: number) => a.slice().sort((x, y) => x - y)[Math.floor(q * (a.length - 1))];
  const r = (a: number[]) => [pc(a, 0.1), pc(a, 0.9)], d = r(ys.danio), n = r(ys.neon), over = Math.max(0, Math.min(d[1], n[1]) - Math.max(d[0], n[0])) / Math.min(d[1] - d[0], n[1] - n[0]);
  return { d, n, over };
}
describe('height levels (R326 L4-R5)', () => {
  it('defaults OFF, and the table never overrides a catalog level', () => {
    expect(levelsOn()).toBe(false);
    const s = mk('danio', 1, 1); applyLevels(s, () => 'low'); expect(s[0].band).toEqual([...BANDS.mid]);
    for (const [k, v] of Object.entries(LEVELS)) expect(['top', 'low']).toContain(v), expect(k).toMatch(/^[a-z]+$/);
  });
  it('off: unchanged bands (mid for both); on: danio top and neon low, overlap of their 10-90 % ranges under 30 %', () => {
    const off = ranges(false), on = ranges(true);
    expect(off.over).toBeGreaterThan(0.3);
    expect(on.over).toBeLessThan(0.3);
    expect(on.d[0]).toBeGreaterThan(on.n[0]);
  }, 120000);
});
