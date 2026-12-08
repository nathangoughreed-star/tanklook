// LO1 (R327 objective 4): the kribensis 0.69 BL single-step jump. Cause: in a feeding bout the drawn pose is the agent position plus (bite target - agent position) x settle; when the goal moves to a
// new patch while settle is still near 1 (it decays at 2.5 /s) the whole body jumps to the new bite point in ONE frame (loco-findings part 1: t = 75.62 s, 75 mm = 0.68 BL, act peck -> swim -> peck).
// Fix in tailSim.ts: the feeding offset (drawn pose minus agent position) is slew-limited. This bounds the largest single-step displacement of the presented pose.
import { describe, expect, it } from 'vitest';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { lo1Tune } from '../src/behavior/tailSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, betta: 60, angel: 100 };
export function jumps(seeds: number[], T: number, dt: number) {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
  const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  let worst = 0, over = 0, n = 0; const hist: Record<string, number> = {}; const byKind: Record<string, number> = {};
  for (const seed of seeds) {
    const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }); sim.setEvents?.(false);
    sim.step(dt); const pa: number[] = specs.map(() => -1); const last = specs.map(s => ({ ...(sim.pose(s.id) ?? { x: 0, y: 0, z: 0 }) }));
    for (let t = 0; t < T; t += dt) {
      var pa0: number[]; sim.step(dt); pa0 = pa.slice(); specs.forEach((q, i) => { pa[i] = sim.act(q.id); }); 
      specs.forEach((s, i) => { const p = sim.pose(s.id); if (!p) { byKind["null-" + s.kind] = 1; return; } const d = Math.hypot(p.x - last[i].x, p.y - last[i].y, p.z - last[i].z) / s.len; last[i] = { ...p }; if (t < 2) return; n++; if (d > 0.4) { over++; const k = s.kind + ' act ' + pa0[i] + '->' + pa[i]; hist[k] = (hist[k] ?? 0) + 1; } if (d > worst) worst = d; byKind[s.kind!] = Math.max(byKind[s.kind!] ?? 0, d); });
    }
  }
  return { worst: +worst.toFixed(3), over, n, byKind, hist };
}
describe('feeding-bout position jump', () => {
  it('no presented pose moves more than 0.4 body lengths (a teleport was 0.7-1.3) in one 0.02 s step (3 seeds x 300 s, events off)', () => {
    const r = jumps([1, 2, 3], 300, 0.02);
    console.log('KRIBJUMP', JSON.stringify(r));
    expect(r.over, JSON.stringify(r)).toBe(0);
  }, 300_000);
});

describe('feeding-bout slew limit: before / after in one process', () => {
  // 100 s per seed (was 300 s): the teleport appears within 100 s on every one of the three seeds on its own (measured: 4 / 6 / 4 steps over 0.4 BL, worst 0.73 / 0.79 / 1.00 BL), and the full 3 x 300 s "after"
  // run is the test above, so this one only needs the before / after contrast. ~25 s instead of ~96 s (the CI candidate hit the 120 s default); 300 s is only a backstop for a slow runner.
  it('the old teleport (slew off) produces jumps over 0.3 BL; the slew limit removes them', () => {
    lo1Tune.pkSlew = Infinity; const before = jumps([1, 2, 3], 100, 0.02); lo1Tune.pkSlew = 11; const after = jumps([1, 2, 3], 100, 0.02);
    console.log('SLEW', JSON.stringify({ before: { worst: before.worst, over: before.over }, after: { worst: after.worst, over: after.over }, n: after.n }));
    expect(before.over).toBeGreaterThan(0); expect(after.over).toBe(0);
  }, 300_000);
});
