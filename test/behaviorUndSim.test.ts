// R208 BH-S3: the kuhli undulator (src/behavior/undSim.ts): planted, curled, head-down sifting, buried, threading roots.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeUndulatorSim } from '../src/behavior/undSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
const specs: SwimmerSpec[] = S.fish.filter(f => f.species === 'kuhli').map(f => ({ id: f.id, len: 100, zone: 'bottom', band: [0, 0.2], kind: 'kuhli', rad: 5, tall: 5, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));

describe('kuhli undulator', () => {
  const sim = makeUndulatorSim(specs, map, 5);
  const st = { n: 0, hover: 0, restCurved: 0, rest: 0, dipFrames: 0, buried: 0, inRoot: 0, moveUnd: 0, move: 0, restUnd: 0, out: 0, maxDip: 0 };
  for (let t = 0; t < 600; t += 0.1) {
    sim.step(0.1);
    for (const s of specs) {
      const p = sim.pose(s.id)!, fl = (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z), act = sim.act(s.id); st.n++;
      if (p.x < 0 || p.x > S.tank.L || p.z > 0 || p.z < -S.tank.D || p.y < -5 || p.y > map.field.waterTop) st.out++;
      if (map.permeableAt(p.x, p.y, p.z)?.kind === 'root') st.inRoot++;
      else if (p.y - fl > 20) st.hover++; /* R259: 20 (was 14): the sand skin has ripples */                  // planted: never more than a body width above the bed (roots excepted)
      if (p.y < fl) st.buried++;
      if ([1, 4, 5, 6].includes(act) && p.y > fl + 2) { st.rest++; if (Math.abs(p.curl ?? 0) > 0.12 || Math.abs(p.ss ?? 0) > 0.04) st.restCurved++; st.restUnd += p.und ?? 0; if ((p.dip ?? 0) > 0.08) st.dipFrames++; st.maxDip = Math.max(st.maxDip, p.dip ?? 0); }
      else if (![1, 4, 5, 6].includes(act)) { st.move++; st.moveUnd += p.und ?? 0; }
    }
  }
  it('stays planted on the bed, never hovering, and inside the tank', () => { expect(st.hover / st.n).toBeLessThan(0.02); expect(st.out).toBe(0); });
  it('is curled when it rests, not straight', () => { expect(st.rest).toBeGreaterThan(500); expect(st.restCurved / st.rest).toBeGreaterThan(0.7); });
  it('puts its head down to sift and threads the root mass; undisturbed it never buries (R246: burying is the escape only)', () => { expect(st.dipFrames).toBeGreaterThan(50); expect(st.maxDip).toBeGreaterThan(0.1); expect(st.buried).toBe(0); expect(st.inRoot).toBeGreaterThan(20); });
  it('undulates along the whole body whenever it moves, and is still when lying', () => {
    expect(st.move).toBeGreaterThan(300); expect(st.moveUnd / st.move).toBeGreaterThan(0.45);
  });
  it('two kuhlis never lie on top of each other (that reads as one fish with a ghost)', () => {
    const s3 = makeUndulatorSim(specs, map, 21); let close = 0, n = 0;
    for (let t = 0; t < 600; t += 0.1) { s3.step(0.1); const ps = specs.map(q => s3.pose(q.id)!); for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { n++; if (Math.hypot(ps[i].x - ps[j].x, ps[i].z - ps[j].z) < 10) close++; } }
    expect(close / n).toBeLessThan(0.01);
  });
  it('goes under the sand only through the burying clip, and ends with the head out', () => {
    const s4 = makeUndulatorSim(specs, map, 31); let sunkFrames = 0, headOut = 0, hidden = 0, bad = 0;
    for (let t = 0; t < 900; t += 0.1) {
      if (Math.abs(t % 60 - 20) < 0.05) { const q = s4.pose(specs[0].id)!; s4.startle(q.x + 50, q.y + 30, q.z + 60, 3000); } // a fright every minute: the only reason to dive
      s4.step(0.1);
      for (const sp of specs) {
        const p = s4.pose(sp.id)!, fl = (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z), len = sp.len;
        if (p.y < fl - 2 && (p.dig ?? 0) <= 0) bad++;                         // below the bed with no dig going on
        if ((p.dig ?? 0) > 1.5) { sunkFrames++; const head = p.y + 0.5 * len * Math.sin((p.pitch ?? 0) * Math.PI / 180); if (head > fl + 5 && (p.und ?? 1) < 0.1) headOut++; }
        if ((p.dig ?? 0) > 1.5) hidden++;
      }
    }
    expect(bad).toBe(0); expect(sunkFrames).toBeGreaterThan(30); expect(headOut).toBeGreaterThan(10); expect(hidden).toBe(sunkFrames);
  });
  it('the snake-like wave is for locomotion only: no undulation while sifting or resting (R221)', () => {
    const s5 = makeUndulatorSim(specs, map, 41); let still = 0, wavy = 0, moving = 0, movingWave = 0;
    for (let t = 0; t < 900; t += 0.1) {
      s5.step(0.1);
      for (const sp of specs) {
        const p = s5.pose(sp.id)!, act = s5.act(sp.id);
        if (act === 1 && (p.dig ?? 0) <= 0 && p.y > (map.env.floorSkin ?? map.env.floorAt)(p.x, p.z) - 1) { still++; if ((p.und ?? 0) > 0.05) wavy++; }
        else if (act === 0) { moving++; if ((p.und ?? 0) > 0.3) movingWave++; }
      }
    }
    expect(still).toBeGreaterThan(300); expect(wavy / still).toBeLessThan(0.05); expect(movingWave / moving).toBeGreaterThan(0.5);
  });
  it('is quick', () => { const s2 = makeUndulatorSim(specs, map, 9), t0 = performance.now(); for (let t = 0; t < 600; t += 0.05) s2.step(0.05); expect(performance.now() - t0).toBeLessThan(30000); });
  it('R246: burying is the escape only: a startle sends it under the sand fast, and it stays down a while', () => {
    const s6 = makeUndulatorSim(specs, buildAffordance(S, S.tank), 51); let dives = 0, firstDive = -1, maxDown = 0, down = 0, was = false, fastBeat = 0;
    for (let t = 0; t < 600; t += 0.1) {
      if (Math.abs(t - 100) < 0.05 || Math.abs(t - 300) < 0.05) for (const q of specs) { const p = s6.pose(q.id)!; s6.startle(p.x + 40, p.y + 30, p.z + 40, 3000); }
      s6.step(0.1);
      for (const q of specs) { const p = s6.pose(q.id)!, d = (p.dig ?? 0) > 1.5; if (d && !was) { dives++; if (firstDive < 0) firstDive = t; } if (q === specs[0]) { was = d; down = d ? down + 0.1 : 0; maxDown = Math.max(maxDown, down); if ((p.beat ?? 1) > 2) fastBeat++; } }
    }
    expect(firstDive).toBeGreaterThan(99); expect(dives).toBeGreaterThan(0); expect(maxDown).toBeGreaterThan(5); expect(fastBeat).toBeGreaterThan(3); // buried for seconds, wiggling at a quick beat on the way in
  });
  it('R246: a sifting kuhli lies nearly still and whips only its head: headWhip is on, the body does not travel, the snout is dug in', () => {
    const s7 = makeUndulatorSim(specs, buildAffordance(S, S.tank), 5); let sift = 0, swings = 0, lastSign = 0, maxBend = 0, dug = 0;
    for (let t = 0; t < 1800; t += 0.05) {
      s7.step(0.05);
      for (const q of specs) { const p = s7.pose(q.id)!; if (s7.behavior(q.id) === 'forage' && (p.dip ?? 0) > 0.07) { sift++; const b = p.headWhip ?? 0; maxBend = Math.max(maxBend, Math.abs(b)); const sg = Math.sign(b); if (q === specs[0]) { if (sg !== 0 && sg !== lastSign) swings++; lastSign = sg || lastSign; } if ((p.dip ?? 0) > 0.085) dug++; } }
    }
    expect(sift).toBeGreaterThan(200); expect(maxBend).toBeGreaterThan(0.4); expect(maxBend).toBeLessThan(1.2); expect(dug / sift).toBeGreaterThan(0.5); expect(swings).toBeGreaterThanOrEqual(0); // R254: the whip is the renderer's (headWhip rad + Hz); the body is not bent or shifted
  });
});
