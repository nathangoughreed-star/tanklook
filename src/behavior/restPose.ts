// R208 BH-S2: rest poses that take the shape of the surface. Given the surface normal under a fish and its heading, the pitch and roll that
// put its belly on the surface (belly-down on a slope, level on a rock top, ...). Conventions as swimSim.ts: nose = +x at yaw 0, Euler
// order YXZ (roll about x, yaw about y, pitch about z), so the body's up axis is Ry(yaw) Rx(roll) Rz(pitch) (0,1,0).
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
/** Pitch and roll (degrees) that turn a fish heading `yawDeg` so its up axis is the unit vector n (x, y, z world). */
export function restAngles(n: [number, number, number], yawDeg: number): { pitch: number; roll: number } {
  const y = yawDeg * D2R, c = Math.cos(y), s = Math.sin(y);
  const m0 = n[0] * c - n[2] * s, m1 = n[1], m2 = n[0] * s + n[2] * c; // n rotated back by -yaw
  const pitch = -Math.asin(Math.max(-1, Math.min(1, m0)));
  const roll = Math.atan2(m2, m1);
  return { pitch: pitch * R2D, roll: roll * R2D };
}
/** The body up axis for given angles (inverse of restAngles; for tests). */
export function upOf(yawDeg: number, pitchDeg: number, rollDeg: number): [number, number, number] {
  const y = yawDeg * D2R, p = pitchDeg * D2R, r = rollDeg * D2R;
  const ux = -Math.sin(p), uy = Math.cos(p) * Math.cos(r), uz = Math.cos(p) * Math.sin(r);
  return [ux * Math.cos(y) + uz * Math.sin(y), uy, -ux * Math.sin(y) + uz * Math.cos(y)];
}
/** Lean a normal toward straight up by `k` (0 = as is, 1 = level): a perch or hover does not follow every tilt of the rock. */
export function levelled(n: [number, number, number], k: number): [number, number, number] {
  const x = n[0] * (1 - k), y = n[1] * (1 - k) + k, z = n[2] * (1 - k), l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
