// LO1 for AX1: pectoral inputs (pecBrake / pecTurn / pecRev) from the presented pose, behind `?finart=1` (default off).
import { afterEach, describe, expect, it } from 'vitest';
import { newPecState, pecFeedOn, setPecFeed, stepPec } from '../src/behavior/pecFeed';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import type { SwimmerSpec } from '../src/scene/swimTypes';

afterEach(() => setPecFeed(null));
const feed = (f: (t: number) => [number, number, number, number], len = 100, secs = 3, dt = 0.02) => { const s = newPecState(); let o = { pecBrake: 0, pecTurn: 0, pecRev: 0 }; const trace: typeof o[] = []; for (let t = 0; t < secs; t += dt) { const [x, z, yaw] = f(t) as [number, number, number, number]; o = stepPec(s, x, 50, z, yaw, len, dt); trace.push(o); } return trace; };
describe('pecFeed', () => {
  it('off by default', () => { expect(pecFeedOn()).toBe(false); });
  it('a stop from 2 BL/s raises pecBrake; steady cruise does not', () => {
    const cruise = feed(t => [200 * t, 0, 0, 0]); expect(Math.max(...cruise.map(o => o.pecBrake))).toBe(0);
    const stop = feed(t => [t < 1 ? 200 * t : 200 + 200 * (1 - Math.exp(-(t - 1) * 5)) / 5, 0, 0, 0]); expect(Math.max(...stop.map(o => o.pecBrake))).toBeGreaterThan(0.5);
  });
  it('a slow turn gives a signed pecTurn, a fast one none; yaw wrap is handled', () => {
    const slow = feed(t => [10 * t, 0, (100 * t + 350) % 360, 0]); expect(slow[slow.length - 1].pecTurn).toBeGreaterThan(0.5);
    const right = feed(t => [10 * t, 0, (360 - 100 * t) % 360, 0]); expect(right[right.length - 1].pecTurn).toBeLessThan(-0.5);
    const fast = feed(t => [300 * Math.sin(1.745 * t) / 1.745, 300 * (1 - Math.cos(1.745 * t)) / 1.745, 100 * t, 0]); expect(fast[fast.length - 1].pecTurn).toBe(0);
  });
  it('moving backwards along the body axis sets pecRev', () => {
    const back = feed(t => [-30 * t, 0, 0, 0]); expect(back[back.length - 1].pecRev).toBeGreaterThan(0.3);
    const fwd = feed(t => [30 * t, 0, 0, 0]); expect(fwd[fwd.length - 1].pecRev).toBe(0);
  });
  it('tailSim: flag off writes no pec field and the pose equals the flag-on pose apart from them', () => {
    const LEN: Record<string, number> = { kribensis: 80, betta: 60 };
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const run = (on: boolean) => { setPecFeed(on); const sim = makeMixedSim(specs, map.field, 5, { S, T: S.tank }); sim.setEvents?.(false); const out: unknown[] = []; let anyPec = false; for (let t = 0; t < 40; t += 0.02) { sim.step(0.02); for (const sp of specs) { const p = { ...sim.pose(sp.id)! } as Record<string, unknown>; if (p.pecBrake !== undefined || p.pecTurn !== undefined || p.pecRev !== undefined) anyPec = true; delete p.pecBrake; delete p.pecTurn; delete p.pecRev; out.push(p); } } return { out, anyPec }; };
    run(false); const off = run(false), on = run(true);
    expect(off.anyPec).toBe(false); expect(on.anyPec).toBe(true);
    expect(on.out).toEqual(off.out);
  });
});
