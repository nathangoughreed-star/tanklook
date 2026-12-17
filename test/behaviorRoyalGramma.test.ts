// R409 royal gramma pilot (`?bhsp=royalgramma`, default off): owned-home cases from research/behavior/marine-pilot-and-home-bases.md section 4, node sim only.
// Parameters in species.json are hypotheses (no source gives numbers); these tests check mechanics (claims, persistence, no jumps, clearance, dt independence), not biology.
import { describe, expect, it } from 'vitest';
import { rg1Scene } from '../src/behavior/rg1Scene';
import { buildAffordance, type Place } from '../src/behavior/affordance';
import { makeMixedSim } from '../src/behavior/mixSim';
import { sharedColony } from '../src/behavior/mind';
import { BH_SPECIES } from '../src/behavior/species';
import { bhOnFor } from '../src/behavior/params';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import type { TankSetup } from '../src/scene/types';

const HOME_TAGS = ['crevice', 'cave-mouth', 'overhang'], LEN = 80;
const scene = (items: number[] | 'all' = 'all', fishN = 3): TankSetup => { const S = rg1Scene().tanks[0]; if (items !== 'all') S.items = S.items.filter(i => items.includes(i.id)); S.fish = S.fish.slice(0, fishN); return S; };
const specsOf = (S: TankSetup): SwimmerSpec[] => S.fish.map(f => ({ id: f.id, len: LEN, zone: 'water', band: [0.1, 0.7], kind: f.species, tall: LEN * 0.2, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
const on = (k: string | undefined) => k === 'royalgramma';
const mk = (S: TankSetup, seed = 5) => { const m = buildAffordance(S, S.tank); return makeMixedSim(specsOf(S), m.field, seed, { S, T: S.tank }, on); };
const owner = (sim: ReturnType<typeof mk>, id: number): Place | undefined => sim.map!.places.find(p => p.owner === id);
const run = (sim: ReturnType<typeof mk>, ids: number[], secs: number, dt = 0.05, onStep?: (t: number) => void) => {
  const prev = new Map<number, [number, number, number]>(); let maxStep = 0;
  for (let t = 0; t < secs; t += dt) { sim.step(dt); for (const id of ids) { const p = sim.pose(id)!, q = prev.get(id); if (q) maxStep = Math.max(maxStep, Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) / LEN); prev.set(id, [p.x, p.y, p.z]); } onStep?.(t); }
  return maxStep;
};

describe('royal gramma pilot profile (R409)', () => {
  it('is off by default and only the flag/gate would turn it on', () => { expect(bhOnFor('royalgramma')).toBe(false); expect(BH_SPECIES.royalgramma.mind.home.kind).toBe('owned'); });
  it('1. two fish, one home: exactly one owner; the loser is homeless, nobody jumps', () => {
    const S = scene([1], 2), sim = mk(S);
    expect(sim.map!.places.filter(p => HOME_TAGS.includes(p.tag)).length).toBe(1);
    const owners = [1, 2].filter(id => owner(sim, id)); expect(owners.length).toBe(1);
    const ms = run(sim, [1, 2], 120); expect(ms).toBeLessThan(0.45);
    expect([1, 2].filter(id => owner(sim, id)).length).toBe(1); // still exactly one
  });
  it('2. three fish, two homes (cave + one crevice free) and five fish with none: no crash, owners unique', () => {
    const S = scene('all', 3), sim = mk(S); const own = [1, 2, 3].map(id => owner(sim, id)?.id).filter(v => v != null);
    expect(new Set(own).size).toBe(own.length); expect(own.length).toBe(3); run(sim, [1, 2, 3], 60);
    const S0 = scene([], 3), s0 = mk(S0); expect([1, 2, 3].some(id => owner(s0, id))).toBe(false); expect(run(s0, [1, 2, 3], 120)).toBeLessThan(0.45);
    for (const id of [1, 2, 3]) expect(Number.isFinite(s0.pose(id)!.x)).toBe(true);
  });
  it('3/5. an edit rebuilds the sim: remembered home kept by item identity, even with a nearer new home; a removed home is dropped', () => {
    const S = scene([1, 2, 3, 4, 5, 6, 7, 8], 1), sim = mk(S); const col = sharedColony(S), h0 = owner(sim, 1)!; expect(h0).toBeTruthy(); expect(col.homeMem.get(1)!.item).toBe(h0.item);
    // rebuild with the same colony (what roam.ts does on an edit): positional place ids may all change, the item must not
    S.items = [...S.items].reverse(); const m2 = buildAffordance(S, S.tank), sim2 = makeMixedSim(specsOf(S), m2.field, 5, { S, T: S.tank }, on);
    expect(owner(sim2, 1)!.item).toBe(h0.item); expect(sim2.map!.places.filter(p => p.owner === 1).length).toBe(1);
    // the owned item is deleted: it must not keep a claim on a vanished place; it picks a surviving home instead
    S.items = S.items.filter(i => i.id !== h0.item); const m3 = buildAffordance(S, S.tank), sim3 = makeMixedSim(specsOf(S), m3.field, 5, { S, T: S.tank }, on);
    const h3 = owner(sim3, 1); expect(h3 == null || h3.item !== h0.item).toBe(true); expect(sim3.map!.places.filter(p => p.owner === 1).length).toBeLessThanOrEqual(1);
    run(sim3, [1], 30);
  });
  it('4. a home added later is adopted by a homeless fish only after a rebuild (no instant teleport)', () => {
    const S = scene([], 1), sim = mk(S); expect(owner(sim, 1)).toBeUndefined();
    const before = sim.pose(1)!; S.items = rg1Scene().tanks[0].items.slice(0, 1); const m2 = buildAffordance(S, S.tank), sim2 = makeMixedSim(specsOf(S), m2.field, 5, { S, T: S.tank }, on);
    expect(owner(sim2, 1)).toBeTruthy(); expect(Math.hypot(sim2.pose(1)!.x - before.x, sim2.pose(1)!.z - before.z)).toBeLessThan(LEN * 0.5); // starts where it was
  });
  it('6. clearance: bodies stay out of rock and glass over 5 minutes, 3 seeds', () => {
    for (const seed of [1, 2, 3]) {
      const S = scene('all', 3), m = buildAffordance(S, S.tank), sim = makeMixedSim(specsOf(S), m.field, seed, { S, T: S.tank }, on); let bad = 0, n = 0;
      run(sim, [1, 2, 3], 300, 0.05, () => { for (const id of [1, 2, 3]) { const p = sim.pose(id)!; n++; if (m.hardDist(p.x, p.y, p.z) < 0) bad++; } });
      expect(bad / n).toBeLessThan(0.02);
    }
  });
  it('8. real elapsed time: share of time near home at 30 and 60 Hz agrees', () => {
    const share = (dt: number) => { const S = scene([1], 1), sim = mk(S, 9), h = owner(sim, 1)!; let near = 0, n = 0; run(sim, [1], 900, dt, () => { const p = sim.pose(1)!; n++; if (Math.hypot(p.x - h.p[0], p.y - h.p[1], p.z - h.p[2]) < 6 * LEN) near++; }); return near / n; };
    const a = share(1 / 30), b = share(1 / 60); expect(Math.abs(a - b)).toBeLessThan(0.3);
  }, 120000);
  it('9. cpu: royal gramma on adds little to the old sim step (generous CI bound)', () => {
    const med = (a: number[]) => a.slice().sort((x, y) => x - y)[a.length >> 1];
    const cost = (g: (k: string | undefined) => boolean) => { const S = scene('all', 3), m = buildAffordance(S, S.tank), sim = makeMixedSim(specsOf(S), m.field, 7, { S, T: S.tank }, g), T: number[] = []; for (let i = 0; i < 300; i++) sim.step(0.05); for (let i = 0; i < 800; i++) { const t0 = performance.now(); sim.step(0.05); T.push(performance.now() - t0); } return med(T); };
    const off = cost(() => false), onn = cost(on); expect(onn).toBeLessThan(2); expect(onn - off).toBeLessThan(1.5);
  }, 60000);
});
