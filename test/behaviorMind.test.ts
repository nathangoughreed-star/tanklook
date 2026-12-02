// R208 BH-S4: the mind (src/behavior/mind.ts) and how the three bodies use it: drives, personality, homes, startle, grouping, foraging, air.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { makeUndulatorSim } from '../src/behavior/undSim';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import { Colony, Mind, rollPersonality } from '../src/behavior/mind';
import { BH_SPECIES } from '../src/behavior/species';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import type { ClingSpec } from '../src/scene/clingSim';

const rng = (s = 1) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const S = bh1Scene().tanks[0];
const fresh = () => buildAffordance(S, S.tank);
const LEN: Record<string, number> = { pandacory: 50, peacockgudgeon: 40, kribensis: 90, kuhli: 100 };
const specsOf = (kinds: string[]): SwimmerSpec[] => S.fish.filter(f => kinds.includes(f.species)).map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' || f.species === 'kuhli' ? 'bottom' : 'water', band: [0.1, 0.5], kind: f.species, sex: f.sex, rad: f.species === 'kuhli' ? 5 : undefined, tall: LEN[f.species] * (f.species === 'kuhli' ? 0.05 : 0.12), home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
const TAIL = ['pandacory', 'peacockgudgeon', 'kribensis'];

describe('personality and drives', () => {
  it('a personality is rolled once from the seed: deterministic, in range, different between fish', () => {
    const a = rollPersonality(rng(5), 3), b = rollPersonality(rng(5), 3), c = rollPersonality(rng(6), 3);
    expect(a).toEqual(b); expect(a).not.toEqual(c);
    for (const k of ['activity', 'boldness', 'curiosity', 'aggression', 'sociability'] as const) { expect(a[k]).toBeGreaterThanOrEqual(0.15); expect(a[k]).toBeLessThanOrEqual(0.85); }
    expect([0, 1, 2]).toContain(a.fav);
  });
  it('drives rise while ignored and fall while met; a fright knocks security down and it recovers', () => {
    const m = new Mind(BH_SPECIES.pandacory.mind, rng(2), 1);
    m.d.rest = 0.9; m.tick(5, 'rest', 0, 0.3); expect(m.d.rest).toBeLessThan(0.7);
    m.d.forage = 0.1; m.tick(20, 'rest', 0, 0.3); expect(m.d.forage).toBeGreaterThan(0.2);
    const s0 = m.d.security; m.frighten(0.8); expect(m.d.security).toBeLessThan(s0 - 0.3);
    const low = m.d.security; for (let i = 0; i < 120; i++) m.tick(0.5, 'rest', 0, 0.5); expect(m.d.security).toBeGreaterThan(low + 0.2);
  });
  it('the choice is a mix over time, never a behavior the species does not have, and staying in one is favoured', () => {
    const m = new Mind(BH_SPECIES.peacockgudgeon.mind, rng(4), 3), seen = new Set<string>();
    const r2 = rng(11); for (let i = 0; i < 400; i++) { m.tick(8, i % 2 ? 'rest' : 'forage', 1, 0.4); m.d.rest = r2(); m.d.forage = r2(); m.d.explore = r2(); m.d.company = r2(); m.d.security = r2(); seen.add(m.choose({ rest: 1, forage: 1, explore: 1, follow: 1, hide: 1, home: 1, air: 1 })); }
    expect(seen.size).toBeGreaterThanOrEqual(3); /* R248: the gudgeon is rest-weighted now (calm budget), so 3 of its behaviors show up over random drives */ expect(seen.has('air')).toBe(false);
    // equal drives: a behavior is picked more often when it is the current one than when it is not (no flicker)
    const w = new Mind(BH_SPECIES.pandacory.mind, rng(8), 1); w.p.activity = 0.45; const rate = (cur: 'forage' | 'rest') => { let n = 0; for (let i = 0; i < 400; i++) { w.d.rest = 0.5; w.d.forage = 0.5; w.d.explore = 0; w.d.company = 0; w.d.security = 0.9; w.d.air = 0; w.cur = cur; if (w.choose({ rest: 1, forage: 1 }) === 'forage') n++; } return n / 400; };
    expect(rate('forage')).toBeGreaterThan(rate('rest') + 0.05);
  });
});

describe('everyday mix: the tail swimmers', () => {
  const map = fresh(), colony = new Colony(), specs = specsOf(TAIL), sim = makeBehaviorSim(specs, map, 4, colony);
  const share = new Map<number, Record<string, number>>(), pecks = { n: 0 }, fo = { gud: 0, krib: 0 }; let n = 0;
  for (const s of specs) share.set(s.id, {});
  const sift0 = map.food.filter(f => f.kind === 'sift').reduce((t, f) => t + f.amount, 0);
  for (let t = 0; t < 600; t += 0.1) {
    sim.step(0.1); n++;
    for (const s of specs) {
      const b = sim.behavior(s.id).replace('>', ''), sh = share.get(s.id)!; sh[b] = (sh[b] ?? 0) + 1;
      const p = sim.pose(s.id)!;
      if (b === 'forage' && (s.kind === 'peacockgudgeon' || s.kind === 'kribensis') && sim.act(s.id) === 8 && p.pitch < -12) { pecks.n++; if (s.kind === 'kribensis') fo.krib++; else fo.gud++; }
    }
  }
  it('each fish does at least three different things and none of them is more than 80 % of its time', () => {
    for (const s of specs) { const sh = share.get(s.id)!, keys = Object.keys(sh).filter(k => sh[k] > n * 0.02); expect(keys.length, `${s.kind} ${s.id} ${JSON.stringify(sh)}`).toBeGreaterThanOrEqual(3); for (const k of Object.keys(sh)) expect(sh[k] / n, `${s.kind} ${k}`).toBeLessThan(0.8); }
  });
  it('corys forage (sift) and eat down the sand patches', () => {
    const cory = specs.filter(s => s.kind === 'pandacory'); let forage = 0; for (const s of cory) forage += share.get(s.id)!.forage ?? 0;
    expect(forage / (cory.length * n)).toBeGreaterThan(0.1);
    expect(map.food.filter(f => f.kind === 'sift').reduce((t, f) => t + f.amount, 0)).toBeLessThan(sift0 - 0.05);
  });
  it('gudgeons and kribs pick at surfaces: the head dips in quick pecks', () => { expect(pecks.n).toBeGreaterThan(20); });
  it('males own a home (a cave mouth or overhang held for good), the female does not, and an owner stays inside its home range', () => {
    const owned = map.places.filter(p => p.owner != null);
    for (const s of specs.filter(q => q.kind !== 'pandacory' && q.sex !== 'f')) expect(owned.some(p => p.owner === s.id), `${s.kind} ${s.id} has a home`).toBe(true);
    for (const s of specs.filter(q => q.sex === 'f')) expect(owned.some(p => p.owner === s.id)).toBe(false);
    expect(new Set(owned.map(p => p.owner)).size).toBe(owned.length);
  });
  it('an owner stays within its home range of the home', () => {
    const m2 = fresh(), sim2 = makeBehaviorSim(specsOf(TAIL), m2, 6, new Colony()), ids = specsOf(TAIL).filter(s => s.kind !== 'pandacory' && s.sex !== 'f'); let inR = 0, tot = 0;
    for (let t = 0; t < 400; t += 0.2) {
      sim2.step(0.2);
      for (const s of ids) { const h = m2.places.find(p => p.owner === s.id)!, p = sim2.pose(s.id)!, rng2 = BH_SPECIES[s.kind!].mind.home.range! * s.len; tot++; if (Math.hypot(p.x - h.p[0], p.y - h.p[1], p.z - h.p[2]) <= rng2 * 1.25) inR++; }
    }
    expect(inR / tot).toBeGreaterThan(0.9);
  });
  it('corys go up for air now and then (the air drive overrides what they are doing)', () => {
    const m2 = fresh(), cs = specsOf(['pandacory']), sim2 = makeBehaviorSim(cs, m2, 3, new Colony()); let up = 0;
    const seen = new Set<number>();
    for (let t = 0; t < 1800; t += 0.2) { sim2.step(0.2); for (const s of cs) { const p = sim2.pose(s.id)!; if (p.y > m2.env.waterTop - 45) { up++; seen.add(s.id); } } }
    expect(seen.size).toBeGreaterThanOrEqual(2); expect(up).toBeGreaterThan(5);
  });
});

describe('startle', () => {
  it('fish bolt to cover or away, then freeze (hiding) until they feel safe, then carry on', () => {
    const map = fresh(), specs = specsOf(TAIL), sim = makeBehaviorSim(specs, map, 7, new Colony());
    for (let t = 0; t < 40; t += 0.1) sim.step(0.1);
    const cory = specs.filter(s => s.kind === 'pandacory'), c0 = sim.pose(cory[0].id)!, x = c0.x, y = c0.y + 10, z = c0.z;
    const before = new Map(specs.map(s => [s.id, { ...sim.pose(s.id)! }]));
    sim.startle(x, y, z, 10000);
    sim.step(0.1);
    let hiding = 0; for (const s of specs) if (sim.behavior(s.id).startsWith('hide')) hiding++;
    expect(hiding).toBeGreaterThanOrEqual(Math.floor(specs.length * 0.5)); // not every fish reacts (bold ones may not), most do
    let maxSpeed = 0, froze = 0, resumed = 0, prev = new Map(specs.map(s => [s.id, { ...sim.pose(s.id)! }]));
    for (let t = 0; t < 70; t += 0.1) {
      sim.step(0.1);
      for (const s of specs) { const p = sim.pose(s.id)!, q = prev.get(s.id)!, v = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / 0.1; if (t < 3) maxSpeed = Math.max(maxSpeed, v / s.len); prev.set(s.id, { ...p }); if (sim.act(s.id) === 6) froze++; if (t > 50 && !sim.behavior(s.id).startsWith('hide')) resumed++; }
    }
    expect(maxSpeed).toBeGreaterThan(BH_SPECIES.pandacory.speedBL * 1.0); // a dart is faster than a normal burst
    expect(froze).toBeGreaterThan(30); expect(resumed).toBeGreaterThan(50); void before;
  });
  it('a bolting fish startles its neighbours (they react without being near the source)', () => {
    let spreadHits = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const map = fresh(), specs = specsOf(['pandacory']), sim = makeBehaviorSim(specs, map, seed, new Colony());
      for (let t = 0; t < 20; t += 0.1) sim.step(0.1);
      const a = specs[0], pa = sim.pose(a.id)!;
      for (let k = 0; k < 6; k++) { sim.startle(pa.x, pa.y, pa.z, 1); if (sim.behavior(a.id).startsWith('hide')) break; sim.step(0.1); }
      if (!sim.behavior(a.id).startsWith('hide')) continue;
      for (const o of specs.slice(1)) { const po = sim.pose(o.id)!; if (Math.hypot(po.x - pa.x, po.z - pa.z) < 6 * a.len && sim.behavior(o.id).startsWith('hide')) spreadHits++; }
    }
    expect(spreadHits).toBeGreaterThan(0);
  });
  it('kuhlis dive into cover or under the sand when frightened; the pleco clamps down or goes home', () => {
    const map = fresh(), ks = specsOf(['kuhli']), sim = makeUndulatorSim(ks, map, 3, new Colony());
    for (let t = 0; t < 30; t += 0.1) sim.step(0.1);
    const p0 = sim.pose(ks[0].id)!; sim.startle(p0.x, p0.y, p0.z, 10000);
    for (let t = 0; t < 6; t += 0.1) sim.step(0.1);
    let covered = 0; for (const s of ks) { const p = sim.pose(s.id)!, fl = (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z); if (sim.behavior(s.id).startsWith('hide') && (p.y < fl || map.permeableAt(p.x, p.y, p.z) || map.hollowAt(p.x, p.y, p.z) || sim.act(s.id) === 6 || sim.act(s.id) === 1)) covered++; }
    expect(covered).toBeGreaterThanOrEqual(2);
    // the pleco
    const f = S.fish.find(q => q.species === 'bristlenose')!, spec = { id: f.id, kind: 'bristlenose', len: 125, off: 12, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: 'floor', x: f.x, y: (map.env.floorSkin ?? map.env.floorAt)(f.x, -f.depth) + 12, z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } } as ClingSpec & { kind: string };
    let clamped = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const cs = makeCrawlerSim([spec], fresh(), seed); for (let t = 0; t < 60; t += 0.1) cs.step(0.1);
      const p = cs.pose(f.id)!; cs.startle(p.x, p.y, p.z, 10000);
      let still = 0, last = cs.pose(f.id)!; for (let t = 0; t < 4; t += 0.1) { cs.step(0.1); const q = cs.pose(f.id)!; if (Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z) < 0.05) still++; last = { ...q }; }
      if (cs.act(f.id).endsWith('hide') || cs.mind(f.id)!.d.security < 0.5) clamped++; void still;
    }
    expect(clamped).toBeGreaterThanOrEqual(3);
  });
});

describe('grouping', () => {
  /** share of frames a fish of this kind has a same-kind neighbour within r mm (resting only: restOnly) */
  function together(kind: string, r: number, seed: number, restOnly: boolean): number {
    const map = fresh(), specs = specsOf([kind]), colony = new Colony(), sim = kind === 'kuhli' ? makeUndulatorSim(specs, map, seed, colony) : makeBehaviorSim(specs, map, seed, colony);
    let near = 0, tot = 0;
    for (let t = 0; t < 900; t += 0.5) {
      sim.step(0.5);
      if (t < 60) continue;
      for (const s of specs) {
        const p = sim.pose(s.id)!, rest = sim.behavior(s.id) === 'rest'; if (restOnly && !rest) continue; tot++;
        if (specs.some(o => o.id !== s.id && (() => { const q = sim.pose(o.id)!; return Math.hypot(p.x - q.x, p.z - q.z) < r && (!restOnly || sim.behavior(o.id) === 'rest'); })())) near++;
      }
    }
    return tot ? near / tot : 0;
  }
  const withPull = (kind: string, pull: number, follow: number, fn: () => number) => { const m = BH_SPECIES[kind].mind, p0 = m.group.pull, f0 = m.w.follow; m.group.pull = pull; m.w.follow = follow; try { return fn(); } finally { m.group.pull = p0; m.w.follow = f0; } };
  it('corys stay in a loose group and rest in piles: together more than the same fish with no pull', () => {
    let on = 0, off = 0; for (const sd of [1, 2, 3]) { on += together('pandacory', 150, sd, false); off += withPull('pandacory', 0, 0, () => together('pandacory', 150, sd, false)); }
    expect(on).toBeGreaterThan(off * 1.15); expect(on / 3).toBeGreaterThan(0.2);
  });
  it('kuhlis rest in knots: resting bodies touching, and more than with no pull', () => {
    let on = 0, off = 0; for (const sd of [1, 2, 3, 4, 5, 6, 7, 8]) { on += together('kuhli', 80, sd, true); off += withPull('kuhli', 0, BH_SPECIES.kuhli.mind.w.follow ?? 0, () => together('kuhli', 80, sd, true)); }
    expect(on).toBeGreaterThan(off * 1.15); expect(on / 8).toBeGreaterThan(0.04);
  });
  it('the female krib keeps near the male (a pair)', () => {
    const map = fresh(), specs = specsOf(['kribensis']), sim = makeBehaviorSim(specs, map, 5, new Colony()); let d = 0, k = 0;
    for (let t = 0; t < 600; t += 0.5) { sim.step(0.5); if (t < 60) continue; const a = sim.pose(specs[0].id)!, b = sim.pose(specs[1].id)!; d += Math.hypot(a.x - b.x, a.z - b.z); k++; }
    // tank is 914 mm deep and 36 in long: two fish wandering independently would average roughly 400 mm apart
    expect(d / k).toBeLessThan(330);
  });
  it('resting neighbours wake one after another (a knot breaks up gradually)', () => {
    const c = new Colony(), r = rng(3);
    for (let i = 0; i < 4; i++) c.set({ id: i, kind: 'kuhli', sex: 'm', x: i * 20, y: 0, z: 0, yaw: 0, beh: 'rest', resting: true, len: 100 });
    c.leave(0, 120, 1, r); const w = [1, 2, 3].map(i => c.takeWake(i)!); expect(w.every(v => v > 0)).toBe(true); expect(new Set(w.map(v => v.toFixed(2))).size).toBe(3);
  });
});

describe('no clipping between fish', () => {
  it('two gudgeons almost never lie through each other, and never pick the same perch', () => {
    let close = 0, n = 0;
    for (const sd of [1, 2, 3]) {
      const map = fresh(), specs = specsOf(['peacockgudgeon']), sim = makeBehaviorSim(specs, map, sd, new Colony());
      for (let t = 0; t < 600; t += 0.2) { sim.step(0.2); const p = sim.pose(specs[0].id)!, q = sim.pose(specs[1].id)!; n++; if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 0.3 * specs[0].len) close++; }
    }
    expect(close / n).toBeLessThan(0.01);
  });
});

describe('the whole tank together', () => {
  it('pleco and kuhli minds show a mix too (graze, rest, explore, home / sift, bury, rest, hide)', () => {
    const map = fresh(), f = S.fish.find(q => q.species === 'bristlenose')!, spec = { id: f.id, kind: 'bristlenose', len: 125, off: 12, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: 'floor', x: f.x, y: (map.env.floorSkin ?? map.env.floorAt)(f.x, -f.depth) + 12, z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } } as ClingSpec & { kind: string };
    const cs = makeCrawlerSim([spec], map, 2), seen = new Set<string>(); for (let t = 0; t < 1500; t += 0.2) { cs.step(0.2); seen.add(cs.act(f.id)); }
    const ac = [...seen].filter(a => a.includes(':')); expect(ac.length, [...seen].join()).toBeGreaterThanOrEqual(3);
    expect(map.places.some(p => p.tag === 'cave-in' && p.owner === f.id)).toBe(true);
    const ks = specsOf(['kuhli']), us = makeUndulatorSim(ks, fresh(), 5, new Colony()), got = new Set<string>();
    for (let t = 0; t < 900; t += 0.2) { us.step(0.2); for (const s of ks) got.add(us.behavior(s.id).replace('>', '')); }
    expect(got.size, [...got].join()).toBeGreaterThanOrEqual(3);
  });
  it('is quick: ten minutes of the whole mix in a few seconds', () => {
    const map = fresh(), colony = new Colony(), a = makeBehaviorSim(specsOf(TAIL), map, 9, colony), b = makeUndulatorSim(specsOf(['kuhli']), map, 9, colony), t0 = performance.now();
    for (let t = 0; t < 600; t += 0.05) { a.step(0.05); b.step(0.05); }
    expect(performance.now() - t0).toBeLessThan(30000);
  });
});
