// @ts-nocheck (R279 stage 1b probe, opt-in R279_TWITCH=1; test-only logging, no behavior change): per-frame synchronized series of a danio school for the twitch investigation.
// Per fish and frame (60 Hz): yaw (deg), pulse envelope A, static bend angle B (deg, head tangent minus tail tangent of the drawn curl/bend/S, no tail beat),
// full tail-tip lateral offset WITH the ordinary beat (BL), calm, speed (BL/s), sub-mode. Writes <R279_OUT>/<label>-s<seed>.json.
// R279_TWITCH=1 R279_OUT=<dir> R279_SECS=300 R279_SEEDS=1,2,3 npx vitest run test/r279TwitchProbe.test.ts
import { describe, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { STYLE } from '../src/scene/fishBehavior';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { buildAffordance } from '../src/behavior/affordance';
import { makeMixedSim } from '../src/behavior/mixSim';
import { lateral } from '../src/behavior/bodyFlex';
import { getSpecies } from '../src/data/species';
const N = Number(process.env.R279_N ?? 10), SECS = Number(process.env.R279_SECS ?? 300), OUT = process.env.R279_OUT ?? 'research/behavior/loco/lab/r279-1b/series';
const LABELS = (process.env.R279_LABELS ?? 'old,D,Dbend,Dcalm,Dbendcalm').split(',');
const DT = 1 / 60;
export function setFlags(label: string) {
  const W: any = globalThis; if (!W.window) W.window = globalThis;
  delete W.__pulseTurn; delete W.__pulseVar; delete W.__pulseBend; delete W.__pulseCalm; delete W.__pulseCancelLog;
  if (label !== 'old') { W.__pulseTurn = true; W.__pulseVar = 'D'; W.__pulseBend = label.startsWith('Dbend'); W.__pulseCalm = label.endsWith('calm'); }
}
const tang = (P: any, len: number, s: number) => { const h = 0.02; return Math.atan((lateral(P, len, s + h, 0) - lateral(P, len, s - h, 0)) / (2 * h)); };
function run(label: string, seed: number) {
  setFlags(label);
  const S = bh1Scene().tanks[0]; const base = S.fish.reduce((m: number, f: any) => Math.max(m, f.id), 0);
  for (let i = 0; i < N; i++) S.fish.push({ id: base + 1 + i, species: 'danio', x: 200 + (i * 71) % 500, y: 120 + (i * 37) % 200, depth: 80 + (i * 53) % 260, yaw: 0, pitch: 0, roll: 0, bend: 0 });
  const fish = S.fish.filter((f: any) => f.species === 'danio'), sp = getSpecies('danio')!, len = sp.tl;
  const specs = fish.map((f: any) => ({ id: f.id, len, zone: 'water', band: [0.1, 0.6], kind: 'danio', sex: 'm', tall: len * sp.aspect / 2, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 }, style: STYLE.danio }));
  const map = buildAffordance(S, S.tank), sim = makeMixedSim(specs, map.field, seed, { S, T: S.tank }); sim.setEvents?.(false);
  const ser: any = { label, seed, dt: DT, len, cancels: [], full: process.env.R279_DUMP ? [] as any[] : undefined, ids: specs.map((x: any) => x.id), fish: specs.map(() => ({ cl: [], cl0: [], tip: [], mid: [], yaw: [], A: [], B: [], tail: [], calm: [], spd: [], sub: [], x: [], z: [] })) };
  const last = specs.map(() => null as any); let t = 0; const CL: any[] = []; (globalThis as any).__pulseCancelLog = CL;
  for (let k = 0; k < SECS / DT; k++, t += DT) {
    sim.step(DT); while (CL.length) ser.cancels.push({ k, ...CL.shift() });
    specs.forEach((s, j) => {
      const p = sim.pose(s.id), F = ser.fish[j]; const P = { calm: 0, thrust: p.thrust, und: 0, bend: p.bend, curl: p.curl, ss: p.ss };
      const B = (tang(P, len, 0.1) - tang(P, len, 0.9)) * 180 / Math.PI;
      const tailFull = lateral({ calm: p.calm ?? 1, thrust: p.thrust, und: p.und, bend: p.bend, curl: p.curl, ss: p.ss, headWhip: p.headWhip, headWhipHz: p.headWhipHz }, len, 1, t) - lateral({ ...P }, len, 1, 0);   // the tail beat alone, bend removed
      const spd = last[j] ? Math.hypot(p.x - last[j].x, p.z - last[j].z) / len / DT : 0; last[j] = p;
      const full = { calm: p.calm ?? 1, thrust: p.thrust, und: p.und, bend: p.bend, curl: p.curl, ss: p.ss, headWhip: p.headWhip, headWhipHz: p.headWhipHz }; F.tip.push(+lateral(full, len, 1, t).toFixed(4)); F.mid.push(+lateral(full, len, 0.5, t).toFixed(4));
      { // drawn-body clearance: min over 5 body points of the field clearance (mm) with the drawn bend, and for the same pose with a straight body (cl0); fish length axis = (cos yaw, -sin yaw), local +z = (sin yaw, cos yaw); head at +x of the middle
        const yr = p.yaw * Math.PI / 180, fx = Math.cos(yr), fz = -Math.sin(yr), sx = Math.sin(yr), sz = Math.cos(yr); let m = 1e9, m0 = 1e9;
        for (const sb of [0, 0.25, 0.5, 0.75, 1]) { const along = (0.5 - sb) * len, lat = lateral(full, len, sb, t) * len; const px = p.x + fx * along, pz = p.z + fz * along; m = Math.min(m, map.field.clearance(px + sx * lat, p.y, pz + sz * lat, undefined, 400)); m0 = Math.min(m0, map.field.clearance(px, p.y, pz, undefined, 400)); }
        F.cl.push(+m.toFixed(1)); F.cl0.push(+m0.toFixed(1)); }
      if (ser.full) { (ser.full[k] ??= [])[j] = JSON.parse(JSON.stringify(p)); }
      F.yaw.push(+p.yaw.toFixed(2)); F.A.push(+((p.pulse ?? 0)).toFixed(3)); F.B.push(+B.toFixed(2)); F.tail.push(+tailFull.toFixed(4)); F.calm.push(+(p.calm ?? 1).toFixed(3)); F.spd.push(+spd.toFixed(2)); F.sub.push(p.sub ?? -1); F.x.push(+p.x.toFixed(1)); F.z.push(+p.z.toFixed(1));
    });
  }
  return ser;
}
describe.skipIf(!process.env.R279_TWITCH)('r279 twitch probe', () => {
  it('series', () => {
    mkdirSync(OUT, { recursive: true });
    for (const seed of (process.env.R279_SEEDS ?? '1,2,3').split(',').map(Number)) for (const label of LABELS) {
      const t0 = Date.now(); const s = run(label, seed); writeFileSync(`${OUT}/${label}-s${seed}.json`, JSON.stringify(s)); console.log('R279SERIES', label, seed, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    }
  }, 3_000_000);
});
