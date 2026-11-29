// R208 BH-S2: the new brain's body for tail swimmers (panda cory, peacock gudgeon, kribensis): a SwimSim (scene/swimTypes.ts) that moves a
// fish on the movement clock (clock.ts) between places of the affordance map (affordance.ts) and settles it into a rest pose that fits the
// surface (restPose.ts). Only what S2 needs: travel to a place, rest there, pick the next. Drives, personality, grouping, hiding and
// displays come in S3-S5. Plain numbers, no three.js, runs in node. Used only for species in `PILOTS` and only when `?bh` is on.
import { ACT, type SwimPose, type SwimSim, type SwimmerSpec } from '../scene/swimTypes';
import { MoveClock } from './clock';
import { levelled, restAngles } from './restPose';
import type { AffordanceMap, Place, PlaceTag } from './affordance';
import type { V3 } from './shapes';
import { BH_SPECIES, type BhSpecies } from './species';

type RestKind = 'belly' | 'perch' | 'hover';
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const angDiff = (a: number, b: number) => ((b - a + 540) % 360) - 180;

interface Goal { p: V3; n: V3; kind: RestKind; face: number | null; place: Place | null }
interface Agent {
  spec: SwimmerSpec; sp: BhSpecies; rnd: () => number; clock: MoveClock;
  x: number; y: number; z: number; yaw: number; pitch: number; roll: number; speed: number;
  mode: 'go' | 'rest'; goal: Goal; restT: number; rad: number; tall: number; act: number; best: number; stuckT: number; t: number; ph: number; burstT: number; av: V3; bend: number; lastYaw: number; bank: number; side: number; sideT: number;
}

/** Spots to perch on: the upward-facing patches of rock and wood the map found. */
function perches(map: AffordanceMap): { p: V3; n: V3 }[] {
  return map.food.filter(f => (f.surf === 'rock' || f.surf === 'wood') && f.n[1] > 0.7).map(f => ({ p: f.p, n: f.n }));
}

export function makeBehaviorSim(specs: SwimmerSpec[], map: AffordanceMap, seed: number): SwimSim {
  const env = map.env, perch = perches(map), poses: SwimPose[] = [], agents: Agent[] = [], byId = new Map<number, number>();
  const g: V3 = [0, 0, 0];
  const clear = (x: number, y: number, z: number, out: V3): number => {
    const hol = map.hollowAt(x, y, z);
    if (hol && hol.hollow.kind === 'cave') { const m = hol.hollow.mouths[0].dir; out[0] = m[0]; out[1] = m[1]; out[2] = m[2]; return -25; } // inside a cave: out through the mouth (S3 lets fish hide in there)
    const c = env.clearance(x, y, z, out, 60), h = map.hardDist(x, y, z);
    if (h < c) { const n = map.hardNormal(x, y, z); out[0] = n[0]; out[1] = n[1]; out[2] = n[2]; return h; }
    return c;
  };
  const floor = (x: number, z: number) => env.floorAt(x, z);

  function pickGoal(a: Agent): Goal {
    const sp = a.sp, tot = sp.places.reduce((s, p) => s + p[1], 0);
    for (let tries = 0; tries < 6; tries++) {
      let r = a.rnd() * tot, ent = sp.places[0];
      for (const e of sp.places) { r -= e[1]; if (r <= 0) { ent = e; break; } }
      const [tag, , kind0] = ent, kind = kind0 as RestKind;
      const far = (p: V3) => Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z) > 3 * a.rad;
      let cands: { p: V3; n: V3; place: Place | null }[];
      // a perch needs headroom for the whole body, fins included: a spot under an overhanging rock put the gudgeon in the notch with its dorsal in the rock above (Nathan 2026-11-28)
      const roof = (q: { p: V3; n: V3 }) => { const need = 2 * a.tall + 14; for (let dy = 6; dy <= need; dy += 6) if (map.hardDist(q.p[0] + q.n[0] * dy, q.p[1] + q.n[1] * dy, q.p[2] + q.n[2] * dy) <= 1) return false; return true; };
      if (tag === 'perch') cands = perch.filter(roof).map(q => ({ ...q, place: null }));
      else cands = map.places.filter(p => p.tag === (tag as PlaceTag) && p.users < p.capacity && p.owner == null).map(p => ({ p: p.p, n: p.n, place: p }));
      cands = cands.filter(c => far(c.p));
      if (!cands.length) continue;
      // nearer spots are likelier (a fish does not cross the tank for a rest)
      const w = cands.map(c => 1 / (1 + Math.hypot(c.p[0] - a.x, c.p[1] - a.y, c.p[2] - a.z) / 300)), sum = w.reduce((s, v) => s + v, 0);
      let q = a.rnd() * sum, k = 0; while (k < w.length - 1 && (q -= w[k]) > 0) k++;
      const c = cands[k];
      if (c.place) map.claim(c.place, a.spec.id);
      const horiz = Math.hypot(c.n[0], c.n[2]);
      const face = (tag === 'overhang' || tag === 'cave-mouth') && horiz > 0.3 ? Math.atan2(-c.n[2], c.n[0]) * R2D : null;
      const goal: Goal = { p: [c.p[0], c.p[1], c.p[2]], n: c.n, kind, face, place: c.place };
      if (kind === 'hover') fitHover(a, goal);
      return goal;
    }
    // nothing to go to: a spot in open water in its band, or on the floor for a bottom fish
    const x = 60 + a.rnd() * (env.max[0] - 120), z = env.min[2] + 60 + a.rnd() * (-env.min[2] - 120), fl = floor(x, z);
    const y = a.sp.zone === 'bottom' ? fl : fl + (env.waterTop - fl) * (a.spec.band[0] + (a.spec.band[1] - a.spec.band[0]) * a.rnd());
    return { p: [x, y, z], n: [0, 1, 0], kind: a.sp.zone === 'bottom' ? 'belly' : 'hover', face: null, place: null };
  }
  /** A hover spot must be one the whole body can actually hold: centre and both ends clear of rock and wood by the same margins the settling pass keeps, else the settle pull and the
   *  collision push fought over the spot every frame (a fish under an overhang vibrated, Nathan 2026-11-28). Nudges the spot out along the clearance gradient until it fits. */
  function fitHover(a: Agent, G: Goal) {
    const yaw = (G.face ?? a.yaw) * D2R, half = a.spec.len * 0.42, dx = Math.cos(yaw) * half, dz = -Math.sin(yaw) * half;
    for (let it = 0; it < 14; it++) {
      const st = stand(a, G); let worst = 0, gx = 0, gy = 0, gz = 0;
      for (const [k, keep] of [[0, a.rad * 1.2], [1, a.rad], [-1, a.rad]] as [number, number][]) {
        const cl = clear(st[0] + dx * k, st[1], st[2] + dz * k, g);
        if (cl < keep && keep - cl > worst) { worst = keep - cl; gx = g[0]; gy = g[1]; gz = g[2]; }
      }
      if (worst < 0.5) return;
      G.p = [G.p[0] + gx * Math.min(worst, 4), G.p[1] + gy * Math.min(worst, 4), G.p[2] + gz * Math.min(worst, 4)];
    }
  }
  /** Height of the body centre over what it lies or perches on: the measured belly depth of the drawn fish (not a guess from its radius, which left fish an inch up). */
  const bellyOff = (a: Agent) => (a.sp.belly ? a.sp.belly * a.spec.len - 0.5 : a.rad * 1.2);
  /** Where the body centre sits for a goal. */
  const stand = (a: Agent, G: Goal): V3 => {
    const off = G.kind === 'belly' || G.kind === 'perch' ? bellyOff(a) : (G.p[1] - floor(G.p[0], G.p[2]) < a.rad * 3 ? a.rad * 1.5 : 0);
    const n: V3 = G.kind === 'hover' || G.place ? [0, 1, 0] : G.n; // a place's own facing is where it looks (a cave mouth: outward), the body rests on what is below it
    return [G.p[0] + n[0] * off, G.p[1] + n[1] * off, G.p[2] + n[2] * off];
  };

  for (const spec of specs) {
    const sp = BH_SPECIES[spec.kind ?? ''];
    if (!sp) continue;
    const rnd = mulberry(seed * 7919 + spec.id * 104729), rad = spec.rad ?? 0.12 * spec.len, h = spec.home;
    const a: Agent = { spec, sp, rnd, clock: new MoveClock(sp.clock, rnd), x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, speed: 0, mode: 'go', goal: { p: [h.x, h.y, h.z], n: [0, 1, 0], kind: 'hover', face: null, place: null }, restT: 0, rad, tall: spec.tall ?? rad, act: ACT.swim, best: 1e9, stuckT: 0, t: 0, ph: rnd() * 6.28, burstT: 0, av: [0, 0, 0], bend: 0, lastYaw: h.yaw, bank: 0, side: 1, sideT: 0 };
    a.goal = pickGoal(a);
    byId.set(spec.id, agents.length); agents.push(a); poses.push({ x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: 0, roll: 0, fan: 0, calm: 1, dig: 0 });
  }


  /** Body-centre height that keeps a bottom fish on the sand: the lowest of centre, snout and tail (pitched nose-down it must not bury the snout). */
  function groundY(a: Agent): number {
    const half = a.spec.len * 0.45, cp = Math.cos(a.pitch * D2R), hx = Math.cos(a.yaw * D2R) * cp * half, hz = -Math.sin(a.yaw * D2R) * cp * half, sp = Math.sin(a.pitch * D2R) * half;
    const off = bellyOff(a);
    return Math.max(floor(a.x, a.z) + off, floor(a.x + hx, a.z + hz) + off - sp * 0.6 + Math.max(0, -sp) * 0.4, floor(a.x - hx, a.z - hz) + off + sp * 0.6 * (sp > 0 ? 1 : 0) - Math.max(0, sp) * 0.4);
  }
  /** Keep the WHOLE body out of glass, water line, rock, wood and caves: centre, snout and tail are each pushed clear (a long fish used to poke its nose through). */
  function collide(a: Agent, dist: number, tipKeep = a.rad * 0.9) {
    const half = a.spec.len * 0.42, cp = Math.cos(a.pitch * D2R), dx = Math.cos(a.yaw * D2R) * cp * half, dz = -Math.sin(a.yaw * D2R) * cp * half, dy = Math.sin(a.pitch * D2R) * half;
    for (let pass = 0; pass < 2; pass++) {
      for (const [k, keep] of [[0, dist > 4 * a.rad ? a.rad * 1.6 : 1], [1, tipKeep], [-1, tipKeep]] as [number, number][]) {
        const cl = clear(a.x + dx * k, a.y + dy * k, a.z + dz * k, g);
        if (cl < keep) { const push = Math.min(keep - cl, cl < 0 ? 12 : 3) * (pass === 0 ? 0.6 : 0.4); a.x += g[0] * push; a.y += g[1] * push * 0.6; a.z += g[2] * push; }
      }
    }
    if (a.sp.zone === 'bottom') a.y = Math.max(a.y, groundY(a));
    a.x = Math.min(env.max[0] - a.rad, Math.max(a.rad, a.x)); a.z = Math.min(-a.rad, Math.max(env.min[2] + a.rad, a.z)); a.y = Math.min(env.waterTop - a.tall, Math.max(a.rad, a.y));
  }

  function settle(a: Agent, dt: number) {
    const G = a.goal, st = stand(a, G), k = Math.min(1, dt * 5);
    a.x += (st[0] - a.x) * k; a.y += (st[1] - a.y) * k; a.z += (st[2] - a.z) * k;
    const n: V3 = G.kind === 'belly' ? G.n : levelled(G.n, G.kind === 'perch' ? 0.55 : 1);
    if (G.face != null) a.yaw += angDiff(a.yaw, G.face) * Math.min(1, dt * 3);
    const ang = restAngles(n, a.yaw), tilt = 0, kr = Math.min(1, dt * 4);
    a.pitch += (ang.pitch + tilt - a.pitch) * kr; a.roll += (ang.roll - a.roll) * kr;
    a.speed = 0;
    // contact: a perched or lying fish must actually touch what it rests on (the spot was found on the surface, but the body can end up an inch off it):
    // measure the real distance to rock, wood or sand and close the gap
    if (G.kind !== 'hover') {
      const hd = map.hardDist(a.x, a.y, a.z), fd = a.y - floor(a.x, a.z), want = bellyOff(a), kc = Math.min(1, dt * 8);
      if (hd < fd && hd < 47) { const nn = map.hardNormal(a.x, a.y, a.z), e = (want - hd) * kc; a.x += nn[0] * e; a.y += nn[1] * e; a.z += nn[2] * e; }
      else if (fd < 47) a.y += (want - fd) * kc;
    }
    // resting ON something: the ends of the body lie along the surface (belly depth away), so they must not push the fish up off it (they used to keep a radius clear and held it a millimetre or two up)
    collide(a, 0, G.kind === 'hover' ? a.rad * 0.9 : bellyOff(a) * 0.6);
  }

  function travel(a: Agent, dt: number) {
    const G = a.goal, st = stand(a, G), c = a.clock.step(dt), bottom = a.sp.zone === 'bottom';
    const dx = st[0] - a.x, dy = st[1] - a.y, dz = st[2] - a.z;
    const dist = Math.hypot(dx, dy, dz), arrive = Math.max(a.rad * 1.5, 0.3 * a.spec.len);
    if (dist < arrive) { a.mode = 'rest'; a.best = 1e9; a.stuckT = 0; a.restT = a.sp.rest[0] + (a.sp.rest[1] - a.sp.rest[0]) * a.rnd(); a.clock.still(); a.act = G.kind === 'hover' ? ACT.hover : ACT.rest; return; }
    // no progress for a while (a rock between it and the spot, a corner): choose another spot
    if (dist < a.best - 10) { a.best = dist; a.stuckT = 0; } else if ((a.stuckT += dt) > (Math.hypot(a.av[0], a.av[1], a.av[2]) > 0.3 ? 1.2 : 5)) { if (G.place) map.release(G.place, a.spec.id); a.goal = pickGoal(a); a.best = 1e9; a.stuckT = 0; return; }
    // slide along whatever is in the way instead of pressing into it
    let sx = dx, sy = dy, sz = dz;
    let cl0 = clear(a.x, a.y, a.z, g);
    // look ahead along the heading: a fast fish reaches the wall before a purely local push can turn it, so the avoidance is also fed by what is a little way in front
    { const la = Math.max(a.rad * 3, a.speed * 0.3), cp0 = Math.cos(a.pitch * D2R), ga: V3 = [0, 0, 0];
      const ax = a.x + Math.cos(a.yaw * D2R) * cp0 * la, ay = a.y + Math.sin(a.pitch * D2R) * la, az = a.z - Math.sin(a.yaw * D2R) * cp0 * la;
      let cla: number;
      if (bottom) { cla = map.hardDist(ax, ay, az); const hn = map.hardNormal(ax, ay, az); ga[0] = hn[0]; ga[1] = 0; ga[2] = hn[2]; } // a bottom fish ignores the floor ahead of it
      else cla = clear(ax, ay, az, ga);
      if (cla < cl0 + 0.5 * la) { g[0] = ga[0]; g[1] = ga[1]; g[2] = ga[2]; cl0 = Math.min(cl0, cla + 0.4 * la); } }
    // the normal is low-passed (the raw one flips at edges and corners, which made fish shudder and lurch near things) and fades in with closeness
    const near = cl0 < a.rad * 4 && dist > 4 * a.rad ? 1 - Math.max(0, cl0 - a.rad) / (a.rad * 3) : 0, kn = Math.min(1, dt * 5);
    for (let k = 0; k < 3; k++) a.av[k] += (g[k] * near - a.av[k]) * kn;
    const aN = Math.hypot(a.av[0], a.av[1], a.av[2]);
    // head-on to a wall (nothing left to slide along): pick one side and keep it for a second or so, so it does not dither left-right against the obstacle
    a.sideT -= dt;
    if (aN > 0.3) {
      const dl = Math.hypot(sx, sy, sz) || 1, head = -(sx * a.av[0] + sy * a.av[1] + sz * a.av[2]) / (aN * dl);
      if (head > 0.75) { if (a.sideT <= 0) { a.side = a.rnd() < 0.5 ? -1 : 1; a.sideT = 1.2; } sx += -a.av[2] / aN * a.side * dl * 1.3; sz += a.av[0] / aN * a.side * dl * 1.3; }
    }
    if (aN > 0.02) { const into = -(sx * a.av[0] + sy * a.av[1] + sz * a.av[2]) / aN; if (into > 0) { sx += a.av[0] / aN * into * 1.1 * Math.min(1, aN * 1.5); sy += a.av[1] / aN * into * 1.1 * Math.min(1, aN * 1.5); sz += a.av[2] / aN * into * 1.1 * Math.min(1, aN * 1.5); } }
    if (bottom) sy = 0;
    // steer: turn mostly during a burst, hardly while gliding
    const want = Math.atan2(-sz, sx) * R2D, rate = c.phase === 'burst' ? a.sp.turn[0] : a.sp.turn[1];
    if (c.phase === 'pause' && dist > arrive * 3) a.clock.kick();
    const diff = angDiff(a.yaw, want);
    a.yaw += Math.max(-rate * dt, Math.min(rate * dt, diff));
    const facing = Math.abs(diff) > 100 ? 0.3 : 1; // facing away: little way on until it has turned
    const closing = aN > 0.05 ? Math.max(0, Math.min(1, (cl0 - a.rad * 0.7) / (a.rad * 2.5))) : 1; // ease off when pointing at something close
    const peak = a.sp.speedBL * a.spec.len * a.clock.peak, v = Math.min(c.v * peak * facing * (0.2 + 0.8 * closing), dist * 4 + 20);
    a.speed = v;
    const wantP = bottom ? (c.phase === 'pause' ? 0 : a.sp.moveTilt) : Math.max(-35, Math.min(35, Math.atan2(sy, Math.hypot(sx, sz)) * R2D));
    a.pitch += (wantP - a.pitch) * Math.min(1, dt * 4); a.roll += (0 - a.roll) * Math.min(1, dt * 4);
    const cp = Math.cos(a.pitch * D2R), step = a.speed * dt;
    a.x += cp * Math.cos(a.yaw * D2R) * step; a.z += -cp * Math.sin(a.yaw * D2R) * step; a.y += Math.sin(a.pitch * D2R) * step;
    if (bottom) a.y += (groundY(a) - a.y) * Math.min(1, dt * 12);
    collide(a, dist);
    a.act = c.phase === 'pause' ? ACT.hover : ACT.swim;
  }

  function write(a: Agent, i: number, dt = 0) {
    const P = poses[i], c = a.clock.out;
    P.x = a.x; P.y = a.y; P.z = a.z; a.yaw = ((a.yaw + 540) % 360) - 180;
    // a burst is the whole body swinging side to side (Nathan 2026-11-28: big powerful tail bursts when a large fish accelerates): the tail beats harder
    // (calm above 1 = a wriggle) and the body yaws about its centre with each stroke, more for a bigger fish and most at the start of the burst
    const big = Math.min(1.6, Math.max(0.5, a.spec.len / 80)), bursting = a.mode === 'go' && c.phase === 'burst';
    a.burstT = bursting ? a.burstT + dt : 0;
    const kick = bursting ? Math.max(0, 1 - a.burstT / 0.6) : 0, hz = 3.4 / Math.sqrt(big), sway = bursting ? (4 + 9 * kick) * big * Math.sin(6.2832 * hz * a.burstT) * Math.min(1, a.burstT * 12) : 0;
    P.yaw = a.yaw + sway;
    // body bend: into a turn (head leads, tail follows on the inside of the arc, from the yaw rate), a stroke-by-stroke S during a burst, and a lazy
    // sway while hovering; smoothed so it flows. Larger fish bend less in proportion.
    if (dt > 0) {
      const yr = angDiff(a.lastYaw, a.yaw) / dt; a.lastYaw = a.yaw;
      const turn = -Math.max(-1, Math.min(1, yr / 260)) * (a.mode === 'go' ? 0.32 : 0.1), stroke = bursting ? 0.07 * big * Math.sin(6.2832 * hz * a.burstT + 1.2) : 0;
      const idle = a.sp.zone === 'water' && (a.mode === 'rest' || c.phase === 'pause') ? 0.025 * Math.sin(a.t * 1.3 + a.ph) : 0;
      a.bend += (turn + stroke + idle - a.bend) * Math.min(1, dt * 9);
      a.bank += ((a.sp.zone === 'water' && a.mode === 'go' ? -Math.max(-1, Math.min(1, yr / 260)) * 14 : 0) - a.bank) * Math.min(1, dt * 6); // the top leans into the turn
    }
    P.bend = a.sp.zone === 'bottom' && a.mode === 'rest' ? 0 : a.bend; P.pitch = a.pitch; P.roll = a.roll + a.bank;
    // a hovering fish never holds dead still: small irregular tail wafts (calm 0.05-0.2, the dorsal and anal fins ripple with 1 - calm) and pectorals that
    // pulse unevenly, as it trims itself against drift; a fish lying on the bottom stays fully still
    a.t += dt;
    const hov = a.sp.zone === 'water' && (a.mode === 'rest' || c.phase === 'pause'), mu = 0.5 + 0.5 * Math.sin(a.t * 2.3 + a.ph) * Math.sin(a.t * 0.8 + 2 * a.ph);
    P.calm = hov ? 0.05 + 0.15 * mu : a.mode === 'rest' ? 0 : c.calm * (bursting ? 1 + 0.9 * big * (0.4 + 0.6 * kick) : 1);
    P.fan = a.mode === 'rest' ? (a.sp.zone === 'water' ? 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(a.t * 3.1 + a.ph * 1.7)) * (0.6 + 0.4 * mu) : 0) : c.fan; P.dig = 0; P.breath = 0;
  }
  agents.forEach((a, i) => write(a, i));

  return {
    act: id => { const i = byId.get(id); return i == null ? -1 : agents[i].act; },
    actTarget: () => -1,
    events: { chases: 0, guards: 0, startles: 0 },
    startle() { /* S4 (the startle override) */ },
    setEvents() { /* no events in S2 */ },
    step(dt) {
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (a.mode === 'rest') {
          settle(a, dt); a.restT -= dt;
          if (a.restT <= 0) { if (a.goal.place) map.release(a.goal.place, a.spec.id); a.goal = pickGoal(a); a.mode = 'go'; a.act = ACT.swim; a.clock.kick(); }
        } else travel(a, dt);
        write(a, i, dt);
      }
    },
    pose: id => { const i = byId.get(id); return i == null ? null : poses[i]; },
    reset(ids) {
      for (const [id, i] of byId) {
        if (ids && !ids.includes(id)) continue;
        const a = agents[i], h = a.spec.home;
        a.x = h.x; a.y = h.y; a.z = h.z; a.yaw = h.yaw; a.pitch = 0; a.roll = 0; a.mode = 'go';
        if (a.goal.place) map.release(a.goal.place, id);
        a.goal = pickGoal(a); write(a, i);
      }
    },
  };
}
