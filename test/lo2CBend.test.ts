// LO2 (R327): `?cbend` draws the startle dart's one-step yaw turn as a body C-bend that straightens (behavior/tailSim.ts). Default off = main.
// Evidence in the repo: research/behavior/rotation.md (bluegill C-start 104 deg turn in stages of 35 + 18 ms; zebrafish C-start CFD); the C size and decay are ESTIMATED parameters (tailSim.ts C_PEAK, C_TAU).
import { afterEach, describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
const mk = (species: string, len: number): SwimmerSpec[] => S.fish.filter(f => f.species === species).map(f => ({ id: f.id, len, zone: 'water', band: [0.1, 0.5], kind: species, rad: len * 0.1, tall: len * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
const specs = [...mk('kribensis', 90), ...mk('angel', 110)];
const setFlag = (on: boolean) => { (globalThis as unknown as { window?: object }).window = on ? { __cbend: true } : undefined; };
afterEach(() => setFlag(false));
/** Poses of every fish per step; the flag is switched on only just before the fright at t = 20 s. */
function run(flagAt: number | null) {
  setFlag(false); const sim = makeBehaviorSim(specs, map, 4), out: Record<string, number>[][] = []; let t = 0;
  for (let k = 0; k < 40 * 30; k++) {
    t = k / 30; if (flagAt !== null && t >= flagAt) setFlag(true);
    if (Math.abs(t - 20) < 1 / 60) for (const q of specs) { const p = sim.pose(q.id)!; sim.startle(p.x + 40, p.y + 20, p.z + 50, 4000); }
    sim.step(1 / 30); out.push(specs.map(q => { const p = sim.pose(q.id)!; return { t, x: p.x, y: p.y, z: p.z, yaw: p.yaw, bend: p.bend ?? 0 }; }));
  }
  return out;
}
describe('startle C-bend (?cbend)', () => {
  const off = run(null), on = run(19.9);
  it('flag off is deterministic and equal to the flag never touched', () => { expect(run(null)).toEqual(off); });
  it('flag on changes nothing before the fright (poses identical up to t = 20 s)', () => { for (let k = 0; k < 20 * 30; k++) expect(on[k]).toEqual(off[k]); });
  it('after the fright the bend is a C: well above the ordinary turn bend on the first frames, and it straightens within a second', () => {
    let big = 0, bigOff = 0, late = 0, n = 0;
    for (let k = 20 * 30; k < 20 * 30 + 6; k++) specs.forEach((_, i) => { big = Math.max(big, Math.abs(on[k][i].bend)); bigOff = Math.max(bigOff, Math.abs(off[k][i].bend)); });
    for (let k = 21 * 30 + 15; k < 22 * 30; k++) specs.forEach((_, i) => { late = Math.max(late, Math.abs(on[k][i].bend)); n++; });
    expect(big).toBeGreaterThan(0.2); expect(big).toBeGreaterThan(bigOff * 1.3); expect(late).toBeLessThan(0.34); expect(n).toBeGreaterThan(0);
  });
  it('the turn itself is not changed on the fright frame (the bend is drawn, the yaw snap is the old one)', () => { const k = 20 * 30 + 1; specs.forEach((_, i) => expect(on[k][i].yaw).toBeCloseTo(off[k][i].yaw, 6)); });
});
