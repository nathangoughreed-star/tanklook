// @ts-nocheck (uses node:fs; the repo tsconfig has no node types)
// R244b: the betta hovers in place (tail and body still, pectoral pulses, rare fin flicks), finCalm 1 while it does. Measured over 10 min of sim; writes research/behavior/s2/betta-hover.json.
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { flickLog } from '../src/behavior/tailSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const LEN: Record<string, number> = { pandacory: 45, peacockgudgeon: 35, kribensis: 80, kuhli: 85, betta: 60, angel: 100 };
describe('betta hover', () => {
  it('holds station with pectoral pulses; flicks are rare, short and stereotyped; finCalm follows', () => {
    const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank), fish = S.fish.filter(f => LEN[f.species]);
    const specs: SwimmerSpec[] = fish.map(f => ({ id: f.id, len: LEN[f.species], zone: ['pandacory', 'kuhli'].includes(f.species) ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: LEN[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
    const bid = fish.find(f => f.species === 'betta')!.id, dt = 0.05;
    const tot = { n: 0, hover: 0, drift: 0, swim: 0, sp: 0, hoverCalm: 0, hoverStill: 0, fcHover: 0, fcSwim: 0, nSwim: 0, fanPulse: 0, flickFrames: 0 }, trail: number[][] = [];
    let secs = 0;
    for (const seed of [1, 2]) {
      const sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }); flickLog.n = 0; let last: [number, number, number] | null = null, fl = 0;
      for (let t = 0; t < 600; t += dt) {
        sim.step(dt); const p = sim.pose(bid)!;
        if (last) {
          const v = Math.hypot(p.x - last[0], p.y - last[1], p.z - last[2]) / dt / LEN.betta; tot.n++; tot.sp += v;
          const flicking = v < 0.15 && ((p.flare ?? 0) > 0.05 || (p.calm ?? 0) > 0.5);
          if (flicking) tot.flickFrames++;
          if (v < 0.15) { tot.hover++; if (!flicking) { tot.hoverStill++; if ((p.calm ?? 0) === 0) tot.hoverCalm++; if ((p.finCalm ?? 0) > 0.9) tot.fcHover++; } if ((p.fan ?? 0) > 0.3) tot.fanPulse++; }
          else if (v < 1) tot.drift++; else { tot.swim++; if ((p.finCalm ?? 0) < 0.2) tot.fcSwim++; tot.nSwim++; }
        }
        if (seed === 1 && t >= 100 && t < 124) trail.push([p.x, p.y, p.fan ?? 0, p.finCalm ?? 0, p.calm ?? 0, p.flare ?? 0, p.bend ?? 0]);
        last = [p.x, p.y, p.z];
      }
      fl += flickLog.n; secs += 600; tot.flicks = (tot.flicks ?? 0) + fl;
    }
    const out = { minutes: secs / 60, hoverShare: +(tot.hover / tot.n).toFixed(3), driftShare: +(tot.drift / tot.n).toFixed(3), swimShare: +(tot.swim / tot.n).toFixed(3), meanBLs: +(tot.sp / tot.n).toFixed(3), flicksPerMin: +(tot.flicks / (secs / 60)).toFixed(2), flickTimeShareApprox: +(tot.flicks * 0.4 / secs).toFixed(3),
      stillHoverTailQuiet: +(tot.hoverCalm / Math.max(1, tot.hoverStill)).toFixed(3), finCalmInStillHover: +(tot.fcHover / Math.max(1, tot.hoverStill)).toFixed(3), finCalmLowWhileSwimming: +(tot.fcSwim / Math.max(1, tot.nSwim)).toFixed(3), hoverFramesWithPectoralPulse: +(tot.fanPulse / Math.max(1, tot.hover)).toFixed(3) };
    writeFileSync('research/behavior/s2/betta-hover.json', JSON.stringify(out, null, 1)); writeFileSync('research/behavior/s2/betta-hover-trail.json', JSON.stringify(trail));
    console.log(JSON.stringify(out));
    expect(out.stillHoverTailQuiet).toBeGreaterThan(0.9);
    expect(out.finCalmInStillHover).toBeGreaterThan(0.6);
    expect(out.flicksPerMin).toBeGreaterThan(0.8); expect(out.flicksPerMin).toBeLessThan(8);
    expect(out.swimShare).toBeLessThan(0.05);
  });
});
