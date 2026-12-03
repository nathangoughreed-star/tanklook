// R253: the clipping measurement. Runs the bh1 behavior sim and, every few frames, takes each fish's real silhouette (collide.ts SHAPES: the body and flat fins, from its body plan) at the
// PRESENTED pose (yaw, pitch, roll, bend) and counts how far hardscape, glass, sand and the water line are inside it. Plain numbers, node only (tests and scripts); not imported by the app.
// Penetration depth of one point inside material = max(how deep the hardscape surface lies inside the point, how deep the point lies under the fish's skin): a nose 20 mm into a rock reads 20,
// a branch through the middle of an angelfish reads the half-height of the fish, a fin tip grazing a rock reads about 1.
import { bh1Scene } from './bh1Scene';
import { makeMixedSim } from './mixSim';
import { buildAffordance } from './affordance';
import { sdSolid, type Solid } from './shapes';
import { boundOf, capVsBody, makeXf, shapeOf, toWorldXf, volumePoints } from './collide';
import { sandBump, skinAmount } from '../scene/sandSkin';
import { getSpecies } from '../data/species';
import { REST_PITCH } from '../scene/fishBehavior';
import type { SwimmerSpec } from '../scene/swimTypes';
import type { V3 } from './shapes';

export const CLIP_KINDS = ['pandacory', 'peacockgudgeon', 'kribensis', 'kuhli', 'betta', 'angel'];
export interface ClipStat { frames: number; over3: number; over10: number; max: number; sum: number; sumSq: number; hist: number[] }
export interface ClipReport { kind: string; /** mm of body below the drawn sand while lying (not buried): 95th percentile and the worst, and how many frames */ sinkP95: number; sinkMax: number; sinkN: number; /** fin tips alone: share of frames over 10 mm and the max (fins may brush, so these are not in the bound) */ finOver10: number; finMax: number; fish: number; frames: number; any3: number; any10: number; max: number; p99: number; byKind: Record<string, { share3: number; share10: number; max: number }> }
const newStat = (): ClipStat => ({ frames: 0, over3: 0, over10: 0, max: 0, sum: 0, sumSq: 0, hist: new Array(61).fill(0) });
const SURF = ['rock', 'wood', 'cave', 'ornament', 'glassL', 'glassR', 'glassB', 'glassF', 'sand', 'water'] as const;

export interface ClipOpts { /** change the review tank first (a mounded, brushed substrate) */ prep?: (S: ReturnType<typeof bh1Scene>['tanks'][0]) => void; secs?: number; seeds?: number[]; dt?: number; every?: number; kinds?: string[]; step?: number; thresh?: number; onHit?: (h: { kind: string; id: number; t: number; worst: number; surf: string; axial?: number; pose: any; beh: string }) => void; sim?: (specs: SwimmerSpec[], map: ReturnType<typeof buildAffordance>['field'], seed: number, w: { S: any; T: any }) => any }
export function measureClip(o: ClipOpts = {}): ClipReport[] {
  const secs = o.secs ?? 600, seeds = o.seeds ?? [1], dt = o.dt ?? 0.05, every = o.every ?? 2, step = o.step ?? 5, kinds = o.kinds ?? CLIP_KINDS, th = o.thresh ?? 3;
  const S = bh1Scene().tanks[0]; o.prep?.(S); const fish = S.fish.filter(f => kinds.includes(f.species));
  const stats: Record<string, { all: ClipStat; by: Record<string, ClipStat>; ids: Set<number> }> = {};
  for (const seed of seeds) {
    const specs: SwimmerSpec[] = fish.map(f => {
      const sp = getSpecies(f.species)!, len = sp.tl;
      return { id: f.id, len, zone: sp.zone === 'bottom' ? 'bottom' : 'water', band: [0.1, 0.6], kind: f.species, sex: f.sex ?? 'm', tall: len * sp.aspect / 2, rad: sp.zone === 'bottom' && REST_PITCH[sp.id] !== undefined ? sp.rest * len / 1.3 : undefined, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec;
    });
    const sim = (o.sim ?? makeMixedSim)(specs, undefined as never, seed, { S, T: S.tank }) as ReturnType<typeof makeMixedSim>, map = sim.map!;
    const env = map.env, skinFn = sandBump(S.layout.seed, skinAmount(S)), truthFloor = (x: number, z: number) => env.floorAt(x, z) + skinFn(x, -z), solids = map.solids as Solid[], wo: V3 = [0, 0, 0], dir: V3 = [0, 0, 0];
    const near: Solid[] = [];
    let frame = 0;
    for (let t = 0; t < secs; t += dt, frame++) {
      sim.step(dt);
      if (frame % every || t < 2) continue; // the first two seconds are the scene placement settling
      for (const f of fish) {
        const P = sim.pose(f.id)!, spec = specs.find(s => s.id === f.id)!, len = spec.len, parts = shapeOf(f.species), R = boundOf(parts, len);
        const xf = makeXf(P.x, P.y, P.z, P.yaw, P.pitch, P.roll, P.bend ?? 0, len);
        let finPen = 0; const ax: Record<string, number> = {}; const pen: Record<string, number> = { rock: 0, wood: 0, cave: 0, ornament: 0, glassL: 0, glassR: 0, glassB: 0, glassF: 0, sand: 0, water: 0 };
        near.length = 0;
        for (const s of solids) { const b = s.bound; if (Math.hypot(P.x - b[0], P.y - b[1], P.z - b[2]) - b[3] < R && !(f.species === "kuhli" && map.rootItems.has(s.item))) near.push(s); } // a kuhli threads root masses on purpose
        const pts = volumePoints(f.species, len, step);
        const lying = (P.contact ?? 0) > 0.5, yMin = lying ? -(parts[0].cy + parts[0].b) * len - 0.5 : -1e9; // lying on what it rests on: the fins below its belly line are folded against it (collide.ts probe)
        for (const bp of pts) {
          if (bp.l[1] < yMin) continue;
          toWorldXf(xf, bp.l[0], bp.l[1], bp.l[2], wo);
          const x = wo[0], y = wo[1], z = wo[2];
          // glass, sand, water line
          { if (-x > pen.glassL) pen.glassL = -x; if (x - env.max[0] > pen.glassR) pen.glassR = x - env.max[0]; if (env.min[2] - z > pen.glassB) pen.glassB = env.min[2] - z; if (z > pen.glassF) pen.glassF = z;
            const fl = truthFloor(x, z) - y; if (fl > pen.sand && (P.dig ?? 0) < 1) pen.sand = fl; // (a buried kuhli is on purpose)
            const w = y - env.waterTop; if (w > pen.water) pen.water = w; }
          for (const s of near) {
            const b = s.bound; if (Math.hypot(x - b[0], y - b[1], z - b[2]) - b[3] > 0) continue;
            const d = sdSolid(s, x, y, z); if (d >= 0) continue;
            const v = Math.max(-d, bp.skin); if (bp.fin) { if (v > finPen) finPen = v; } else if (v > pen[s.kind]) { pen[s.kind] = v; ax[s.kind] = bp.l[0] / len; }
          }
        }
        for (const s of near) if (s.t === 'cap') { const d = capVsBody(parts.slice(0, 1), xf, s.a, s.b, s.r0, s.r1, dir); if (d < 0 && -d > pen[s.kind]) pen[s.kind] = -d; }
        const st = (stats[f.species] ??= { all: newStat(), by: {}, ids: new Set() });
        if ((lying || (spec.zone === 'bottom' && !sim.behavior(f.id).endsWith('>'))) && (P.dig ?? 0) < 1) { let sk = -99; for (const bp of pts) { if (bp.fin) continue; toWorldXf(xf, bp.l[0], bp.l[1], bp.l[2], wo); const v = truthFloor(wo[0], wo[2]) - wo[1]; if (v > sk) sk = v; } if (sk > -6) ((st as any).sink ??= []).push(sk); if (sk > 3) (o as any).onSink?.({ kind: f.species, id: f.id, t, sk, beh: sim.behavior(f.id), P }); } // (not a fish resting on a rock or leaf, far above the sand)
        st.ids.add(f.id); { const fa = ((st as any).fin ??= { over: 0, max: 0, n: 0 }); fa.n++; if (finPen > 10) fa.over++; if (finPen > fa.max) fa.max = finPen; }
        let worst = 0;
        for (const k of SURF) { const v = pen[k], b = (st.by[k] ??= newStat()); b.frames++; if (v > th) b.over3++; if (v > 10) b.over10++; if (v > b.max) b.max = v; if (v > worst) worst = v }
        if (worst > 10 && o.onHit) { let sk = "", sv = 0; for (const k of SURF) if (pen[k] > sv) { sv = pen[k]; sk = k; } o.onHit({ kind: f.species, id: f.id, t, worst, surf: sk, axial: ax[sk], pose: P, beh: sim.behavior(f.id) }); }
        const a = st.all; a.frames++; if (worst > th) a.over3++; if (worst > 10) a.over10++; if (worst > a.max) a.max = worst; a.hist[Math.min(60, Math.floor(worst))]++;
      }
    }
  }
  return Object.entries(stats).map(([kind, st]) => {
    const a = st.all; let c = 0, p99 = 60; for (let i = 0; i <= 60; i++) { c += a.hist[i]; if (c >= 0.99 * a.frames) { p99 = i; break; } }
    const fa = (st as any).fin ?? { over: 0, max: 0, n: 1 };
    const sk: number[] = ((st as any).sink ?? []).slice().sort((a: number, b: number) => a - b);
    return { kind, sinkP95: sk.length ? +sk[Math.floor(0.95 * (sk.length - 1))].toFixed(2) : 0, sinkMax: sk.length ? +sk[sk.length - 1].toFixed(1) : 0, sinkN: sk.length, finOver10: fa.over / fa.n, finMax: +fa.max.toFixed(1), fish: st.ids.size, frames: a.frames, any3: a.over3 / a.frames, any10: a.over10 / a.frames, max: +a.max.toFixed(1), p99,
      byKind: Object.fromEntries(Object.entries(st.by).map(([k, b]) => [k, { share3: +(b.over3 / b.frames).toFixed(4), share10: +(b.over10 / b.frames).toFixed(4), max: +b.max.toFixed(1) }])) };
  });
}
