// LO1 for AX1 (R328, AX1-needs-from-LO1.md): per-fish pectoral inputs derived from the presented pose, behind AX1's flag `?finart=1` (default off; flag off = no field is written, pose identical to main).
//   pecBrake 0..1  = deceleration of the smoothed forward speed, full at PEC_BRAKE_FULL BL/s^2, only while the fish was moving (speed > 0.2 BL/s) ;
//   pecTurn -1..1  = SIGNED heading rate / PEC_TURN_FULL, only while slow (forward speed < 1 BL/s). Sign: + = the pose's yaw is increasing (tailSim convention: heading = (cos yaw, -sin yaw) in x, z). AX1 maps the side.
//   pecRev 0..1    = back-paddling: forward speed < -0.05 BL/s, clamp(-vf / 0.5).
// All thresholds are the ESTIMATED PLACEHOLDERS AX1 gave (full brake 3 BL/s^2, full turn 2 rad/s = 115 deg/s, reverse full at 0.5 BL/s) until RR-AX-3 / RR-LO-4 answer; smoothing 0.15 s.
export const PEC_BRAKE_FULL = 3, PEC_TURN_FULL = 2, PEC_REV_FULL = 0.5, PEC_TAU = 0.15;
let override: boolean | null = null;
export const setPecFeed = (on: boolean | null) => { override = on; };
export const pecFeedOn = (): boolean => override ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).get('finart') === '1');

export interface PecState { x: number; y: number; z: number; yaw: number; vf: number; yr: number; dv: number; init: boolean }
export const newPecState = (): PecState => ({ x: 0, y: 0, z: 0, yaw: 0, vf: 0, yr: 0, dv: 0, init: false });
export interface PecOut { pecBrake: number; pecTurn: number; pecRev: number }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** One step: pose position (mm), yaw (deg), body length (mm), dt (s). Returns the three inputs, 0 when dt <= 0 or on the first call. */
export function stepPec(s: PecState, x: number, y: number, z: number, yawDeg: number, len: number, dt: number): PecOut {
  if (!s.init || dt <= 0) { s.x = x; s.y = y; s.z = z; s.yaw = yawDeg; s.init = true; return { pecBrake: 0, pecTurn: 0, pecRev: 0 }; }
  const yr = Math.atan2(Math.sin((yawDeg - s.yaw) * Math.PI / 180), Math.cos((yawDeg - s.yaw) * Math.PI / 180)) / dt;   // rad/s, wrapped
  const hx = Math.cos(yawDeg * Math.PI / 180), hz = -Math.sin(yawDeg * Math.PI / 180);
  const vf = ((x - s.x) * hx + (z - s.z) * hz) / dt / len;                                                               // BL/s along the body axis, signed
  const k = 1 - Math.exp(-dt / PEC_TAU), vfPrev = s.vf;
  s.vf += (vf - s.vf) * k; s.yr += (yr - s.yr) * k; s.dv += (-(s.vf - vfPrev) / dt - s.dv) * k;                        // smoothed speed, yaw rate, deceleration (+ = slowing)
  s.x = x; s.y = y; s.z = z; s.yaw = yawDeg;
  return {
    pecBrake: s.vf > 0.2 ? clamp(s.dv / PEC_BRAKE_FULL, 0, 1) : 0,
    pecTurn: Math.abs(s.vf) < 1 ? clamp(s.yr / PEC_TURN_FULL, -1, 1) : 0,
    pecRev: s.vf < -0.05 ? clamp(-s.vf / PEC_REV_FULL, 0, 1) : 0,
  };
}
