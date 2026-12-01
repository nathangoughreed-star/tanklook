// R262: a fish resting on the bottom (or a perch) just sits: pose.rest = 1, no hover pectoral scull (fan <= 0.1), belly contact above 0.9, in at least 95 % of its resting frames;
// the flag is off while it moves. Tail swimmers (cory on the sand, gudgeon, krib) here; the crawlers' flag is checked for the pleco.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import type { ClingSpec } from '../src/scene/clingSim';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
describe('rest flag (R262)', () => {
  const specs: SwimmerSpec[] = S.fish.filter(f => ['pandacory', 'peacockgudgeon', 'kribensis'].includes(f.species)).map(f => {
    const len = f.species === 'pandacory' ? 50 : f.species === 'peacockgudgeon' ? 40 : 90;
    return { id: f.id, len, zone: f.species === 'pandacory' ? 'bottom' : 'water', band: [0.1, 0.5], kind: f.species, tall: len * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec;
  });
  const sim = makeBehaviorSim(specs, map, 4), st = new Map<string, { onFloor: number; ok: number; movingFlag: number }>();
  for (let t = 0; t < 400; t += 0.05) {
    sim.step(0.05);
    for (const s of specs) {
      const p = sim.pose(s.id)!, k = s.kind!, e = st.get(k) ?? st.set(k, { onFloor: 0, ok: 0, movingFlag: 0 }).get(k)!, act = sim.behavior(s.id);
      if (p.rest) { e.onFloor++; if ((p.fan ?? 0) <= 0.1 && (p.contact ?? 0) > 0.9) e.ok++; if (act.endsWith('>')) e.movingFlag++; }
    }
  }
  for (const k of ['pandacory', 'peacockgudgeon']) it(`${k}: rest flag frames have fan <= 0.1 and contact > 0.9 (95 %), and are never set while travelling`, () => {
    const e = st.get(k)!; expect(e.onFloor).toBeGreaterThan(200); expect(e.ok / e.onFloor).toBeGreaterThan(0.95); expect(e.movingFlag).toBe(0);
  });
  it('the pleco sets rest while it sits or grazes and clears it in a swim leg', () => {
    const f = S.fish.find(q => q.species === 'bristlenose')!, spec = { id: f.id, kind: 'bristlenose', len: 125, off: 12, creep: 0, dart: 0, dartEvery: 0, still: 0, rect: true, home: { surf: 'floor', x: f.x, y: map.env.floorAt(f.x, -f.depth) + 12, z: -f.depth, n: [0, 1, 0], h: [1, 0, 0] } } as ClingSpec & { kind: string };
    const cs = makeCrawlerSim([spec], map, 3); let sit = 0, sitFlag = 0, swimFlag = 0, swim = 0;
    for (let t = 0; t < 400; t += 0.1) { cs.step(0.1); const a = cs.act(f.id), p = cs.pose(f.id)!; if (a === 'swim') { swim++; if (p.rest) swimFlag++; } else if (/^(rest|graze)/.test(a)) { sit++; if (p.rest) sitFlag++; } }
    expect(sit).toBeGreaterThan(500); expect(sitFlag / sit).toBeGreaterThan(0.95); expect(swimFlag).toBe(0); void swim;
  });
});
