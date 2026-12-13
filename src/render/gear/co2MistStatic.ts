// BB3 (R361): the STATIC CO2 mist (the off override, ?co2mist=0; the animated mist is the default since BB4). Nathan 12-12: "the static one should look as dense as the dynamic one, just static".
// It is a frozen snapshot of the very stream the dynamic mist animates (gear/bubbles.ts, kind 2 mist grains): the same grain slots, phases, seeds,
// sizes, rise, wander, sideways drift and shrink-away near the top, evaluated once at a fixed clock time with the shader's own formulas.
// Deterministic (no Math.random, no wall clock): the same tank gives the same mist every load. The grains are small tetrahedra (12 vertices each
// once flat shaded) merged into the gear's clear mesh, so there is no extra draw call; grains too small to show at any normal distance are left out.
import * as THREE from 'three';

/** The dynamic mist's parameters (co2.ts uses the same numbers for the ?co2mist stream). */
export const MIST = { rate: 130, rmax: 0.9, spread: 28, rise: 75, /** mm above the disc the column is tall */ column: 312 };
/** bubbles.ts FORM and SIT (s): forming at the disc, sitting at the top. Kept in step by a test. */
const FORM = 0.12, SIT = 0.1;
/** The clock time (s) the snapshot is taken at. Any value gives the same density (the grain phases are spread evenly); this one is just fixed. */
export const SNAP_T = 17.3;
/** A tetrahedron's circumradius against the sphere of the dynamic grain it stands in for: equal projected area. */
const TETRA = 1.45;
/** mm: a grain smaller than this (after the shrink) is under a tenth of a pixel at the default zoom and is not drawn. */
const MIN_R = 0.22;

const frac = (x: number) => x - Math.floor(x);
const h11 = (n: number) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export interface MistGrain { x: number; y: number; z: number; r: number }

/** Where every visible grain of the mist stream is at clock time `t`. `org` = the stream's foot, `top` = its end (mm), `drift` = sideways carry by the top (x, z). */
export function mistSnapshot(org: THREE.Vector3, top: number, drift: [number, number], t = SNAP_T, m = MIST): MistGrain[] {
  const H = top - org.y; if (H < 8) return [];
  const L = FORM + H / m.rise + SIT, n = Math.min(500, Math.max(4, Math.ceil(m.rate * L))), out: MistGrain[] = [];
  for (let i = 0; i < n; i++) {
    const seed = (i * 0.137) % 1, phase = (i + 0.6 * frac(Math.sin(i * 12.9898) * 43758.5)) / n;
    const cyc = t / L + phase, nn = Math.floor(cyc), s = frac(cyc) * L;
    const on = clamp((1 - h11(nn * 1.7 + seed * 91) * 1.05) / 0.08, 0, 1); if (on <= 0) continue;
    const r = m.rmax * (0.45 + 0.55 * h11(nn * 3.1 + seed * 53)) * 1.05;
    const hTop = H - 0.4 * r, y = Math.min(m.rise * Math.max(0, s - FORM), hTop), hh = y / H, tPop = FORM + hTop / m.rise + SIT;
    const g = clamp(s / FORM, 0, 1) * (1 + 0.25 * hh) * on * (s <= tPop ? 1 : 0) * (1 - smooth(0.55, 1, hh));
    if (r * g < MIN_R) continue;
    const dx = (h11(nn * 5.3 + seed * 17) - 0.5) * 2, dz = (h11(nn * 7.7 + seed * 29) - 0.5) * 2, w = m.spread * Math.pow(hh, 0.7), z = Math.min(1, hh * 4) * r * 0.7, d = Math.pow(hh, 1.3);
    out.push({ x: org.x + dx * w + Math.sin(t * 9 + seed * 40) * z + drift[0] * d, y: org.y + y, z: org.z + dz * w + Math.cos(t * 7 + seed * 23) * z + drift[1] * d, r: r * g });
  }
  return out;
}

const TV = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(c => c / Math.sqrt(3)));
const TF = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];

/** The snapshot as a flat, non-indexed tetrahedron soup (12 vertices a grain), each grain turned by a deterministic random rotation. */
export function mistGeometry(grains: MistGrain[]): THREE.BufferGeometry {
  const pos = new Float32Array(grains.length * 36), q = new THREE.Quaternion(), v = new THREE.Vector3();
  grains.forEach((g, i) => {
    const u1 = h11(i * 3.7 + 1), u2 = h11(i * 5.1 + 2), u3 = h11(i * 7.3 + 3), a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
    q.set(a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2), b * Math.sin(2 * Math.PI * u3), b * Math.cos(2 * Math.PI * u3));
    let o = i * 36;
    for (const f of TF) for (const k of f) { v.set(TV[k][0], TV[k][1] * 0.85, TV[k][2]).applyQuaternion(q).multiplyScalar(g.r * TETRA); pos[o++] = g.x + v.x; pos[o++] = g.y + v.y; pos[o++] = g.z + v.z; }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return geo;
}
