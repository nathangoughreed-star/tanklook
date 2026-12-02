// R255: swim speed as a function of what the fish is doing. One peak per species (speedBL) made every activity swim at the same speed; now each burst draws a
// peak from a long-tailed distribution around a level that depends on the activity and on how far the goal is, scaled by personality and body size, and the
// presented speed is eased (no pop between values). The species MAX is reached only by a startle dart (and bounded display chases stay under it).
// Numbers are BL/s at a 60 mm body; see research/behavior/speed.md. Plain numbers, no three.js.
import type { MoveClock } from './clock';

/** BL/s at 60 mm: hover = barely detectable drift, cruise = slow cruise, travel = purposeful move to a far goal / following; max = the dart (derived from speedBL x escape.speed unless written). */
export interface SpeedSpec { hover: number; cruise: number; travel: number; max: number; /** the pre-R255 model unchanged (cory: "pretty good", Nathan) */ legacy?: boolean }
export const REF_LEN = 60;
const FLOOR = 10; // mm/s
/** sustained speed in BL/s falls with body length (rule of thumb, roughly L^-0.3 .. -0.5 across species: Bainbridge 1958, Videler 1993; recalled, not re-read) */
export const sizeK = (lenMm: number) => Math.max(0.6, Math.min(1.5, (lenMm / REF_LEN) ** -0.3));

interface Who {
  sp: { speed: SpeedSpec; speedBL: number; mind: { escape: { speed: number } } };
  spec: { len: number };
  clock: MoveClock; dart: number; rnd: () => number; speed: number;
  mind: { p: { activity: number } };
  push?: number; boost?: number;
}
const N = new WeakMap<MoveClock, { n: number; m: number }>();
/** per-burst multiplier: lognormal (median 0.8, sigma 0.55: mostly low, rarely high), a quarter of the bursts a creep; capped so it cannot reach the max */
function burstMul(a: Who): number {
  const c = a.clock, s = N.get(c) ?? { n: -1, m: 0.8 };
  if (s.n !== c.bursts) {
    const z = Math.sqrt(-2 * Math.log(1 - a.rnd())) * Math.cos(6.2832 * a.rnd());
    s.n = c.bursts; s.m = Math.max(0.2, Math.min(1.8, 0.8 * Math.exp(0.55 * z))) * (a.rnd() < 0.25 ? 0.3 : 1); N.set(c, s);
  }
  return s.m;
}
const mix = (S: SpeedSpec, w: number) => w <= 1 ? S.hover + (S.cruise - S.hover) * Math.max(0, w) : S.cruise + (S.travel - S.cruise) * Math.min(1, w - 1);
/** where on hover(0) .. cruise(1) .. travel(2) an activity sits */
const WEIGHT: Record<string, number> = { rest: 0.7, forage: 1, explore: 1, home: 1.1, follow: 2, hide: 1.8, air: 1.7, display: 1 };

/** Peak speed (mm/s) of the current burst, with the dart / display-push multiples included; a dart or push runs at this constantly (no clock). */
export function speedPeak(a: Who, act: string, dist: number, air = false): number {
  const S = a.sp.speed, len = a.spec.len;
  if (S.legacy) return a.sp.speedBL * len * a.clock.peak * (a.dart > 0 ? (air ? 0.8 : a.sp.mind.escape.speed) : (a.push ?? 0) > 0 ? (a.boost ?? 1) : 1);
  if (a.dart > 0) return (air ? a.sp.speedBL * 0.8 : S.max) * len * a.clock.peak;
  const k = sizeK(len), far = Math.max(0, Math.min(1, (dist / len - 4) / 12)), pers = 0.75 + 0.5 * a.mind.p.activity;
  const w = (WEIGHT[act] ?? 1) + (act === 'explore' ? 0.7 * far : act === 'forage' ? 0.4 * far : act === 'home' ? 0.9 * far : 0);
  if ((a.push ?? 0) > 0) return Math.min(0.85 * S.max, S.travel * k * pers * (a.boost ?? 1)) * len * a.clock.peak;
  // never below ~0.4 in/s: slower than that and the "no progress" give-up (tailSim: 10 mm in 5 s) drops the goal of a creeping fish
  return Math.max(FLOOR, mix(S, w) * k * pers * burstMul(a) * len);
}
const CUR = new WeakMap<MoveClock, number>();
/** Ease the wanted clock / peak speed (mm/s, before the safety factors: facing, closing, arrival brake, which stay instant) toward its target: a larger fish takes longer to get going and to slow down; a dart gets going at once. */
export function easeSpeed(a: Who, want: number, dt: number): number {
  if (a.sp.speed.legacy) return want;
  const cur = CUR.get(a.clock) ?? 0, len = a.spec.len, up = want > cur, tau = a.dart > 0 && up ? 0.08 : up ? 0.12 + len / 500 : 0.2 + len / 400;
  const n = cur + (want - cur) * Math.min(1, dt / tau); CUR.set(a.clock, n); return n;
}
