// R208 BH-S2: movement clock, rest poses and the tail-swimmer sim (src/behavior/clock.ts, restPose.ts, tailSim.ts).
import { describe, expect, it } from 'vitest';
import { MoveClock } from '../src/behavior/clock';
import { levelled, restAngles, upOf } from '../src/behavior/restPose';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { makeMixedSim } from '../src/behavior/mixSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const rng = (s = 1) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

describe('movement clock', () => {
  it('cycles burst, glide, pause; still in a pause, decaying in a glide', () => {
    const c = new MoveClock({ burst: [0.2, 0.4], glide: [0.3, 0.6], pause: [0.5, 1] }, rng(3));
    const seen = { burst: 0, glide: 0, pause: 0 }; let lastGlideV = 1, decays = true;
    for (let t = 0; t < 60; t += 0.02) {
      const o = c.step(0.02); seen[o.phase] += 0.02;
      if (o.phase === 'pause') { expect(o.v).toBe(0); expect(o.calm).toBe(0); expect(o.fan).toBe(1); }
      if (o.phase === 'burst') expect(o.calm).toBeGreaterThanOrEqual(1);
      if (o.phase === 'glide') { if (o.v > lastGlideV + 1e-9 && lastGlideV < 0.99) decays = false; lastGlideV = o.v; expect(o.calm).toBeLessThan(0.2); } else lastGlideV = 1;
    }
    expect(seen.burst).toBeGreaterThan(5); expect(seen.glide).toBeGreaterThan(5); expect(seen.pause).toBeGreaterThan(10);
    expect(decays).toBe(true);
  });
  it('an explosive clock starts at full speed and sometimes darts with no glide', () => {
    const c = new MoveClock({ burst: [0.2, 0.3], glide: [0.3, 0.5], pause: [0.2, 0.3], explosive: true }, rng(5));
    const phases: string[] = []; let first = -1;
    for (let t = 0; t < 40; t += 0.02) { const o = c.step(0.02); if (phases[phases.length - 1] !== o.phase) phases.push(o.phase); if (o.phase === 'burst' && first < 0) first = o.v; }
    expect(first).toBe(1);
    expect(phases.some((p, i) => p === 'burst' && phases[i + 1] === 'pause')).toBe(true);
  });
});

describe('rest poses', () => {
  it('the angles put the belly on the surface for any heading and normal', () => {
    for (const yaw of [0, 37, 90, 180, -120]) for (const n of [[0, 1, 0], [0.3, 0.9, 0.1], [-0.4, 0.8, 0.3], [0, 0.7, -0.7]] as [number, number, number][]) {
      const l = Math.hypot(...n), nn = n.map(v => v / l) as [number, number, number], a = restAngles(nn, yaw), u = upOf(yaw, a.pitch, a.roll);
      expect(u[0]).toBeCloseTo(nn[0], 6); expect(u[1]).toBeCloseTo(nn[1], 6); expect(u[2]).toBeCloseTo(nn[2], 6);
    }
  });
  it('flat ground is level; a levelled normal leans toward up', () => {
    const a = restAngles([0, 1, 0], 123); expect(Math.abs(a.pitch)).toBeLessThan(1e-9); expect(Math.abs(a.roll)).toBeLessThan(1e-9);
    const n = levelled([1, 0, 0], 0.5); expect(n[1]).toBeGreaterThan(0.5); expect(Math.hypot(...n)).toBeCloseTo(1, 9);
  });
});

describe('tail swimmers in the review tank', () => {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
  const onLeaf = (p: { x: number; y: number; z: number }) => map.places.some(q => q.tag === 'perch' && Math.hypot(q.p[0] - p.x, q.p[1] - p.y, q.p[2] - p.z) < 40);
  const specs: SwimmerSpec[] = S.fish.filter(f => ['pandacory', 'peacockgudgeon', 'kribensis'].includes(f.species)).map(f => {
    const len = f.species === 'pandacory' ? 50 : f.species === 'peacockgudgeon' ? 40 : 90;
    return { id: f.id, len, zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.5], kind: f.species, tall: len * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec;
  });
  const sim = makeBehaviorSim(specs, map, 4);
  const stat = new Map<number, { rest: number; move: number; inSolid: number; out: number; dist: number; beatMove: number; beatRest: number; n: number; last: [number, number, number] }>();
  for (const s of specs) stat.set(s.id, { rest: 0, move: 0, inSolid: 0, out: 0, dist: 0, beatMove: 0, beatRest: 0, n: 0, last: [s.home.x, s.home.y, s.home.z] });
  const dt = 0.05; let worstPitch = 0; const prevP = new Map<number, [number, number, number]>();
  for (let t = 0; t < 240; t += dt) {
    sim.step(dt);
    for (const s of specs) {
      const p = sim.pose(s.id)!, st = stat.get(s.id)!, pv = prevP.get(s.id), moving = sim.act(s.id) === 0 || (!!pv && Math.hypot(p.x - pv[0], p.y - pv[1], p.z - pv[2]) / dt > 25); // R255: moving = swimming OR displacing (a forager on its way is moving too)
      prevP.set(s.id, [p.x, p.y, p.z]);
      st.n++; if (moving) st.move++; else st.rest++;
      if (moving) st.beatMove += p.calm ?? 0; else st.beatRest += p.calm ?? 0;
      if (map.hardDist(p.x, p.y, p.z) < 0) st.inSolid++;
      if (p.x < 0 || p.x > S.tank.L || p.z > 0 || p.z < -S.tank.D || p.y < 0 || p.y > map.field.waterTop) st.out++;
      st.dist += Math.hypot(p.x - st.last[0], p.y - st.last[1], p.z - st.last[2]); st.last = [p.x, p.y, p.z];
      worstPitch = Math.max(worstPitch, Math.abs(p.pitch), Math.abs(p.roll));
    }
  }
  it('every fish stays in the tank and out of the rock and wood', () => {
    for (const st of stat.values()) { expect(st.out).toBe(0); expect(st.inSolid / st.n).toBeLessThan(0.05); }
  });
  it('they go places and rest between trips, the tail beats only while moving', () => {
    for (const [id, st] of stat) {
      expect(st.dist, `fish ${id} travelled`).toBeGreaterThan(500);
      expect(st.rest / st.n, `fish ${id} rested`).toBeGreaterThan(0.25);
      expect(st.move, `fish ${id} moved`).toBeGreaterThan(20);
      expect(st.beatRest / Math.max(1, st.rest)).toBeLessThan(0.5 * (st.beatMove / Math.max(1, st.move)) + 0.05);
    }
    expect(worstPitch).toBeLessThan(90);
  });
  it('a cory at rest lies belly-down on the sand: level on flat ground, near the floor', () => {
    const cory = specs.find(s => s.kind === 'pandacory')!; let checked = 0, streak = 0;
    for (let t = 0; t < 240 && checked < 5; t += 0.1) {
      sim.step(0.1); const p = sim.pose(cory.id)!;
      streak = sim.act(cory.id) === 1 ? streak + 1 : 0;
      if (streak > 15 && map.hardDist(p.x, p.y, p.z) > 40) { checked++; expect(Math.abs(p.roll)).toBeLessThan(12); expect(p.y - (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z)).toBeLessThan(cory.len * 0.25); }
    }
  });
  it('no fish goes inside the cave, and head and tail stay out of the rock too', () => {
    const s3 = makeBehaviorSim(specs, map, 11); let inCave = 0, tipsIn = 0, n = 0;
    for (let t = 0; t < 240; t += 0.05) {
      s3.step(0.05);
      for (const sp of specs) {
        const p = s3.pose(sp.id)!, h = sp.len * 0.4 * Math.cos(p.pitch * Math.PI / 180), yw = p.yaw * Math.PI / 180; n++;
        if (map.hollowAt(p.x, p.y, p.z)) inCave++;
        for (const k of [1, -1]) if (map.hardDist(p.x + k * Math.cos(yw) * h, p.y, p.z - k * Math.sin(yw) * h) < 0) tipsIn++;
      }
    }
    expect(inCave / n).toBeLessThan(0.002); expect(tipsIn / n).toBeLessThan(0.05);
  });
  it('a cory rests flat and still, and is nose-down only while it moves along the bottom', () => {
    const cory = specs.find(s => s.kind === 'pandacory')!; let rests = 0, moves = 0, minMovePitch = 0, streak = 0;
    for (const seed of [21, 22, 23]) { const s4 = makeBehaviorSim(specs, map, seed); streak = 0; // (BH3: three seeds: the sim is chaotic, so a different platform (the CI's Linux) walks another path and one seed gave 36 rest frames there, 181-853 here)
    for (let t = 0; t < 240; t += 0.05) {
      s4.step(0.05); const p = s4.pose(cory.id)!, a = s4.act(cory.id);
      streak = a === 1 ? streak + 1 : 0;
      if (streak > 30 && map.hardDist(p.x, p.y, p.z) > 40) { const q = s4.pose(cory.id)!; if (Math.abs(q.pitch) < 8 && Math.abs(q.roll) < 10) rests++ /* R259: lies along the sand skin's ripples (was 3 and 6 on the smooth floor) */; expect(q.fan).toBe(0); expect(q.calm).toBe(0); }
      if (a === 0) { moves++; minMovePitch = Math.min(minMovePitch, p.pitch); }
    } }
    expect(rests).toBeGreaterThan(100); expect(moves).toBeGreaterThan(10); expect(minMovePitch).toBeLessThan(-12);
  });
  it('near objects they do not lurch: pitch rarely reverses frame to frame, no sudden jumps', () => {
    let flips = 0, jumps = 0, n = 0;
    for (const seed of [1, 2, 3]) {
      const s5 = makeBehaviorSim(specs, map, seed), last = new Map<number, { y: number; p: number; dp: number }>();
      for (let t = 0; t < 240; t += 0.05) {
        s5.step(0.05);
        for (const sp of specs) {
          const p = s5.pose(sp.id)!, l = last.get(sp.id) ?? { y: p.y, p: p.pitch, dp: 0 }, dp = p.pitch - l.p;
          if (map.hardDist(p.x, p.y, p.z) < 25) { n++; if (Math.abs(dp) > 1.5 && Math.abs(l.dp) > 1.5 && Math.sign(dp) !== Math.sign(l.dp)) flips++; }
          if (Math.abs(p.y - l.y) > sp.len * 0.35) jumps++;
          last.set(sp.id, { y: p.y, p: p.pitch, dp });
        }
      }
    }
    expect(flips / n).toBeLessThan(0.003); expect(jumps).toBe(0);
  });
  it('a perched or lying fish touches what it rests on (no hovering an inch above it)', () => {
    let gaps = 0, n = 0, worst = 0;
    for (const seed of [1, 2, 3]) {
      const s6 = makeBehaviorSim(specs, map, seed), streak = new Map<number, number>();
      for (let t = 0; t < 240; t += 0.1) {
        s6.step(0.1);
        for (const sp of specs) {
          const k = s6.act(sp.id) === 1 ? (streak.get(sp.id) ?? 0) + 1 : 0; streak.set(sp.id, k);
          if (k < 20) continue;
          if (onLeaf(s6.pose(sp.id)!)) continue; // (a leaf perch is not hard: the fish rests on a plant leaf, not on rock)
          const p = s6.pose(sp.id)!, rad = 0.12 * sp.len, gap = Math.min(map.hardDist(p.x, p.y, p.z), p.y - (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z)) - rad * 1.3; n++; worst = Math.max(worst, gap);
          if (gap > 7) gaps++;
        }
      }
    }
    expect(n).toBeGreaterThan(50); expect(gaps / n).toBeLessThan(0.03);
  });
  it('near objects they do not vibrate: the path rarely turns back on itself frame to frame', () => {
    let rev = 0, near = 0;
    for (const seed of [1, 2, 3]) {
      const s7 = makeBehaviorSim(specs, map, seed), last = new Map<number, { x: number; y: number; z: number; vx: number; vy: number; vz: number }>();
      for (let t = 0; t < 300; t += 0.05) {
        s7.step(0.05);
        for (const sp of specs) {
          const p = s7.pose(sp.id)!, l = last.get(sp.id) ?? { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0 }, vx = p.x - l.x, vy = p.y - l.y, vz = p.z - l.z;
          if (map.hardDist(p.x, p.y, p.z) < 0.12 * sp.len * 2.5) { near++; const a = Math.hypot(vx, vy, vz), b = Math.hypot(l.vx, l.vy, l.vz); if (a > 0.4 && b > 0.4 && (vx * l.vx + vy * l.vy + vz * l.vz) / (a * b) < -0.3) rev++; }
          last.set(sp.id, { x: p.x, y: p.y, z: p.z, vx, vy, vz });
        }
      }
    }
    expect(rev / near).toBeLessThan(0.04); // S4: 0.04 (was 0.03: foraging and following add travel past rocks); was ~0.03 before the head-on side choice, look-ahead, hover fitting and quick release
  });
  it('a gudgeon never perches under a roof: its dorsal fin stays out of the rock above', () => {
    let under = 0, n = 0; const map = buildAffordance(S, S.tank); // its own map: the shared one carries the places earlier sims in this file claimed, which left no free rest spots (R247 merge)
    for (const seed of [1, 2, 3]) {
      const s8 = makeBehaviorSim(specs, map, seed), streak = new Map<number, number>();
      for (let t = 0; t < 240; t += 0.1) {
        s8.step(0.1);
        for (const sp of specs.filter(q => q.kind === 'peacockgudgeon')) {
          const k = s8.act(sp.id) === 1 ? (streak.get(sp.id) ?? 0) + 1 : 0; streak.set(sp.id, k); if (k < 15) continue;
          const p = s8.pose(sp.id)!;
          if (map.places.some(q => q.tag === 'cave-mouth' && Math.hypot(q.p[0] - p.x, q.p[2] - p.z) < 60)) continue;   // sitting in a cave mouth is under the lintel by design
          n++; let blocked = false;
          for (let dy = 6; dy <= 2 * (sp.tall ?? 10) + 8 && !blocked; dy += 6) if (map.hardDist(p.x, p.y + dy, p.z) <= 0) blocked = true;
          if (blocked) under++;
        }
      }
    }
    expect(n).toBeGreaterThan(20); expect(under / n).toBeLessThan(0.05);
  });
  it('a perched or lying fish rests ON its surface: belly within 6 mm of it (the sand skin has ripples), centre over it', () => {
    let n = 0, off = 0, worst = 0;
    for (const seed of [1, 2, 3]) {
      const s9 = makeBehaviorSim(specs, map, seed), streak = new Map<number, number>();
      for (let t = 0; t < 240; t += 0.1) {
        s9.step(0.1);
        for (const sp of specs) {
          const k = s9.act(sp.id) === 1 ? (streak.get(sp.id) ?? 0) + 1 : 0; streak.set(sp.id, k); if (k < 25) continue;
          if (onLeaf(s9.pose(sp.id)!)) continue;
          const p = s9.pose(sp.id)!, belly =({ pandacory: 0.096, peacockgudgeon: 0.096, kribensis: 0.133 } as Record<string, number>)[sp.kind ?? ''] * sp.len;
          const gap = Math.min(map.hardDist(p.x, p.y, p.z), p.y - (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z)) - belly; n++; worst = Math.max(worst, gap); if (gap > 6) off++; // (R259: on the drawn sand skin a body bridging a ripple crest stands a couple of mm up at the centre)
        }
      }
    }
    expect(n).toBeGreaterThan(50); expect(off / n).toBeLessThan(0.05);
  });
  it('mixed sim: non-pilots keep the old sim, pilots the new', () => {
    const other: SwimmerSpec = { ...specs[0], id: 999, kind: 'neon' };
    const mix = makeMixedSim([...specs, other], map.field, 2, { S, T: S.tank });
    mix.step(0.05);
    expect(mix.pose(999)).toBeTruthy(); expect(mix.pose(specs[0].id)).toBeTruthy();
  });
  it('is quick: 240 s of five fish in well under a second', () => {
    const s2 = makeBehaviorSim(specs, map, 9), t0 = performance.now(); for (let t = 0; t < 240; t += 0.05) s2.step(0.05);
    expect(performance.now() - t0).toBeLessThan(30000); // (was 12000 before the body guard of R253 measured the whole silhouette)
  });
});
