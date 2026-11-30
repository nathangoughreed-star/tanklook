// R208 BH-S5: displays: dominance and courting scripts (src/behavior/displays.ts) and how the tail swimmers and the pleco carry them out.
import { describe, expect, it } from 'vitest';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { makeUndulatorSim } from '../src/behavior/undSim';
import { makeCrawlerSim } from '../src/behavior/crawlSim';
import { Colony } from '../src/behavior/mind';
import { BH_SPECIES } from '../src/behavior/species';
import type { SwimmerSpec } from '../src/scene/swimTypes';
import type { ClingSpec } from '../src/scene/clingSim';

const S = bh1Scene().tanks[0];
const LEN: Record<string, number> = { pandacory: 50, peacockgudgeon: 40, kribensis: 90, kuhli: 100 };
const specsOf = (kinds: string[]): SwimmerSpec[] => S.fish.filter(f => kinds.includes(f.species)).map(f => ({ id: f.id, len: LEN[f.species], zone: f.species === 'pandacory' || f.species === 'kuhli' ? 'bottom' : 'water', band: [0.1, 0.5], kind: f.species, sex: f.sex, rad: f.species === 'kuhli' ? 5 : undefined, tall: LEN[f.species] * (f.species === 'kuhli' ? 0.05 : 0.12), home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
const run = (seed: number, secs: number) => {
  const map = buildAffordance(S, S.tank), col = new Colony(), specs = specsOf(['pandacory', 'peacockgudgeon', 'kribensis', 'kuhli']);
  const tail = makeBehaviorSim(specs.filter(s => s.kind !== 'kuhli'), map, seed, col), und = makeUndulatorSim(specs.filter(s => s.kind === 'kuhli'), map, seed, col);
  for (let t = 0; t < secs; t += 0.05) { tail.step(0.05); und.step(0.05); }
  return { col, tail, map };
};

describe('encounter scripts in the review tank (20 minutes, two seeds)', () => {
  const runs = [1, 2].map(sd => run(sd, 1200));
  const logs = runs.flatMap(r => r.col.enc.log.map(l => ({ ...l, kind: r.col.all.get(l.a)?.kind ?? '' }))), done = logs.filter(l => l.type !== 'dom' || l.winner >= 0); // an approach that is broken off (a fright) has no result
  it('dominance happens for gudgeons and kribs, as approach -> show -> charge -> break', () => {
    for (const k of ['peacockgudgeon', 'kribensis']) { const d = done.filter(l => l.type === 'dom' && l.kind === k); expect(d.length, k).toBeGreaterThanOrEqual(2); for (const l of d) { expect(l.phases[0]).toBe('approach'); expect(['show', 'sizeup']).toContain(l.phases[1]); } }
    expect(logs.filter(l => l.type === 'dom' && l.phases.includes('break')).length).toBeGreaterThan(4);
  });
  it('a display lasts the species time, a charge is capped, and encounters are not constant', () => {
    for (const l of done.filter(l => l.type === 'dom' && l.phases.includes('charge'))) {
      const sp = BH_SPECIES[l.kind].mind.display!;
      expect(l.show).toBeGreaterThanOrEqual(sp.show[0] - 0.1); expect(l.show).toBeLessThanOrEqual(sp.show[1] * (l.phases.includes('sizeup') ? 2 : 1) + 0.1);
      expect(l.charge).toBeLessThanOrEqual(sp.chase + 0.1);
    }
    for (const k of ['peacockgudgeon', 'kribensis']) expect(logs.filter(l => l.type === 'dom' && l.kind === k).length / 2, k).toBeLessThan(40); // per 20 minutes
  });
  it('courting: follow, lead, display at the mouth, she drifts off; the krib female quivers first; cory males trail a female in a line', () => {
    const court = (k: string) => logs.filter(l => l.type === 'court' && l.kind === k);
    expect(court('peacockgudgeon').length).toBeGreaterThanOrEqual(2); expect(court('kribensis').length).toBeGreaterThanOrEqual(1);
    for (const l of court('peacockgudgeon')) { expect(l.phases[0]).toBe('follow'); expect(l.phases).not.toContain('quiver'); }
    expect(court('kribensis').some(l => l.phases.includes('quiver'))).toBe(true);
    expect(logs.filter(l => l.type === 'court' && l.phases.includes('mouth') && l.phases.includes('drift')).length).toBeGreaterThanOrEqual(2);
    expect(logs.filter(l => l.type === 'line').length).toBeGreaterThanOrEqual(4);
  });
  it('R208b: same-sex rivals size each other up (sizeup phase, parallel and circling), and a krib male drives a female hard', () => {
    expect(done.filter(l => l.type === 'dom' && l.phases.includes('sizeup') && l.phases.includes('charge')).length).toBeGreaterThanOrEqual(2);
    expect(done.filter(l => l.type === 'dom' && l.kind === 'kribensis' && l.phases.includes('show') && !l.phases.includes('sizeup')).length + done.filter(l => l.type === 'dom' && l.phases.includes('show')).length).toBeGreaterThanOrEqual(1); // intruders still get the one-sided show
    // a krib pair alone in the tank (20 minutes): the male drives the female now and then, hard and persistently
    const map = buildAffordance(S, S.tank), col = new Colony(), ks = specsOf(['kribensis']), kt = makeBehaviorSim(ks, map, 1, col);
    for (let t = 0; t < 1200; t += 0.05) kt.step(0.05);
    expect(col.enc.log.filter(l => l.type === 'drive').length).toBeGreaterThanOrEqual(1);
  });
  it('no cave occupation: only males own places, courting leaves it that way', () => {
    for (const r of runs) { const females = new Set([...r.col.all.values()].filter(e => e.sex === 'f').map(e => e.id)); for (const p of r.map.places) if (p.owner != null) expect(females.has(p.owner)).toBe(false); }
  });
  it('rank is kept: after an encounter the winner outranks the loser (the latest result of each pair)', () => {
    const r = runs[0], d = r.col.enc.log.filter(l => l.type === 'dom' && l.winner >= 0);
    expect(d.length).toBeGreaterThan(3);
    const last = new Map<string, number>();
    for (const l of d) last.set([l.a, l.b].sort().join(':'), l.winner);
    let ok = 0; for (const [pair, w] of last) { const [x, y] = pair.split(':').map(Number), l = w === x ? y : x; if (r.col.enc.rankOf(w) >= r.col.enc.rankOf(l)) ok++; }
    expect(ok / last.size).toBeGreaterThan(0.7); // a later encounter with a third fish can move a rank, so not every pair
  });
});

describe('a display holds the pose: fins up, body nearly still', () => {
  it('while showing, the displayer is nearly still, fins fanned, display flag set', () => {
    let shown = 0, moving = 0, fanned = 0;
    const map = buildAffordance(S, S.tank), col = new Colony(), specs = specsOf(['pandacory', 'peacockgudgeon', 'kribensis']), tail = makeBehaviorSim(specs, map, 2, col);
    const last = new Map<number, [number, number, number]>();
    for (let t = 0; t < 900; t += 0.05) {
      tail.step(0.05);
      for (const s of specs) {
        const p = tail.pose(s.id)!, d = col.enc.directive(s.id), q = last.get(s.id) ?? [p.x, p.y, p.z]; last.set(s.id, [p.x, p.y, p.z]);
        if (d?.hold && d.fins && d.disp >= 1 && d.disp <= 3) { shown++; expect(p.disp).toBe(d.disp); if ((p.fan ?? 0) > 0.95) fanned++; if (Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) > 1.5) moving++; }
      }
    }
    expect(shown).toBeGreaterThan(40); expect(fanned / shown).toBeGreaterThan(0.95); expect(moving / shown).toBeLessThan(0.15);
  });
});

describe('pleco: fins spread, cheek spines (flag), a shove at an intruder near its cave', () => {
  it('a cory settled at the cave mouth brings out a display from the pleco, then it goes back to normal', () => {
    const map = buildAffordance(S, S.tank), col = new Colony(), f = S.fish.find(q => q.species === 'bristlenose')!;
    const cs = { id: f.id, len: 130, off: 8, creep: 1, kind: 'bristlenose', home: { x: f.x, y: f.y, z: -f.depth, h: [1, 0, 0], n: [0, 1, 0], surf: 'floor' } } as unknown as ClingSpec & { kind?: string };
    const crawl = makeCrawlerSim([cs], map, 3, col);
    const cave = map.places.find(p => p.tag === 'cave-in' && p.owner === f.id);
    expect(cave).toBeTruthy();
    const cory = specsOf(['pandacory'])[0]; cory.home = { x: cave!.p[0] + cave!.n[0] * 60, y: 12, z: cave!.p[2] + cave!.n[2] * 60, yaw: 0, pitch: 0, roll: 0 };
    const tail = makeBehaviorSim([cory], map, 3, col);
    crawl.mind(f.id)!.d.social = 1;
    let disp = 0; for (let t = 0; t < 400; t += 0.05) { tail.step(0.05); crawl.step(0.05); if (crawl.pose(f.id)!.disp === 3) disp++; if (disp > 10 && col.enc.log.length) break; }
    expect(col.enc.log.some(l => l.type === 'dom' && l.a === f.id)).toBe(true);
    expect(disp).toBeGreaterThan(10);
  });
});
