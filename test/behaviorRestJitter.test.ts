// R251-2: "fish still vibrate in place when close to other objects like hardscape" (Nathan 2026-12-17).
// Root cause (tailSim.ts settle()): a resting hover spot (a cave mouth, a perch against a branch) that lies inside the collision clearance of rock / wood / glass.
// settle() pulled the body toward the spot by 8 % of the gap every frame and collide() pushed it back out by about the same, so the fish buzzed 0.5-1 mm back and forth
// (a 30 Hz limit cycle in y / x / z) for as long as it rested: the kribensis male at his cave mouth did it for whole minutes, angelfish resting in the rockwork too.
// Fix: settle() learns the offset the collision demands (Agent.so) and aims at the spot plus that offset, and gives up a spot that is more than 0.3 body lengths inside something.
// Measure: on the bh1 review tank at 60 Hz, near hardscape (centre within half a body length), count frames whose step reverses direction against the frame before
// (both steps over 0.15 mm, cosine below -0.3): resting hoverers (kribensis, angel). Before the fix: kribensis 13.1 per near-second, angel 3.5 (worst second 50-60 of 60 frames); after the offset learning (no give-up of deep spots, which shifted trajectories and the body-flex means): 0.95 and 2.5.
import { describe, expect, it } from 'vitest';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { setRestOffOn } from '../src/behavior/params';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, betta: 60, angel: 100 };
function measure(seeds: number[], T: number) {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]), dt = 1 / 60;
  const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const by: Record<string, { alt: number; sec: number; worst1s: number }> = {};
  for (const seed of seeds) {
    const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }), H = new Map<number, number[][]>(); for (const f of fish) H.set(f.id, []);
    for (let t = 0; t < T; t += dt) { sim.step(dt); for (const f of fish) { const p = sim.pose(f.id)!; H.get(f.id)!.push([p.x, p.y, p.z, map.hardDist(p.x, p.y, p.z)]); } }
    for (const f of fish) {
      const a = H.get(f.id)!, r = by[f.species] ??= { alt: 0, sec: 0, worst1s: 0 }, ev: number[] = a.map(() => 0);
      for (let i = 2; i < a.length; i++) {
        if (a[i][3] >= 0.5 * LEN[f.species]) continue;
        r.sec += dt;
        const v1 = [0, 1, 2].map(c => a[i][c] - a[i - 1][c]), v0 = [0, 1, 2].map(c => a[i - 1][c] - a[i - 2][c]), m1 = Math.hypot(...v1), m0 = Math.hypot(...v0);
        if (m1 > 0.15 && m0 > 0.15 && v1[0] * v0[0] + v1[1] * v0[1] + v1[2] * v0[2] < -0.3 * m1 * m0) { r.alt++; ev[i] = 1; }
      }
      let s = 0; for (let i = 0; i < ev.length; i++) { s += ev[i]; if (i >= 60) s -= ev[i - 60]; r.worst1s = Math.max(r.worst1s, s); }
    }
  }
  return by;
}
describe('resting hoverers do not buzz against hardscape (R251-2)', () => {
  it('position direction reversals near rock / wood stay rare for kribensis and angel', () => {
    setRestOffOn(true); let by: ReturnType<typeof measure>; try { by = measure([1, 3], 100); } finally { setRestOffOn(null); }
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(by)) out[k] = { nearSec: Math.round(by[k].sec), altPerSec: +(by[k].alt / Math.max(1, by[k].sec)).toFixed(3), worst1s: by[k].worst1s };
    console.log('R251-2', JSON.stringify(out));
    const rate = (k: string) => by[k].alt / Math.max(1, by[k].sec);
    expect(by.kribensis.sec, 'kribensis near hardscape seconds').toBeGreaterThan(100);
    expect(rate('kribensis'), 'kribensis reversals per near-second').toBeLessThan(2);
    expect(rate('angel'), 'angel reversals per near-second (was 3.5 before the fix; 2.5 after the offset learning alone)').toBeLessThan(3.0);
  });
});
