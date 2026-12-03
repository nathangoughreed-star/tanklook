// V31 (BH4, 2026-12-02): the old-sim water-column swimmers (neon, rummynose, rasbora, harlequin, danio, cpd, barb, guppy, platy ...) came out of scene/swimSim.ts with
// bend 0, finCalm 0, finAmp 1 and a roll sd under 3 deg in 100 % of live frames (measured): heading was fine, the body was a straight rigid stick. This wraps that sim
// (behavior side only, so it lives in the lazy chunk) and adds, per fish and from the pose alone: a turn-driven C-bend (head leads, sign follows the yaw rate, same
// convention as tailSim's `bend`), a slow lazy S-sway while cruising slowly, a mild roll that banks into turns plus a slow per-fish wander (dorsal-up kept), and slow
// fin-state variation (finCalm / finAmp) with per-fish phases so a school does not breathe in unison. research/behavior/rotation.md rules 1-4.
import type { SwimPose, SwimSim, SwimmerSpec } from '../scene/swimTypes';

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const dAng = (a: number, b: number) => ((b - a + 540) % 360) - 180;
interface St { ph: number; ph2: number; per: number; per2: number; yaw: number; x: number; y: number; z: number; yr: number; sp: number; bend: number; bank: number; t: number; ok: boolean; len: number }

/** Which specs get the flex: free-swimming fish of the old sim (not bottom dwellers, which have their own lanes). */
export const flexes = (s: SwimmerSpec) => s.zone === 'water';

export function flexOld(sim: SwimSim, specs: SwimmerSpec[]): SwimSim {
  const st = new Map<number, St>();
  for (const s of specs) if (flexes(s)) {
    const r = (Math.sin(s.id * 12.9898 + 4.1) * 43758.5453) % 1, q = (Math.sin(s.id * 78.233 + 1.7) * 24634.6345) % 1, u = Math.abs(r), v = Math.abs(q);
    st.set(s.id, { ph: u * 6.283, ph2: v * 6.283, per: 4 + 5 * v, per2: 7 + 8 * u, yaw: 0, x: 0, y: 0, z: 0, yr: 0, sp: 0, bend: 0, bank: 0, t: u * 50, ok: false, len: Math.max(20, s.len) });
  }
  return Object.assign(Object.create(sim) as SwimSim, {
    step(dt: number) {
      sim.step(dt);
      if (!(dt > 0)) return;
      const d = Math.min(dt, 0.2);
      for (const [id, a] of st) {
        const P = sim.pose(id) as (SwimPose & { finCalm?: number }) | null; if (!P) continue;
        a.t += d;
        if (!a.ok) { a.yaw = P.yaw; a.x = P.x; a.y = P.y; a.z = P.z; a.ok = true; }
        const yrRaw = dAng(a.yaw, P.yaw) / d, v = Math.hypot(P.x - a.x, P.y - a.y, P.z - a.z) / d / a.len; // BL/s
        a.yaw = P.yaw; a.x = P.x; a.y = P.y; a.z = P.z;
        const k = Math.min(1, d / 0.15);
        a.yr += (clamp(yrRaw, -400, 400) - a.yr) * k; a.sp += (v - a.sp) * Math.min(1, d / 0.3);
        const moving = clamp(a.sp / 0.6, 0, 1); // a fish barely moving cannot carry a turn bend
        // C-bend: the tail swings to the inside of the arc; fast turns bend up to ~0.22 BL at the tip (tailSim uses 0.32 for the heavier-bodied fish)
        const turn = -Math.sign(a.yr) * Math.min(1, Math.abs(a.yr) / 90) * 0.22 * (0.35 + 0.65 * moving);
        const lazy = (0.02 + 0.025 * (1 - moving)) * Math.sin(a.t * (6.283 / a.per) * 1.6 + a.ph); // a slow S-sway, per-fish phase
        a.bend += (turn + lazy - a.bend) * Math.min(1, d * 9);
        const bankT = clamp(-a.yr / 260, -1, 1) * 11 + 2.2 * Math.sin(a.t * 6.283 / a.per + a.ph) + 1.4 * Math.sin(a.t * 6.283 / a.per2 + a.ph2);
        a.bank += (bankT - a.bank) * Math.min(1, d * 5);
        const pul = ((P as SwimPose & { pulse?: number }).pulse ?? 0) > 0; // a pulse turn (pulseTurn.ts) draws its own bend
        if (!pul) P.bend = a.bend;
        P.roll += a.bank;
        // fins: the main fins relax now and then while cruising slowly (never at speed), flutter size drifts per fish
        const rel = Math.max(0, Math.sin(a.t * 6.283 / (11 + 9 * Math.abs(Math.sin(a.ph2))) + a.ph2) - 0.15) / 0.85;
        P.finCalm = rel * (1 - clamp(a.sp / 1.4, 0, 1)) * 0.75;
        P.finAmp = (0.88 + 0.16 * Math.sin(a.t * 6.283 / a.per2 + a.ph));
        if ((globalThis as { __noFlex?: boolean }).__noFlex) { if (!pul) P.bend = 0; P.roll -= a.bank; P.finCalm = 0; P.finAmp = 1; } // dev: the straight-stick look for a same-pose before / after (scripts/bh4-school.mjs)
      }
    },
  });
}
