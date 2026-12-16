// @ts-nocheck (LO1 probe, opt-in LO1_PULSE=1): why does ?pulse (variant D) turn a school 2.3x as much? Heading travel per fish per minute, split into pulse frames and others; reversals within 1 s.
import { describe, it } from 'vitest';
import { STYLE } from '../src/scene/fishBehavior';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { buildAffordance } from '../src/behavior/affordance';
import { makeMixedSim } from '../src/behavior/mixSim';
import { getSpecies } from '../src/data/species';
function run(label: string, seed: number, secs: number, N: number) {
  const W: any = globalThis; if (!W.window) W.window = globalThis;
  if (label === 'old') { delete W.__pulseTurn; delete W.__pulseVar; delete W.__pulseBend; } else { W.__pulseTurn = true; W.__pulseVar = label === 'Dbend' ? 'D' : label; W.__pulseBend = label === 'Dbend'; }
  const S = bh1Scene().tanks[0]; const base = S.fish.reduce((m: number, f: any) => Math.max(m, f.id), 0);
  for (let i = 0; i < N; i++) S.fish.push({ id: base + 1 + i, species: 'danio', x: 200 + (i * 71) % 500, y: 120 + (i * 37) % 200, depth: 80 + (i * 53) % 260, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  const fish = S.fish.filter((f: any) => f.species === 'danio'), sp = getSpecies('danio')!, len = sp.tl;
  const specs = fish.map((f: any) => ({ id: f.id, len, zone: 'water', band: [0.1, 0.6], kind: 'danio', sex: 'm', tall: len * sp.aspect / 2, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 }, style: STYLE.danio }));
  const map = buildAffordance(S, S.tank), sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }); sim.setEvents?.(false);
  const dt = 0.04, last = new Map(), lastRate = new Map(), lastSignT = new Map();
  let trav = 0, travPulse = 0, rev = 0, frames = 0, pulseFrames = 0, n = 0;
  for (let t = 0; t < secs; t += dt) {
    sim.step(dt); if (t < 5) { for (const s of specs) last.set(s.id, sim.pose(s.id).yaw); continue; }
    for (const s of specs) {
      const p = sim.pose(s.id), y0 = last.get(s.id); let d = ((p.yaw - y0 + 540) % 360) - 180; last.set(s.id, p.yaw); const a = Math.abs(d); trav += a; frames++;
      if ((p.pulse ?? 0) > 0) { travPulse += a; pulseFrames++; }
      const rate = d / dt; if (Math.abs(rate) > 60) { const sg = Math.sign(rate), ps = lastSignT.get(s.id); if (ps && ps.sg !== sg && t - ps.t < 1) rev++; lastSignT.set(s.id, { sg, t }); }
    }
  }
  const fishMinutes = specs.length * (secs - 5) / 60;
  return { degPerFishMin: Math.round(trav / fishMinutes), pulseShare: +(travPulse / Math.max(1, trav)).toFixed(2), pulseFrameShare: +(pulseFrames / frames).toFixed(3), reversalsPerFishMin: +(rev / fishMinutes).toFixed(2) };
}
describe.skipIf(!process.env.LO1_PULSE)('pulse school', () => {
  it('old vs D, 10 danios, 2 seeds x 120 s', () => { for (const label of ['old', 'D', 'Dbend']) for (const seed of [1, 2]) console.log('PULSESCHOOL', label, seed, JSON.stringify(run(label, seed, 120, 10))); }, 900_000);
});
