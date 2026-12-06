// R208 BH-S3: the surface crawler (bristlenose pleco) on the affordance map. The body is glued belly-first to whatever surface it is on, at any angle:
// the floor, glass, the top or side of a rock or wood, the ceiling and walls inside a cave. It moves in steps (release, slide 0.1-0.2 body lengths,
// reattach, pause), turns by swinging round on the spot, no tail wag while attached, mouth working while it grazes. A longer trip, or a surface it
// cannot walk to, lets go: it swims a few strokes in a straight line (kept clear of things) and reattaches on the target surface.
// Output is a ClingPose (position + quaternion), as scene/clingSim.ts, so render/cling.ts drives it unchanged; extra fields carry the mouth.
// S4: what it does next comes from the mind (mind.ts): graze, rest on the glass or a cave ceiling, explore, go home (an owned cave), clamp down when startled.
// Plain numbers, no three.js, runs in node.
import type { ClingSpec } from '../scene/clingSim';
import { MoveClock } from './clock';
import type { AffordanceMap, Place } from './affordance';
import type { V3 } from './shapes';
import { BH_SPECIES, type BhSpecies } from './species';
import { Colony, Mind, pickIndex, type Behavior, type ColonyEntry } from './mind';
import { leafOn } from './params';
import type { Directive } from './displays';
import { clipFor, newPlayer, stepDisplay, type DispPlayer } from './displayClips';
import { playClip, type Clip, type ClipBody } from './clip';
import { CRAWL_CLIPS } from './crawlClips';

export interface CrawlPose { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number; /** mouth working 0..1 (shader uBreath) */ breath: number; /** S5: dorsal fin flare 0..1 (shader uFlare), played by the display clip */ flare: number; /** S5 display flag (SwimPose.disp): 3 = fins spread, cheek spines out */ disp: number /** S2 clips: nerite retraction / Amano abdomen curl 0..1, and the lift off the surface already in the position */; retract: number; curl: number; /** R254: crawlers never swim hard: 0; dorsalFold stays absent (no override) */ thrust?: number; dorsalFold?: number; /** R262: 1 = on its surface (resting or grazing, belly down, no encounter script), 0 = walking or swimming */ rest?: number }
export interface CrawlSim { /** LO1 (?bhleaf): the leaf patch (place id) whose disc is the surface the fish's contact point is on now and the distance (mm) of that point to the leaf plane, else null. */ leafOf?(id: number): { id: number; gap: number } | null; step(dt: number): void; pose(id: number): CrawlPose | null; reset(ids?: number[]): void; act(id: number): string; /** R240: mm between the snout and the surface it grazes (~0 = touching) */ mouthGap?(id: number): number; mouthPitch?(id: number): number; mouthShift?(id: number): number; /** dev: switch the R240 mouth pitch off to compare */ setMouthFix?(on: boolean): void; startle(x: number, y: number, z: number, r?: number): void; mind(id: number): Mind | null }

function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
/** The unit vector p rotated to q by k (0..1), roughly (normalised lerp). */
const nlerp = (p: V3, q: V3, k: number): V3 => norm([lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)]);
function quat(o: CrawlPose, a: V3, b: V3, c: V3) {
  const m00 = a[0], m10 = a[1], m20 = a[2], m01 = b[0], m11 = b[1], m21 = b[2], m02 = c[0], m12 = c[1], m22 = c[2], tr = m00 + m11 + m22;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); o.qw = 0.25 / s; o.qx = (m21 - m12) * s; o.qy = (m02 - m20) * s; o.qz = (m10 - m01) * s; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); o.qw = (m21 - m12) / s; o.qx = 0.25 * s; o.qy = (m01 + m10) / s; o.qz = (m02 + m20) / s; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); o.qw = (m02 - m20) / s; o.qx = (m01 + m10) / s; o.qy = 0.25 * s; o.qz = (m12 + m21) / s; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); o.qw = (m10 - m01) / s; o.qx = (m02 + m20) / s; o.qy = (m12 + m21) / s; o.qz = 0.25 * s; }
}

type Mode = 'crawl' | 'graze' | 'rest' | 'swim';
interface Goal { p: V3; n: V3; kind: 'graze' | 'ceil' | 'glass'; place: Place | null; food: number; act: Behavior; rest: [number, number] | null }
interface Agent {
  spec: ClingSpec & { kind?: string }; sp: BhSpecies; rnd: () => number; clock: MoveClock; mind: Mind; ce: ColonyEntry; home: Place | null; mt: number; fast: number; trip: number; fails: number;
  p: V3; n: V3; f: V3; off: number; len: number;
  mode: Mode; goal: Goal; t: number; stuck: number; best: number; mouth: number; swimT: number;
  /** S5: the encounter script's directive this frame */
  dir: Directive | null; dirOn: boolean; dp: DispPlayer; flareOut: number;
  /** S2: the startle clip being played (Amano tail-flip, nerite shell-pull): proxy body for the shared player, time u, the last lift applied (mm), retraction 0..1, tilt (deg) */
  cl: { C: Clip; u: number; b: ClipBody; lift: number } | null; ret: number; tilt: number; /** R240: the pitch (deg, nose toward the surface) that puts the mouth ON the surface, and the mouth's gap (mm, + = off it) after it */ mp: number; mgap: number; mv: V3; /** R240: seconds its belly has stood more than 5 mm off every surface (the hover watchdog) */ hov: number; /** R251: seconds a swim leg has been pushed off an obstacle */ sf: number; /** R245: seconds a snail stays pulled in after a real startle */ fr: number;
}

export function makeCrawlerSim(specs: (ClingSpec & { kind?: string })[], map: AffordanceMap, seed: number, colony: Colony = new Colony()): CrawlSim {
  const env = map.env, poses: CrawlPose[] = [], agents: Agent[] = [], byId = new Map<number, number>(), g: V3 = [0, 0, 0], waterTop = env.waterTop;
/** LO1 for BV1 (?bhleaf): the flat leaf patches (perch places, normal up-ish) a small crawler may stand on; empty with the flag off. A patch's disc radius is about 15 mm (BV1 min 700 mm2) unless the place carries `r`. */
  const LEAF_R = 15, leaves = leafOn() ? map.places.filter(q => q.tag === 'perch' && q.n[1] >= 0.7) : [];
  const rel = (p: Place, fish: number) => { if (p.owner !== fish) map.release(p, fish); }, clm = (p: Place, fish: number) => { if (p.owner !== fish) map.claim(p, fish); }; // an owned home is never released (held for good) nor counted as a user
  /** Distance to the nearest surface it can stand on (glass, floor, rock, wood, cave shell), its normal into the water, and whether that is the water line. */
  let leafWin = -1;
  const sd = (p: V3, out: V3): number => {
    leafWin = -1;
    // R240: exact planes for the glass (the swim field's clearance never reads below ~6 mm at a pane, so a snout touching glass read 6 mm off); floor and water line from the field, rock / wood / cave from the hit shapes
    const c = env.clearance(p[0], p[1], p[2], g, 80), h = map.hardDist(p[0], p[1], p[2]);
    const gl = Math.hypot(g[0], g[1], g[2]); let d = c, nx = g[0], ny = g[1], nz = g[2]; if (gl > 1e-6) { nx /= gl; ny /= gl; nz /= gl; } if (gl < 0.05) { d = 1e9; nx = 0; ny = 1; nz = 0; } // (the field's gradient is zero beyond its 80 mm reach and not a unit vector near edges: a zero surface normal sent a pleco to 'rest' on nothing, normal (0,0,0), pitched 75 degrees in open water) // (the field's gradient is not a unit vector near its edges and in corners: an unnormalised surface normal skewed the body axes and the drawn pose)
    if (Math.abs(ny) < 0.7 || (ny < -0.7 && p[1] > waterTop - 90 && h >= 47)) { d = 1e9; } // (the water's underside is not a surface a crawler lies on: it crept along the water line belly up, then hung above it; a cave roof there still counts through the hit shapes) // the field's own pane distance is not used
    // R253 (R259): the sand's DRAWN skin (lumps and ripples, up to ~12 mm off the smooth ground): when the field's nearest surface is the floor, the crawlers stand on the skin the swimmers stand on
    if (d < 1e8 && ny > 0.7 && env.floorSkin && c < 40 && Math.abs(c - (p[1] - env.floorAt(p[0], p[2])) * ny) < 3) {
      const fs = env.floorSkin(p[0], p[2]), e = 4, sx = (env.floorSkin(p[0] + e, p[2]) - env.floorSkin(p[0] - e, p[2])) / (2 * e), sz = (env.floorSkin(p[0], p[2] + e) - env.floorSkin(p[0], p[2] - e)) / (2 * e), sl = Math.hypot(sx, 1, sz);
      d = (p[1] - fs) / sl; nx = -sx / sl; ny = 1 / sl; nz = -sz / sl;
    }
    const dl = p[0], dr = env.max[0] - p[0], df = -p[2], db = p[2] - env.min[2];
    if (dl < d) { d = dl; nx = 1; ny = 0; nz = 0; } if (dr < d) { d = dr; nx = -1; ny = 0; nz = 0; } if (df < d) { d = df; nx = 0; ny = 0; nz = -1; } if (db < d) { d = db; nx = 0; ny = 0; nz = 1; }
    if (leaves.length) { // LO1 for BV1 (?bhleaf): a leaf is not a hard piece, so each flat leaf patch (an affordance 'perch' place) is a finite disc of surface: the plane distance when the foot point lies over the disc (+8 mm), its own normal. Only discs within 80 mm are tested.
      for (const lf of leaves) {
        const rx = p[0] - lf.p[0], ry = p[1] - lf.p[1], rz = p[2] - lf.p[2];
        if (rx * rx + ry * ry + rz * rz > (LEAF_R + 80) * (LEAF_R + 80)) continue;
        const pd = rx * lf.n[0] + ry * lf.n[1] + rz * lf.n[2], fx = rx - lf.n[0] * pd, fy = ry - lf.n[1] * pd, fz = rz - lf.n[2] * pd;
        if (pd > -3 && fx * fx + fy * fy + fz * fz < (LEAF_R + 8) * (LEAF_R + 8) && pd < d) { d = pd; nx = lf.n[0]; ny = lf.n[1]; nz = lf.n[2]; leafWin = lf.id; }
      }
    }
    if (h < d) {
      const n = map.hardNormal(p[0], p[1], p[2]), nl = Math.hypot(n[0], n[1], n[2]); // (zero beyond its reach: a piece that far has no normal to lie on, so it is not a surface here)
      if (nl > 0.3) { out[0] = n[0] / nl; out[1] = n[1] / nl; out[2] = n[2] / nl; leafWin = -1; return h; }
    }
    out[0] = nx; out[1] = ny; out[2] = nz; return d;
  };
  const tmp: V3 = [0, 1, 0]; let clockT = 0, fixOn = true;
  const snail = (a: Agent) => a.sp.clip === 'pull';
  /** R258: a species with a real walking speed in inches per minute (snails, Amano): slow steps, long pauses; a startle bolt (a.fast) still runs at body-length speed */
  const slow = (a: Agent) => !!(a.sp as BhSpecies & { inPerMin?: number }).inPerMin;
  /** R245: crawl speed in mm/s. Snails use real speeds stored in inches per minute (species.json inPerMin, research/behavior/nerite.md); the rest scale with body length. */
  const crawlV = (a: Agent) => { const ipm = (a.sp as BhSpecies & { inPerMin?: number }).inPerMin; return ipm ? ipm * 25.4 / 60 : a.sp.speedBL * a.len; };

  /** The nearest grazing patch with a clear straight line to it: where a fish that has been swimming too long settles. */
  function nearestClear(a: Agent): Goal | null {
    let best: Goal | null = null, bd = 1e9;
    for (const f of map.food) {
      if (f.kind !== 'graze' || f.amount < 0.2) continue;
      const d = Math.hypot(f.p[0] - a.p[0], f.p[1] - a.p[1], f.p[2] - a.p[2]);
      if (d >= bd || d < a.len * 0.5) continue;
      let ok = true;
      for (let u = 0.1; u < 0.95 && ok; u += 0.1) if (map.hardDist(a.p[0] + (f.p[0] - a.p[0]) * u, a.p[1] + (f.p[1] - a.p[1]) * u, a.p[2] + (f.p[2] - a.p[2]) * u) < a.off) ok = false;
      if (ok) { bd = d; best = { p: f.p, n: f.n, kind: 'graze', place: null, food: f.id, act: 'forage', rest: null }; }
    }
    return best;
  }
  const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const inRange = (a: Agent, p: V3) => !a.home || dist3(p, a.home.p) <= (a.sp.mind.home.range ?? 99) * a.len;
  /** The ceiling of a cave: from the place point up to the first hard surface. */
  function ceilingOf(q: Place, act: Behavior, rest: [number, number] | null): Goal {
    for (let y = q.p[1]; y < q.p[1] + 140; y += 2) if (map.hardDist(q.p[0], y, q.p[2]) <= 0.5) return { p: [q.p[0], y, q.p[2]], n: [0, -1, 0], kind: 'ceil', place: q, food: -1, act, rest };
    return { p: q.p, n: [0, 1, 0], kind: 'ceil', place: q, food: -1, act, rest };
  }
  /** The mind picks WHAT; this turns it into a surface to go to. */
  function pickGoal(a: Agent): Goal {
    const mm = a.sp.mind, here = (q: { p: V3 }) => dist3(q.p, a.p);
    const grazes = map.food.filter(f => f.kind === 'graze' && f.amount > 0.25 && Math.hypot(f.p[0] - a.p[0], f.p[1] - a.p[1], f.p[2] - a.p[2]) > a.len * 0.6 && inRange(a, f.p));
    const caves = map.places.filter(q => q.tag === 'cave-in' && q.users < q.capacity && (q.owner == null || q.owner === a.spec.id)), glass = map.places.filter(q => q.tag === 'glass' && q.p[1] < 0.7 * waterTop && q.users < q.capacity && inRange(a, q.p));
    const b = a.mind.choose({ rest: caves.length || glass.length ? 1 : 0, forage: grazes.length ? 1 : 0, explore: grazes.length ? 1 : 0, hide: caves.length ? 1 : 0, home: a.home ? 1 : 0 });
    const near = <T extends { p: V3 }>(list: T[]): T => list[pickIndex(list.map(q => 1 / (1 + here(q) / 300)), a.rnd)];
    // what to graze: wood and rock a little more than glass, then the nearest patch of that kind (glass has far more patches, so a plain pick would live on the pane)
    const grazeGoal = (rest: [number, number] | null, act: Behavior): Goal => {
      const kinds: { k: string; list: { p: V3; n: V3; id?: number }[]; w: number }[] = (['wood', 'rock', 'glass'] as const).map(k => ({ k, list: grazes.filter(f => f.surf === k) as { p: V3; n: V3; id?: number }[], w: k === 'wood' ? 3 : k === 'rock' ? 2.5 : 1.5 })).filter(q => q.list.length);
      if (leaves.length && a.len <= 60) { const ll = leaves.filter(q => inRange(a, q.p) && dist3(q.p, a.p) > a.len * 0.6); if (ll.length) kinds.push({ k: 'leaf', list: ll, w: 8 }); } // LO1 for BV1 (?bhleaf): leaf patches as graze spots for the small grazers (no food patch: food -1)
      let x = a.rnd() * kinds.reduce((s2, q) => s2 + q.w, 0), pick = kinds[kinds.length - 1]; for (const q of kinds) { if ((x -= q.w) <= 0) { pick = q; break; } }
      const f = near(pick.list); return { p: f.p, n: f.n, kind: 'graze', place: null, food: pick.k === 'leaf' ? -1 : (f.id ?? -1), act, rest };
    };
    if ((b === 'forage' || b === 'explore') && grazes.length) return b === 'forage' ? grazeGoal(mm.forage.time, 'forage') : grazeGoal([3, 8], 'explore');
    if ((b === 'home' || b === 'hide') && (a.home || caves.length)) { const q = a.home && (b === 'home' || a.rnd() < 0.7) ? a.home : near(caves); clm(q, a.spec.id); return ceilingOf(q, b, b === 'hide' ? mm.escape.freeze : null); }
    if (b === 'rest' && (caves.length || glass.length)) {
      const wc = a.home ? 0 : caves.length ? 1.2 : 0, wg = glass.length ? 1.5 : 0;
      if (a.rnd() * (wc + wg) < wc) { const q = near(caves); clm(q, a.spec.id); return ceilingOf(q, 'rest', null); }
      const q = near(glass); clm(q, a.spec.id); return { p: q.p, n: q.n, kind: 'glass', place: q, food: -1, act: 'rest', rest: null };
    }
    if (grazes.length) return grazeGoal(mm.forage.time, 'forage');
    return { p: [a.p[0], a.p[1], a.p[2]], n: a.n, kind: 'graze', place: null, food: -1, act: 'rest', rest: [4, 8] };
  }

  for (const spec of specs) {
    const sp = BH_SPECIES[spec.kind ?? ''];
    if (!sp) continue;
    const rnd = mulberry(seed * 4099 + spec.id * 8191), h = spec.home, ce: ColonyEntry = { id: spec.id, kind: spec.kind ?? '', sex: spec.sex ?? 'm', x: h.x, y: h.y, z: h.z, yaw: 0, beh: 'rest', resting: false, len: spec.len };
    const a: Agent = { spec, sp, rnd, clock: new MoveClock(sp.clock, rnd), p: [h.x, h.y, h.z], n: norm(h.n), f: norm(h.h), off: spec.off, len: spec.len, mode: 'graze', goal: { p: [h.x, h.y, h.z], n: h.n, kind: 'graze', place: null, food: -1, act: 'rest', rest: null }, t: 2 + 4 * rnd(), stuck: 0, best: 1e9, mouth: 0, swimT: 0, mind: new Mind(sp.mind, rnd, 1), ce, home: null, mt: 0, fast: 0, trip: 0, fails: 0, dir: null, dirOn: false, dp: newPlayer(), flareOut: 0, cl: null, ret: 0, tilt: 0, fr: 0, mp: 0, mgap: 0, mv: [0, 0, 0], hov: 0, sf: 0 };
    if (sp.mind.home.kind === 'owned' && spec.sex !== 'f') {
      const c = map.places.filter(q => q.tag === 'cave-in' && (q.owner == null || q.owner === spec.id)).sort((p2, q2) => dist3(p2.p, [h.x, h.y, h.z]) - dist3(q2.p, [h.x, h.y, h.z]))[0];
      if (c && map.claim(c, spec.id, true)) a.home = c;
    }
    colony.set(ce);
    colony.enc.reg(spec.id, { kind: spec.kind ?? '', obeys: true, disp: sp.mind.display, court: sp.mind.court, aggr: a.mind.p.aggression, soc: a.mind.p.sociability,
      busy: () => a.mode === 'swim' || a.goal.act === 'hide' || a.mind.since < 8, home: () => (a.home ? { p: a.home.p, n: a.home.n } : null), social: () => a.mind.d.social,
      done: o => { a.mind.d.social = 0.05; if (o < 0) a.mind.frighten(0.2); } });
    colony.onStartle(spec.id, (x, y, z) => { if (!snail(a)) react(a, x, y, z); }); // R245: a snail is not spooked by a tank-mate bolting past, only by a direct tap / sudden approach (startle())
    a.goal = pickGoal(a); a.mode = 'crawl';
    byId.set(spec.id, agents.length); agents.push(a); poses.push({ x: h.x, y: h.y, z: h.z, qx: 0, qy: 0, qz: 0, qw: 1, breath: 0, flare: 0, disp: 0, retract: 0, curl: 0, thrust: 0 });
  }

  /** Never outside the glass: a swim leg could cross a wall (the new rock pile sits near the right glass) and the fish then grazed in mid-air outside the tank. */
  const keepInside = (a: Agent) => {
    const m = a.off * 0.8;
    a.p[0] = Math.min(env.max[0] - m, Math.max(m, a.p[0]));
    a.p[2] = Math.min(-m, Math.max(env.min[2] + m, a.p[2]));
    if (a.p[1] > waterTop - a.off) a.p[1] = waterTop - a.off;
  };
  /** Make the body lie in the tangent plane of the surface under it: project p onto the shell at `off`, keep the heading square to the normal. */
  function reattach(a: Agent, k = 1) {
    for (let it = 0; it < 3; it++) {
      const d = sd(a.p, tmp);
      if (d > 60) break;
      a.p = [a.p[0] + tmp[0] * (a.off - d) * 0.8 * k, a.p[1] + tmp[1] * (a.off - d) * 0.8 * k, a.p[2] + tmp[2] * (a.off - d) * 0.8 * k];
    }
    keepInside(a);
    const d = sd(a.p, tmp);
    if (d < 60) a.n = nlerp(a.n, [tmp[0], tmp[1], tmp[2]], 0.5 * k + 0.2);
    // heading square to the normal
    const hn = dot(a.f, a.n); a.f = norm([a.f[0] - a.n[0] * hn, a.f[1] - a.n[1] * hn, a.f[2] - a.n[2] * hn]);
  }
  /** Walk toward `to` along the surface at `speed` (mm/s): swing the heading round (on the spot when facing away), slide, reattach. Returns the distance left. */
  function walk(a: Agent, to: V3, speed: number, dt: number, turn: number): number {
    const d: V3 = [to[0] - a.p[0], to[1] - a.p[1], to[2] - a.p[2]], dn = dot(d, a.n), t: V3 = [d[0] - a.n[0] * dn, d[1] - a.n[1] * dn, d[2] - a.n[2] * dn], tl = Math.hypot(t[0], t[1], t[2]);
    if (tl < 1e-3) return 0;
    const want = norm(t), cosA = dot(want, a.f);
    a.f = nlerp(a.f, want, Math.min(1, turn * dt));
    const hn = dot(a.f, a.n); a.f = norm([a.f[0] - a.n[0] * hn, a.f[1] - a.n[1] * hn, a.f[2] - a.n[2] * hn]);
    const go = speed * Math.max(0, cosA) * dt;
    a.p = [a.p[0] + a.f[0] * Math.min(go, tl), a.p[1] + a.f[1] * Math.min(go, tl), a.p[2] + a.f[2] * Math.min(go, tl)];
    reattach(a);
    return tl;
  }

  /** Does the surface at `p` (just read into tmp, at distance `gap`) belong to what the fish is on? At rest and on the move the normal must face the same way (a limb beside the nose is not what it lies on);
   *  while it sucks, a rock / wood / cave surface is always reached (a head leans over an edge onto the patch) but a pane or the water line only when its normal agrees; a snout INSIDE anything is always backed out (an oto in the top corner pitched 75 degrees at the glass
   *  it was not on and slid along the water line, 20-40 mm off everything). */
  const agrees = (a: Agent, p: V3, gap: number): boolean => { const d = dot(tmp as V3, a.n); return ((a.mode === 'graze' || a.mode === 'rest') && gap < -0.3) || d > (a.mode === 'graze' ? 0.1 : 0.0) || (a.mode === 'graze' && map.hardDist(p[0], p[1], p[2]) <= gap + 0.05); };
  /** R240 mouth contact (Nathan 2026-12-01: the pleco's mouth did not reach the cave wall it rasps): the body lies flat on the surface under its CENTRE, so on a curved
   *  wall, a ceiling, a dome or a corner the snout ends up off it or in it. The mouth point (snout tip, belly plane) is measured against the real surface (hit shapes, glass
   *  planes, via sd) and the body pitched about its side axis, nose toward -normal, until the gap is zero; no penetration (a negative gap pitches the nose back out). */
  function mouthPitch(a: Agent, dt: number) {
    const L = 0.46 * a.len, want = !fixOn || a.mode === 'swim' || a.cl || a.tilt || a.sp.clip ? 0 : 1; let th = a.mp;
    if (want) {
      let reached = false; // (nothing the fish lies on near the snout: the pitch goes back to flat; it stayed at 75 degrees, with a 56 mm shift, with no surface within 48 mm)
      for (let it = 0; it < 3; it++) {
        const t = th * Math.PI / 180, c = Math.cos(t), s2 = Math.sin(t), x: V3 = [a.f[0] * c - a.n[0] * s2, a.f[1] * c - a.n[1] * s2, a.f[2] * c - a.n[2] * s2], y: V3 = [a.n[0] * c + a.f[0] * s2, a.n[1] * c + a.f[1] * s2, a.n[2] * c + a.f[2] * s2];
        const m: V3 = [a.p[0] + a.mv[0] + x[0] * L - y[0] * a.off, a.p[1] + a.mv[1] + x[1] * L - y[1] * a.off, a.p[2] + a.mv[2] + x[2] * L - y[2] * a.off]; // (the snout as drawn, shift included, so the pitch and the shift pull the same way)
        const gap = sd(m, tmp); if (gap > a.len || !agrees(a, m, gap)) break; reached = true; // nothing near the snout, or the nearest thing is ANOTHER surface than the one it lies on (a limb beside the nose): not the surface it is sucking, never reach for it
        th = Math.max(-35, Math.min(a.mode === 'graze' ? 75 : 35, th + Math.max(-12, Math.min(12, (gap / (L * Math.max(0.5, c))) * 57.3 * 0.7)))); // R251: damped and capped (full Newton steps overshot on a curved wall and the pitch rang frame to frame)
      }
      if (!reached) th = a.mp * (1 - Math.min(1, dt * 1.5)); // (relaxed, not snapped: a surface that flickers in and out of reach must not buzz the pitch)
    } else th = 0;
    a.mp += (th - a.mp) * Math.min(1, dt * 8);
    const t = a.mp * Math.PI / 180, c = Math.cos(t), s2 = Math.sin(t), m: V3 = [a.p[0] + (a.f[0] * c - a.n[0] * s2) * L - (a.n[0] * c + a.f[0] * s2) * a.off, a.p[1] + (a.f[1] * c - a.n[1] * s2) * L - (a.n[1] * c + a.f[1] * s2) * a.off, a.p[2] + (a.f[2] * c - a.n[2] * s2) * L - (a.n[2] * c + a.f[2] * s2) * a.off];
    // what the pitch cannot close (a snout over a drop, in a concave corner) is closed by moving the whole body along the surface normal AT THE MOUTH: onto it (up to a third of the body length: braced on its belly / side, the body arches) or off it (no penetration)
    // closed loop on the snout as DRAWN (centre + shift): the gap there is read each frame and the shift walked along the surface normal until it is zero (a one-shot shift measured at the unshifted snout fell short on curved rock and wood)
    const ms: V3 = [m[0] + a.mv[0], m[1] + a.mv[1], m[2] + a.mv[2]], g0 = sd(ms, tmp), kk = Math.min(1, dt * 12);
    if (want && Math.abs(g0) > 0.3 && agrees(a, ms, g0)) { a.mv[0] -= tmp[0] * g0 * kk; a.mv[1] -= tmp[1] * g0 * kk; a.mv[2] -= tmp[2] * g0 * kk; } else if (!want) { a.mv[0] *= 1 - kk; a.mv[1] *= 1 - kk; a.mv[2] *= 1 - kk; } else if (g0 > a.len || !agrees(a, ms, g0)) { const k3 = Math.min(1, dt * 2); a.mv[0] *= 1 - k3; a.mv[1] *= 1 - k3; a.mv[2] *= 1 - k3; }
    const lk = want ? 1 - Math.min(1, dt * 0.3) : 1; a.mv[0] *= lk; a.mv[1] *= lk; a.mv[2] *= lk; // a slow leak: the pitch, not the shift, carries a steady gap
    const ml = Math.hypot(a.mv[0], a.mv[1], a.mv[2]), lim = a.mode === 'graze' ? 0.45 * a.len : 0.2 * a.len; if (ml > lim) { a.mv[0] *= lim / ml; a.mv[1] *= lim / ml; a.mv[2] *= lim / ml; }
    // never through the glass: the snout and the body centre stay inside the panes whatever the shift (a rock that overlaps a pane pushed the mouth out through it)
    { const lo = [0, -1e9, env.min[2]], hi = [env.max[0], 1e9, 0]; for (let ax = 0; ax < 3; ax += 2) { const sx = m[ax] + a.mv[ax], cx = a.p[ax] + a.mv[ax]; if (sx < lo[ax]) a.mv[ax] += lo[ax] - sx; else if (sx > hi[ax]) a.mv[ax] += hi[ax] - sx; const c2 = a.p[ax] + a.mv[ax]; if (c2 < lo[ax] + a.off * 0.5) a.mv[ax] += lo[ax] + a.off * 0.5 - c2; else if (c2 > hi[ax] - a.off * 0.5) a.mv[ax] += hi[ax] - a.off * 0.5 - c2; void cx; } }
    // the BELLY comes first (Nathan 2026-12-01: a pleco never hovers): whatever the mouth loop did, the underside under the centre must stay on the surface it lies on, so the arch is
    // given back as soon as the belly is more than ~2 mm off it, and the pitch with it
    // (while it is actually SUCKING (graze) the mouth on the patch comes first: it leans its head down onto the surface, the belly may stand off; at rest and on the move the belly rule holds)
    if (want && a.mode !== 'graze') { const bg = sd([a.p[0] + a.mv[0] - a.n[0] * a.off, a.p[1] + a.mv[1] - a.n[1] * a.off, a.p[2] + a.mv[2] - a.n[2] * a.off], tmp); if (bg > 2) { const k2 = Math.min(1, dt * 14); a.mv[0] *= 1 - k2; a.mv[1] *= 1 - k2; a.mv[2] *= 1 - k2; a.mp *= 1 - 0.5 * k2; } }
    a.mgap = sd([m[0] + a.mv[0], m[1] + a.mv[1], m[2] + a.mv[2]], tmp);
  }
  const shown = new WeakMap<Agent, V3>();
  function write(a: Agent, i: number, dt = 0.03) {
    // the heading must lie IN the surface (f . n = 0): a re-attach onto a curved piece rotated n under f, and the skewed axes made the drawn quaternion (and the mouth model) disagree with each other by up to 40 mm at the snout
    { const nl = Math.hypot(a.n[0], a.n[1], a.n[2]); if (Math.abs(nl - 1) > 1e-4 && nl > 1e-6) a.n = [a.n[0] / nl, a.n[1] / nl, a.n[2] / nl]; }
    { const d = dot(a.f, a.n), f2: V3 = [a.f[0] - a.n[0] * d, a.f[1] - a.n[1] * d, a.f[2] - a.n[2] * d], fl = Math.hypot(f2[0], f2[1], f2[2]); if (fl > 1e-3) { if (Math.abs(d) > 1e-4 || Math.abs(fl - 1) > 1e-4) a.f = [f2[0] / fl, f2[1] / fl, f2[2] / fl]; } else { const ax: V3 = Math.abs(a.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; a.f = norm(cross(a.n, ax)); } }
    mouthPitch(a, dt);
    const P = poses[i], z = cross(a.f, a.n), th = (a.tilt - a.mp) * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th); // S2: nose-up tilt of a flipping shrimp, about the body's side axis
    const x: V3 = a.tilt || a.mp ? [a.f[0] * ct + a.n[0] * st, a.f[1] * ct + a.n[1] * st, a.f[2] * ct + a.n[2] * st] : a.f, y: V3 = a.tilt || a.mp ? [a.n[0] * ct - a.f[0] * st, a.n[1] * ct - a.f[1] * st, a.n[2] * ct - a.f[2] * st] : a.n;
    // the shown position is low-passed (about 50 ms, a 2 mm lag at a crawl): the mouth closed loop, the glass clamp and the surface re-attach otherwise trade millimetre steps
    // frame to frame on a curved surface (a 1-8 mm 30 Hz buzz; R251 zigzag test with R240 together)
    let tx = a.p[0] + a.mv[0], ty = a.p[1] + a.mv[1], tz = a.p[2] + a.mv[2];
    // the hover watchdog: a crawler is ON a surface (belly, or the mouth while it sucks) or in a swim leg, never holding station in open water; if it has stood off every surface for
    // 1.5 s it goes back to the nearest one (reattach when one is near, else a swim leg to the nearest clear patch)
    if (a.mode !== 'swim' && !a.dir && !a.cl && !a.tilt && !a.sp.clip && fixOn) {
      const bg = sd([tx - a.n[0] * a.off, ty - a.n[1] * a.off, tz - a.n[2] * a.off], tmp), onMouth = a.mode === 'graze' && Math.abs(a.mgap) < 3;
      a.hov = bg > 5 && !onMouth ? a.hov + dt : Math.max(0, a.hov - 2 * dt);
      if (a.hov > 0.6) { a.hov = 0; if (bg < 70) giveUp(a); else { a.goal = nearestClear(a) ?? pickGoal(a); a.mode = 'swim'; a.swimT = 0; a.trip = 0; a.best = 1e9; a.stuck = 0; } }
    }
    // R240 belly contact, last word (Nathan 2026-12-01: a pleco never hovers): the underside under the drawn centre is put ON the surface it lies on (down to it when more than 1.5 mm off,
    // out of it when inside), whatever the mouth loop, the clamps or the low-pass did; a flipping / swimming body is left alone
    if (a.mode !== 'swim' && !(a.mode === 'graze' && (Math.abs(a.mgap) < 3 || Math.abs(a.mp) > 20)) && !a.cl && !a.tilt && !a.sp.clip) { // (a sucking head leaned onto its patch may stand off: its mouth is the contact; a grazer whose mouth is NOT on anything lies on its belly like the rest)
      const lim = Math.max(6, 0.75 * a.off);
      for (let it = 0; it < 2; it++) {
        const bg = sd([tx - y[0] * a.off, ty - y[1] * a.off, tz - y[2] * a.off], tmp); // (the belly as DRAWN: under the pitched body, not under the surface normal)
        if (bg > 2.5 * a.off + 10 || (bg > -1.5 && bg < 1.5)) break; // (a grazing fish may arch up to 6 mm to put its mouth on the patch)
        const cb = Math.max(-lim, Math.min(lim, bg)) * Math.min(1, dt * 20 + 0.3); tx -= tmp[0] * cb; ty -= tmp[1] * cb; tz -= tmp[2] * cb; a.mv[0] -= tmp[0] * cb; a.mv[1] -= tmp[1] * cb; a.mv[2] -= tmp[2] * cb; // (a bounded step, kept in the shift so the mouth loop sees the body where it really is: applied on the drawn position only, the two loops undid each other frame to frame, a 5-10 mm two-position buzz with the snout in a limb)
      }
    }
    const sh = shown.get(a) ?? (shown.set(a, [tx, ty, tz]), shown.get(a)!), ks = Math.min(1, dt * 20);
    if (Math.hypot(tx - sh[0], ty - sh[1], tz - sh[2]) > 0.3 * a.len) { sh[0] = tx; sh[1] = ty; sh[2] = tz; } else { sh[0] += (tx - sh[0]) * ks; sh[1] += (ty - sh[1]) * ks; sh[2] += (tz - sh[2]) * ks; }
    P.x = sh[0]; P.y = sh[1]; P.z = sh[2]; quat(P, x, y, norm(z)); P.retract = a.ret; P.curl = a.cl ? (a.cl.b.curl ?? 0) : 0; P.rest = (a.mode === 'rest' || a.mode === 'graze') && !a.dir ? 1 : 0; P.breath = a.mouth; P.disp = a.dir ? a.dir.disp : 0; P.flare = a.flareOut;
  }
  agents.forEach((a, i) => write(a, i));

  /** A fright: it clamps down where it is (stops, flat to the surface, mouth still); a pleco near its cave may bolt home in quick steps instead. */
  function react(a: Agent, sx: number, sy: number, sz: number) {
    const esc = a.sp.mind.escape, m = a.mind;
    if (m.since < 1.5) return;
    m.frighten(0.7); m.cur = 'hide'; m.count.hide++; m.age = 0;
    const fr: [number, number] = [esc.freeze[0] * (1.3 - 0.6 * m.p.boldness), esc.freeze[1] * (1.3 - 0.6 * m.p.boldness)];
    if (a.goal.place) rel(a.goal.place, a.spec.id);
    const home = a.home && dist3(a.home.p, a.p) < 9 * a.len && m.p.boldness < 0.7 && a.rnd() < 0.6 ? a.home : null;
    if (home) { clm(home, a.spec.id); a.goal = ceilingOf(home, 'hide', fr); a.mode = 'crawl'; a.fast = 6; a.best = 1e9; a.stuck = 0; }
    else { a.goal = { p: [a.p[0], a.p[1], a.p[2]], n: a.n, kind: 'graze', place: null, food: -1, act: 'hide', rest: fr }; a.mode = 'rest'; a.t = fr[0] + (fr[1] - fr[0]) * a.rnd(); }
    a.clock.still(); void sx; void sy; void sz;
    if (snail(a)) a.fr = a.t + 3;
    if (a.sp.clip && !a.cl) a.cl = { C: CRAWL_CLIPS[a.sp.clip], u: 0, b: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, curl: 0, dip: 0 }, lift: 0 }; // S2: Amano tail-flip / nerite pulls into its shell
  }

  /** Cannot reach where it wanted: stick to the nearest surface right here and graze a while, then choose afresh. */
  function giveUp(a: Agent) {
    a.trip = 0; a.fails = 0; a.swimT = 0; a.best = 1e9; a.stuck = 0;
    for (let it = 0; it < 6; it++) { const d = sd(a.p, tmp); if (d > a.off * 1.2 || d < a.off * 0.8) { a.p = [a.p[0] + tmp[0] * (a.off - d) * 0.8, a.p[1] + tmp[1] * (a.off - d) * 0.8, a.p[2] + tmp[2] * (a.off - d) * 0.8]; } }
    sd(a.p, tmp); a.n = norm([tmp[0], tmp[1], tmp[2]]); reattach(a);
    a.goal = { p: [a.p[0], a.p[1], a.p[2]], n: a.n, kind: 'graze', place: null, food: -1, act: 'rest', rest: [4, 8] }; a.mode = 'graze'; a.t = 4 + 4 * a.rnd(); a.clock.still();
  }

  function stepAgent(a: Agent, dt: number) {
    const sp = a.sp, c = a.clock.step(dt);
    if ((a.mt += dt) >= 0.5) { a.mind.tick(a.mt, a.goal.act, 0, a.mode === 'rest' && a.goal.kind === 'ceil' ? 0.9 : 0.2, colony.enc.rivalsNear(a.spec.id)); a.mt = 0; colony.enc.consider(a.spec.id); }
    // S2 clips: the shared player drives the proxy body; its x is travel along the heading (negative = backward), dip the lift off the surface, pitch the nose-up tilt
    if (a.cl) {
      const k = a.cl, x0 = k.b.x; k.u = playClip(k.b, dt, k.C, k.u, 0, a.len);
      const dx = k.b.x - x0, lift = (k.b.dip ?? 0) * a.len, dl = lift - k.lift; k.lift = lift;
      a.p = [a.p[0] + a.f[0] * dx + a.n[0] * dl, a.p[1] + a.f[1] * dx + a.n[1] * dl, a.p[2] + a.f[2] * dx + a.n[2] * dl];
      const d = sd(a.p, tmp); if (d < a.off * 0.8 && k.lift < a.off) a.p = [a.p[0] + tmp[0] * (a.off * 0.8 - d), a.p[1] + tmp[1] * (a.off * 0.8 - d), a.p[2] + tmp[2] * (a.off * 0.8 - d)];
      keepInside(a); a.tilt = k.b.pitch; if (a.sp.clip === 'pull') a.ret = k.b.curl ?? 0;
      if (k.u >= 1) { a.cl = null; a.tilt = 0; for (let i = 0; i < 4; i++) reattach(a); if (sd(a.p, tmp) > a.off * 3) giveUp(a); }
      return;
    }
    a.fr = Math.max(0, a.fr - dt);
    { const tg = a.sp.clip === 'pull' && a.fr > 0 ? 1 : 0; a.ret = lerp(a.ret, tg, dt * (tg ? 6 : 1.2)); } // a closed nerite stays closed until the freeze is over, then opens slowly
    a.ce.x = a.p[0]; a.ce.y = a.p[1]; a.ce.z = a.p[2]; a.ce.yaw = Math.atan2(-a.f[2], a.f[0]) * 180 / Math.PI; a.ce.beh = a.dir ? 'display' : a.goal.act; a.ce.resting = a.mode === 'rest' && !a.dir;
    // an encounter script (displays.ts): hold (fins spread, cheek spines out, mouth still) or walk fast to a point (the shove); when it ends, choose afresh
    a.dir = colony.enc.directive(a.spec.id);
    a.flareOut = stepDisplay(a.dp, dt, a.dir ? clipFor(a.dir.disp, true) : null, a.len)?.flare ?? 0; // the spines / sail-fin flare is an authored clip (displayClips.ts)
    if (a.dir) {
      a.dirOn = true; a.mouth = lerp(a.mouth, 0, dt * 4);
      if (a.mode === 'swim') a.mode = 'crawl';
      if (a.dir.go) walk(a, a.dir.go, a.len * (a.dir.speed > 0 ? 1.8 * a.dir.speed : 0.6), dt, 4);
      return;
    }
    if (a.dirOn) { a.dirOn = false; if (a.goal.place) rel(a.goal.place, a.spec.id); a.goal = pickGoal(a); a.mode = 'crawl'; a.best = 1e9; a.stuck = 0; a.trip = 0; }
    if (a.fast > 0) a.fast -= dt;
    if (a.mode === 'rest') {
      a.mouth = lerp(a.mouth, 0, dt * 3); a.t -= dt;
      if (a.t <= 0 && a.goal.act === 'hide' && a.mind.d.security < 0.35 && a.mind.age < 40) a.t = 1.5; // clamped down until it feels safe again
      if (a.t <= 0) { if (a.goal.place) rel(a.goal.place, a.spec.id); a.goal = pickGoal(a); a.mode = 'crawl'; a.best = 1e9; a.stuck = 0; }
      return;
    }
    if (a.mode === 'graze') {
      // rasping at the surface: small steps, pausing with the mouth working, until the patch is eaten down or the time is up
      a.t -= dt; a.mouth = lerp(a.mouth, c.phase === 'pause' ? 1 : 0.5, dt * 6);
      if (a.goal.food >= 0) map.graze(a.goal.food, dt, 0.06);
      if (c.phase === 'burst') { const ahead: V3 = [a.p[0] + a.f[0] * a.len * 0.3, a.p[1] + a.f[1] * a.len * 0.3, a.p[2] + a.f[2] * a.len * 0.3]; walk(a, ahead, slow(a) ? crawlV(a) * 0.6 : a.len * 0.18, dt, 2); }
      if (a.t <= 0 || (a.goal.food >= 0 && map.food[a.goal.food].amount < 0.05)) { a.goal = pickGoal(a); a.mode = 'crawl'; a.best = 1e9; a.stuck = 0; }
      return;
    }
    if (a.mode === 'swim') {
      // let go: a straight run at the goal surface, kept clear of what is in between, then reattach
      a.mouth = lerp(a.mouth, 0, dt * 4);
      // a swim is a short hop, never a cruise: after a few seconds it settles on the nearest surface it can reach in a straight line
      if ((a.swimT += dt) > 5) { a.swimT = 0; if (++a.fails >= 1) { giveUp(a); return; } a.goal = nearestClear(a) ?? pickGoal(a); }
      const to: V3 = [a.goal.p[0] + a.goal.n[0] * a.off * 2, a.goal.p[1] + a.goal.n[1] * a.off * 2, a.goal.p[2] + a.goal.n[2] * a.off * 2];
      const d: V3 = [to[0] - a.p[0], to[1] - a.p[1], to[2] - a.p[2]], dist = Math.hypot(d[0], d[1], d[2]);
      if (dist < a.len * 0.4) { a.p = to; a.swimT = 0; reattach(a); a.n = nlerp(a.n, a.goal.n, 0.8); a.mode = 'graze'; a.t = 8 + 14 * a.rnd(); a.clock.still(); return; }
      let dir = norm([d[0], Math.max(-0.5 * dist, Math.min(0.5 * dist, d[1])), d[2]]);
      // R251: close to something, slide along it instead of pressing in (the push-out below undid the step every frame: a 3-frame, 6 mm limit cycle for the whole swim leg)
      { const c0 = sd(a.p, tmp), into = dir[0] * tmp[0] + dir[1] * tmp[1] + dir[2] * tmp[2]; if (c0 < a.len * 0.5 && dist > a.len && into < 0) dir = norm([dir[0] - tmp[0] * into, dir[1] - tmp[1] * into, dir[2] - tmp[2] * into]); }
      const sp2 = (c.phase === 'pause' ? 0.15 : 0.35 + 0.65 * c.v) * a.len * 3.5;
      a.f = nlerp(a.f, dir, dt * 6);
      a.p = [a.p[0] + a.f[0] * sp2 * dt, a.p[1] + a.f[1] * sp2 * dt, a.p[2] + a.f[2] * sp2 * dt];
      const cl = sd(a.p, tmp); a.sf = cl < a.len * 0.35 && dist > a.len ? a.sf + dt : Math.max(0, a.sf - 2 * dt); if (a.sf > 0.6) { a.sf = 0; giveUp(a); return; } // R251: pressed into something for over half a second: settle on it
      if (cl < a.len * 0.35 && dist > a.len) { const kp = Math.min(0.5, dt * 6); a.p = [a.p[0] + tmp[0] * (a.len * 0.35 - cl) * kp, a.p[1] + tmp[1] * (a.len * 0.35 - cl) * kp, a.p[2] + tmp[2] * (a.len * 0.35 - cl) * kp]; } // R251: eased (a rate, not half the depth per frame)
      a.n = nlerp(a.n, [0, 1, 0], dt * 3); const hn = dot(a.f, a.n); a.f = norm([a.f[0] - a.n[0] * hn, a.f[1] - a.n[1] * hn, a.f[2] - a.n[2] * hn]);
      keepInside(a);
      return;
    }
    // a goal on another kind of surface (a cave ceiling from the pane) is not crawled to: after a few seconds of walking, let go and swim there
    if (a.trip > 10 && dot(a.n, a.goal.n) < 0.5 && dist3(a.p, a.goal.p) > a.len * 3) { if (a.sp.clip === 'pull') { giveUp(a); return; } a.mode = 'swim'; a.swimT = 0; a.trip = 0; a.best = 1e9; a.stuck = 0; return; } // a snail never lets go: it settles where it is
    // a trip that takes too long (a surface it cannot walk to, 6 inches away round a corner) is given up: pick another; twice in a row, cling to the nearest surface where it is
    if ((a.trip += dt) > (a.sp.clip === 'pull' ? 70 : slow(a) ? 240 : 15)) { a.trip = 0; if (++a.fails >= 2) { giveUp(a); return; } a.goal = nearestClear(a) ?? pickGoal(a); a.best = 1e9; a.stuck = 0; }
    // crawl to the goal in steps: a burst slides, a pause grazes
    a.mouth = lerp(a.mouth, c.phase === 'pause' ? 0.8 : 0.2, dt * 6);
    // a grazing fish aims its MOUTH at the patch, not its body centre: the centre stops half a body length short, so the snout tip is on the surface point
    const gz = a.goal.kind === 'graze', to: V3 = gz ? [a.goal.p[0] - a.f[0] * a.len * 0.45, a.goal.p[1] - a.f[1] * a.len * 0.45, a.goal.p[2] - a.f[2] * a.len * 0.45] : a.goal.p, left = walk(a, to, (c.phase === 'burst' || a.fast > 0) ? (a.fast > 0 && !snail(a) && slow(a) ? sp.speedBL * a.len : crawlV(a) * (a.fast > 0 ? 3 : 1)) * a.clock.peak : 0, dt, a.fast > 0 ? 4 : 2.2);
    if (left < a.len * (gz ? 0.2 : 0.35)) {
      a.trip = 0; a.fails = 0; const G = a.goal, resting = G.act === 'rest' || G.act === 'home' || G.act === 'hide';
      a.mode = (G.kind === 'ceil' || G.kind === 'glass') && resting ? 'rest' : 'graze'; a.fast = 0;
      const rr = G.rest ?? (a.mode === 'rest' ? (snail(a) ? [60, 240] : [20, 70]) as [number, number] : sp.mind.forage.time);
      a.t = rr[0] + (rr[1] - rr[0]) * a.rnd(); a.clock.still(); return;
    }
    if (left < a.best - 6) { a.best = left; a.stuck = 0; } else if ((a.stuck += slow(a) && c.phase === 'pause' ? 0 : dt) > (slow(a) ? 12 : 5)) { if (a.sp.clip === 'pull') { giveUp(a); return; } a.mode = 'swim'; a.swimT = 0; a.stuck = 0; a.best = 1e9; }
    if (left > a.len * 6 && c.phase === 'pause' && !slow(a)) a.clock.kick(); // a snail does not hurry: it waits out its pause
  }

  return {
    step(dt) { clockT += dt; colony.enc.advance(clockT); for (let i = 0; i < agents.length; i++) { stepAgent(agents[i], dt); write(agents[i], i, dt); } },
    mind: id => { const i = byId.get(id); return i == null ? null : agents[i].mind; },
    /* R244: the gait sets how much of the radius reaches an animal and how likely it is to react */
    startle(x, y, z, r = 380) { for (const a of agents) { const d = dist3(a.p, [x, y, z]), st = a.sp.startle, rr = r * st.radius; if (d <= rr && a.rnd() < st.chance * (1 - 0.6 * a.mind.p.boldness * (d / rr))) react(a, x, y, z); } },
    pose: id => { const i = byId.get(id); return i == null ? null : poses[i]; },
    mouthGap: (id: number) => { const i = byId.get(id); return i == null ? 0 : agents[i].mgap; },
    mouthPitch: (id: number) => { const i = byId.get(id); return i == null ? 0 : agents[i].mp; },
    mouthShift: (id: number) => { const i = byId.get(id); return i == null ? 0 : Math.hypot(...agents[i].mv); },
    setMouthFix(on: boolean) { fixOn = on; },
    leafOf: id => { const i = byId.get(id); if (i == null || !leaves.length) return null; const gap = sd(agents[i].p, tmp); return leafWin >= 0 ? { id: leafWin, gap } : null; },
    act: id => { const i = byId.get(id); return i == null ? '' : agents[i].mode === 'rest' || agents[i].mode === 'graze' ? `${agents[i].mode}:${agents[i].goal.act}` : agents[i].mode; },
    reset(ids) {
      for (const [id, i] of byId) {
        if (ids && !ids.includes(id)) continue;
        const a = agents[i], h = a.spec.home; a.p = [h.x, h.y, h.z]; a.n = norm(h.n); a.f = norm(h.h); a.mode = 'crawl';
        if (a.goal.place) rel(a.goal.place, id);
        a.goal = pickGoal(a); write(a, i);
      }
    },
  };
}
