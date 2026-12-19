// R145 (2026-12-18, behind ?bhgulp): the surface trip for the sucker-mouth clingers (pleco, bristlenose, oto). They never enter the
// swim sim (render/cling.ts runs the cling sim, or the behavior crawler under ?bh), so their GULP rows never acted. This lays a trip
// over whatever pose their sim gives: now and then the fish lets go, dashes up a column checked clear to put its snout through the
// surface, holds a moment and drops back to wherever its sim has it by then (the sim keeps running underneath, so the hand-back is
// seamless). Viewer-side only; the sims and their tests are untouched. Rates: GULP in scene/fishBehavior.ts, sources in research/air-gulping.md.
import * as THREE from 'three';
import type { SwimField } from '../scene/swimTypes';

export interface GulpPose { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number }
interface Trip { st: 0 | 1 | 2 | 3; t: number; dur: number; rise: number; cd: number; ox: number; oy: number; oz: number; cx: number; cz: number; sy: number; q0: THREE.Quaternion; qUp: THREE.Quaternion }

const smooth = (u: number) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const PITCH = 70 * Math.PI / 180; // nose-up angle at the surface, as the cory dart in swimSim
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _f = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _h = new THREE.Vector3(), _n = new THREE.Vector3();

/** Mulberry32: the trips have their own random stream so they never disturb the sim's. */
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class GulpTrips {
  private trips = new Map<number, Trip>();
  private R: () => number;
  constructor(seed = 145) { this.R = rng(seed); }
  reset() { this.trips.clear(); }
  /** Is this fish on a trip now (for tests and the dev page). */
  busy(id: number) { return (this.trips.get(id)?.st ?? 0) !== 0; }
  /** Send it up now (dev / tests); false if already on a trip or no clear column. */
  force(id: number, p: GulpPose, len: number, field: SwimField) { const tr = this.get(id, 1); return tr.st === 0 && this.start(tr, p, len, field); }
  private get(id: number, perHour: number) {
    let tr = this.trips.get(id);
    if (!tr) { tr = { st: 0, t: 0, dur: 0, rise: 0, cd: 3600 / perHour * (0.2 + this.R() * 0.9), ox: 0, oy: 0, oz: 0, cx: 0, cz: 0, sy: 0, q0: new THREE.Quaternion(), qUp: new THREE.Quaternion() }; this.trips.set(id, tr); }
    return tr;
  }
  /** One frame: `p` is the sim's pose (left as is, or overwritten in place during a trip). perHour 0 = never on its own. */
  step(id: number, p: GulpPose, len: number, perHour: number, field: SwimField, dt: number) {
    const tr = this.get(id, perHour || 1);
    if (tr.st === 0) {
      if (!(perHour > 0) || dt <= 0) return;
      if ((tr.cd -= dt) > 0) return;
      if (!this.start(tr, p, len, field)) { tr.cd = 15 + this.R() * 30; return; } // no clear way up from here: try again soon
    }
    tr.t += dt;
    if (tr.t >= tr.dur) {
      if (tr.st === 1) { tr.st = 2; tr.t = 0; tr.dur = 0.25 + this.R() * 0.3; }
      else if (tr.st === 2) { tr.st = 3; tr.t = 0; tr.dur = tr.rise * 1.6; } // sinks back slower than it went up
      else { tr.st = 0; tr.cd = 3600 / (perHour || 1) * (0.4 + this.R() * 1.2); return; }
    }
    const u = Math.min(1, tr.t / tr.dur);
    let x: number, y: number, z: number;
    if (tr.st === 1) { const kh = smooth(u * 2.5), ky = smooth(u); x = tr.ox + (tr.cx - tr.ox) * kh; z = tr.oz + (tr.cz - tr.oz) * kh; y = tr.oy + (tr.sy - tr.oy) * ky; _q.slerpQuaternions(tr.q0, tr.qUp, smooth(u * 3)); }
    else if (tr.st === 2) { x = tr.cx; z = tr.cz; y = tr.sy + len * 0.02 * Math.sin(u * Math.PI); _q.copy(tr.qUp); }
    else { // back down to where the sim has it now
      const kh = smooth((u - 0.5) / 0.5), ky = smooth(u); x = tr.cx + (p.x - tr.cx) * kh; z = tr.cz + (p.z - tr.cz) * kh; y = tr.sy + (p.y - tr.sy) * ky;
      _q.set(p.qx, p.qy, p.qz, p.qw); _q.slerpQuaternions(tr.qUp, _q, smooth((u - 0.1) / 0.6)); // levels out on the way down, flat before it lands (first look landed tail-first)
    }
    p.x = x; p.y = y; p.z = z; p.qx = _q.x; p.qy = _q.y; p.qz = _q.z; p.qw = _q.w;
  }
  private start(tr: Trip, p: GulpPose, len: number, field: SwimField): boolean {
    const r = len * 0.12, q0 = tr.q0.set(p.qx, p.qy, p.qz, p.qw);
    _h.set(1, 0, 0).applyQuaternion(q0); _n.set(0, 1, 0).applyQuaternion(q0);
    _h.y = 0; if (_h.lengthSq() < 1e-4) { _h.set(_n.x, 0, _n.z); } if (_h.lengthSq() < 1e-4) _h.set(1, 0, 0); _h.normalize(); // on the glass head-up: face out of the pane
    // nose-up frame: X forward (70 degrees up), Y dorsal, Z = X x Y (stays the horizontal side axis)
    // a big fish in a low tank (a 15 in pleco in 16 in of water) cannot stand on its tail: it tilts less, so the body still rises a quarter length
    const sp = Math.min(Math.sin(PITCH), (field.waterTop + len * 0.06 - p.y - len * 0.25) / (0.5 * len));
    if (sp < 0.35) return false; // already at the top (shallow water): nothing to do
    const cp = Math.sqrt(1 - sp * sp);
    _f.set(_h.x * cp, sp, _h.z * cp); _d.set(-_h.x * sp, cp, -_h.z * sp); _s.crossVectors(_f, _d);
    tr.qUp.setFromRotationMatrix(_m.makeBasis(_f, _d, _s));
    tr.ox = p.x; tr.oy = p.y; tr.oz = p.z; tr.sy = field.waterTop - 0.5 * len * sp + len * 0.06; // snout just through the surface
    const offN = { x: _n.x, z: _n.z }, nm = Math.hypot(offN.x, offN.z); // off a pane: start the column a little out from the glass
    for (let k = 0; k < 7; k++) {
      let cx = p.x, cz = p.z;
      if (k === 0 && nm > 0.3) { cx += offN.x / nm * len * 0.4; cz += offN.z / nm * len * 0.4; }
      else if (k > 0) { const a = this.R() * 6.283, d = len * (0.6 + this.R() * 1.8); cx += Math.cos(a) * d; cz += Math.sin(a) * d; }
      cx = Math.min(field.max[0] - r * 2, Math.max(field.min[0] + r * 2, cx)); cz = Math.min(field.max[2] - r * 2, Math.max(field.min[2] + r * 2, cz));
      const H = Math.hypot(tr.sy - p.y, cx - p.x, cz - p.z), N = Math.min(16, 3 + Math.ceil(H / (len * 0.5)));
      let ok = true;
      for (let j = 2; j <= N && ok; j++) { // the first sample sits on the surface it clings to: skip it
        const u = j / N, kh = smooth(u * 2.5), ky = smooth(u);
        if (field.clearance(p.x + (cx - p.x) * kh, p.y + (tr.sy - p.y) * ky, p.z + (cz - p.z) * kh, undefined, r * 2) < r * 1.1) ok = false;
      }
      if (!ok) continue;
      tr.cx = cx; tr.cz = cz; tr.st = 1; tr.t = 0;
      tr.rise = Math.max(0.6, H / Math.min(len * 5, 350)); tr.dur = tr.rise; // a dash up at up to 5 body lengths (about 14 in) a second
      return true;
    }
    return false;
  }
}
