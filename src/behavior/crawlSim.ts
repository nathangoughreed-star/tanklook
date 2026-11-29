// R208 BH-S3: the surface crawler (bristlenose pleco) on the affordance map. The body is glued belly-first to whatever surface it is on, at any angle:
// the floor, glass, the top or side of a rock or wood, the ceiling and walls inside a cave. It moves in steps (release, slide 0.1-0.2 body lengths,
// reattach, pause), turns by swinging round on the spot, no tail wag while attached, mouth working while it grazes. A longer trip, or a surface it
// cannot walk to, lets go: it swims a few strokes in a straight line (kept clear of things) and reattaches on the target surface.
// Output is a ClingPose (position + quaternion), as scene/clingSim.ts, so render/cling.ts drives it unchanged; extra fields carry the mouth.
// Plain numbers, no three.js, runs in node.
import type { ClingSpec } from '../scene/clingSim';
import { MoveClock } from './clock';
import type { AffordanceMap, Place } from './affordance';
import type { V3 } from './shapes';
import { BH_SPECIES, type BhSpecies } from './species';

export interface CrawlPose { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number; /** mouth working 0..1 (shader uBreath) */ breath: number }
export interface CrawlSim { step(dt: number): void; pose(id: number): CrawlPose | null; reset(ids?: number[]): void; act(id: number): string }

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
interface Goal { p: V3; n: V3; kind: 'graze' | 'ceil' | 'glass'; place: Place | null; food: number }
interface Agent {
  spec: ClingSpec & { kind?: string }; sp: BhSpecies; rnd: () => number; clock: MoveClock;
  p: V3; n: V3; f: V3; off: number; len: number;
  mode: Mode; goal: Goal; t: number; stuck: number; best: number; mouth: number; swimT: number;
}

export function makeCrawlerSim(specs: (ClingSpec & { kind?: string })[], map: AffordanceMap, seed: number): CrawlSim {
  const env = map.env, poses: CrawlPose[] = [], agents: Agent[] = [], byId = new Map<number, number>(), g: V3 = [0, 0, 0], waterTop = env.waterTop;
  /** Distance to the nearest surface it can stand on (glass, floor, rock, wood, cave shell), its normal into the water, and whether that is the water line. */
  const sd = (p: V3, out: V3): number => {
    const c = env.clearance(p[0], p[1], p[2], g, 80), h = map.hardDist(p[0], p[1], p[2]);
    if (h < c) { const n = map.hardNormal(p[0], p[1], p[2]); out[0] = n[0]; out[1] = n[1]; out[2] = n[2]; return h; }
    out[0] = g[0]; out[1] = g[1]; out[2] = g[2]; return c;
  };
  const tmp: V3 = [0, 1, 0];

  /** The nearest grazing patch with a clear straight line to it: where a fish that has been swimming too long settles. */
  function nearestClear(a: Agent): Goal | null {
    let best: Goal | null = null, bd = 1e9;
    for (const f of map.food) {
      if (f.kind !== 'graze' || f.amount < 0.2) continue;
      const d = Math.hypot(f.p[0] - a.p[0], f.p[1] - a.p[1], f.p[2] - a.p[2]);
      if (d >= bd || d < a.len * 0.5) continue;
      let ok = true;
      for (let u = 0.1; u < 0.95 && ok; u += 0.1) if (map.hardDist(a.p[0] + (f.p[0] - a.p[0]) * u, a.p[1] + (f.p[1] - a.p[1]) * u, a.p[2] + (f.p[2] - a.p[2]) * u) < a.off) ok = false;
      if (ok) { bd = d; best = { p: f.p, n: f.n, kind: 'graze', place: null, food: f.id }; }
    }
    return best;
  }
  function pickGoal(a: Agent): Goal {
    const grazes = map.food.filter(f => f.kind === 'graze' && f.amount > 0.25 && Math.hypot(f.p[0] - a.p[0], f.p[1] - a.p[1], f.p[2] - a.p[2]) > a.len * 0.6);
    const caves = map.places.filter(q => q.tag === 'cave-in' && q.users < q.capacity), glass = map.places.filter(q => q.tag === 'glass' && q.p[1] < 0.7 * waterTop && q.users < q.capacity);
    const w = [grazes.length ? 6 : 0, caves.length ? 1.2 : 0, glass.length ? 1.5 : 0], tot = w[0] + w[1] + w[2];
    if (tot <= 0) return { p: [a.p[0], a.p[1], a.p[2]], n: a.n, kind: 'graze', place: null, food: -1 };
    let r = a.rnd() * tot;
    const near = <T extends { p: V3 }>(list: T[]): T => {
      const ws = list.map(q => 1 / (1 + Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1], q.p[2] - a.p[2]) / 300)), sum = ws.reduce((s, v) => s + v, 0);
      let x = a.rnd() * sum, k = 0; while (k < ws.length - 1 && (x -= ws[k]) > 0) k++; return list[k];
    };
    if ((r -= w[0]) <= 0) { // what to graze: wood and rock a little more than glass, then the nearest patch of that kind (glass has far more patches, so a plain pick would live on the pane)
      const kinds = (['wood', 'rock', 'glass'] as const).map(k => ({ k, list: grazes.filter(f => f.surf === k), w: k === 'wood' ? 3 : k === 'rock' ? 2.5 : 1.5 })).filter(q => q.list.length);
      let x = a.rnd() * kinds.reduce((s2, q) => s2 + q.w, 0), pick = kinds[kinds.length - 1]; for (const q of kinds) { if ((x -= q.w) <= 0) { pick = q; break; } }
      const f = near(pick.list); return { p: f.p, n: f.n, kind: 'graze', place: null, food: f.id };
    }
    if ((r -= w[1]) <= 0) { // a cave: cling to its ceiling
      const q = near(caves); map.claim(q, a.spec.id);
      for (let y = q.p[1]; y < q.p[1] + 140; y += 2) if (map.hardDist(q.p[0], y, q.p[2]) <= 0.5) return { p: [q.p[0], y, q.p[2]], n: [0, -1, 0], kind: 'ceil', place: q, food: -1 };
      return { p: q.p, n: [0, 1, 0], kind: 'ceil', place: q, food: -1 };
    }
    const q = near(glass); map.claim(q, a.spec.id);
    return { p: q.p, n: q.n, kind: 'glass', place: q, food: -1 };
  }

  for (const spec of specs) {
    const sp = BH_SPECIES[spec.kind ?? ''];
    if (!sp) continue;
    const rnd = mulberry(seed * 4099 + spec.id * 8191), h = spec.home;
    const a: Agent = { spec, sp, rnd, clock: new MoveClock(sp.clock, rnd), p: [h.x, h.y, h.z], n: norm(h.n), f: norm(h.h), off: spec.off, len: spec.len, mode: 'graze', goal: { p: [h.x, h.y, h.z], n: h.n, kind: 'graze', place: null, food: -1 }, t: 2 + 4 * rnd(), stuck: 0, best: 1e9, mouth: 0, swimT: 0 };
    a.goal = pickGoal(a); a.mode = 'crawl';
    byId.set(spec.id, agents.length); agents.push(a); poses.push({ x: h.x, y: h.y, z: h.z, qx: 0, qy: 0, qz: 0, qw: 1, breath: 0 });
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

  function write(a: Agent, i: number) {
    const P = poses[i], x = a.f, y = a.n, z = cross(x, y);
    P.x = a.p[0]; P.y = a.p[1]; P.z = a.p[2]; quat(P, x, y, norm(z)); P.breath = a.mouth;
  }
  agents.forEach((a, i) => write(a, i));

  function stepAgent(a: Agent, dt: number) {
    const sp = a.sp, c = a.clock.step(dt);
    if (a.mode === 'rest') {
      a.mouth = lerp(a.mouth, 0, dt * 3); a.t -= dt;
      if (a.t <= 0) { if (a.goal.place) map.release(a.goal.place, a.spec.id); a.goal = pickGoal(a); a.mode = 'crawl'; a.best = 1e9; a.stuck = 0; }
      return;
    }
    if (a.mode === 'graze') {
      // rasping at the surface: small steps, pausing with the mouth working, until the patch is eaten down or the time is up
      a.t -= dt; a.mouth = lerp(a.mouth, c.phase === 'pause' ? 1 : 0.5, dt * 6);
      if (a.goal.food >= 0) map.graze(a.goal.food, dt, 0.06);
      if (c.phase === 'burst') { const ahead: V3 = [a.p[0] + a.f[0] * a.len * 0.3, a.p[1] + a.f[1] * a.len * 0.3, a.p[2] + a.f[2] * a.len * 0.3]; walk(a, ahead, a.len * 0.18, dt, 2); }
      if (a.t <= 0 || (a.goal.food >= 0 && map.food[a.goal.food].amount < 0.05)) { a.goal = pickGoal(a); a.mode = 'crawl'; a.best = 1e9; a.stuck = 0; }
      return;
    }
    if (a.mode === 'swim') {
      // let go: a straight run at the goal surface, kept clear of what is in between, then reattach
      a.mouth = lerp(a.mouth, 0, dt * 4);
      // a swim is a short hop, never a cruise: after a few seconds it settles on the nearest surface it can reach in a straight line
      if ((a.swimT += dt) > 5) { a.swimT = 0; a.goal = nearestClear(a) ?? pickGoal(a); }
      const to: V3 = [a.goal.p[0] + a.goal.n[0] * a.off * 2, a.goal.p[1] + a.goal.n[1] * a.off * 2, a.goal.p[2] + a.goal.n[2] * a.off * 2];
      const d: V3 = [to[0] - a.p[0], to[1] - a.p[1], to[2] - a.p[2]], dist = Math.hypot(d[0], d[1], d[2]);
      if (dist < a.len * 0.4) { a.p = to; a.swimT = 0; reattach(a); a.n = nlerp(a.n, a.goal.n, 0.8); a.mode = 'graze'; a.t = 8 + 14 * a.rnd(); a.clock.still(); return; }
      const dir = norm([d[0], Math.max(-0.5 * dist, Math.min(0.5 * dist, d[1])), d[2]]), sp2 = (c.phase === 'pause' ? 0.15 : 0.35 + 0.65 * c.v) * a.len * 3.5;
      a.f = nlerp(a.f, dir, dt * 6);
      a.p = [a.p[0] + a.f[0] * sp2 * dt, a.p[1] + a.f[1] * sp2 * dt, a.p[2] + a.f[2] * sp2 * dt];
      const cl = sd(a.p, tmp); if (cl < a.len * 0.35 && dist > a.len) { a.p = [a.p[0] + tmp[0] * (a.len * 0.35 - cl) * 0.5, a.p[1] + tmp[1] * (a.len * 0.35 - cl) * 0.5, a.p[2] + tmp[2] * (a.len * 0.35 - cl) * 0.5]; }
      a.n = nlerp(a.n, [0, 1, 0], dt * 3); const hn = dot(a.f, a.n); a.f = norm([a.f[0] - a.n[0] * hn, a.f[1] - a.n[1] * hn, a.f[2] - a.n[2] * hn]);
      keepInside(a);
      return;
    }
    // crawl to the goal in steps: a burst slides, a pause grazes
    a.mouth = lerp(a.mouth, c.phase === 'pause' ? 0.8 : 0.2, dt * 6);
    const to: V3 = a.goal.p, left = walk(a, to, c.phase === 'burst' ? sp.speedBL * a.len * a.clock.peak : 0, dt, 2.2);
    if (left < a.len * 0.35) {
      a.mode = a.goal.kind === 'ceil' || a.goal.kind === 'glass' ? (a.rnd() < 0.5 ? 'rest' : 'graze') : 'graze';
      a.t = a.mode === 'rest' ? 30 + 90 * a.rnd() : 8 + 14 * a.rnd(); a.clock.still(); return;
    }
    if (left < a.best - 6) { a.best = left; a.stuck = 0; } else if ((a.stuck += dt) > 5) { a.mode = 'swim'; a.swimT = 0; a.stuck = 0; a.best = 1e9; }
    if (left > a.len * 6 && c.phase === 'pause') a.clock.kick();
  }

  return {
    step(dt) { for (let i = 0; i < agents.length; i++) { stepAgent(agents[i], dt); write(agents[i], i); } },
    pose: id => { const i = byId.get(id); return i == null ? null : poses[i]; },
    act: id => { const i = byId.get(id); return i == null ? '' : agents[i].mode; },
    reset(ids) {
      for (const [id, i] of byId) {
        if (ids && !ids.includes(id)) continue;
        const a = agents[i], h = a.spec.home; a.p = [h.x, h.y, h.z]; a.n = norm(h.n); a.f = norm(h.h); a.mode = 'crawl';
        if (a.goal.place) map.release(a.goal.place, id);
        a.goal = pickGoal(a); write(a, i);
      }
    },
  };
}
