// BH4 flagged pilot (R278): a routine turn as ONE short curvature pulse, after Howe and Astley 2020 (giant danio, 96 voluntary routine turns, doi 10.1002/jez.2398; the CSV is research/behavior/loco/ref).
// Replaces the old rate-limited rigid slew for the flagged species only (scene/swimSim.ts calls this through the PulseCtl hook; off unless mixSim passes the controller).
// The prototype and its fits are scripts/bh4-pulse-proto.py and bh4-pulse-fit.py; every constant below is a fit to that one dataset, not a species constant.
//   curvature kappa(s,t) = K(t) * gauss(s; p(t), sigma): a bump born at 0.49 BL, travelling tailward at 2.5 BL/s, rise to its peak at 0.38 of the pulse, then release
//   head heading   = a smoothstep of the total heading change (peak head rate = 10.8 x dphi + 180 deg/s, per the CSV fit)
//   centre motion  = a first-order lag (tau 45 ms) of the head heading: the path trails the head (peak rate ratio 0.6-0.7, the CSV median 0.61)
// On the existing shader rig the pulse is drawn as a curl arc (the C of the middle) plus a small tail bend, fitted to the prototype midline (rms residual about 0.013 BL at 40 deg).
import type { PulseCtl, SwimPose } from '../scene/swimTypes';

const ORIGIN = 0.49, WIDTH = 0.54, WAVE = 2.52, ONSET = 0.38, TAU = 0.045;
const A_HC = 47.5, B_HC = -16.6, A_D = 0.62, B_D = 131.9, A_HR = 10.8, B_HR = 179.8;   // CSV fits: heading = A x mean curvature + B; duration ms; peak head rate deg/s
const SIG = WIDTH / 2.355;
// BH5 round 2 screening variants (A = BH4's pilot): cg = drawn body-curl gain, bg = tail-sweep gain, ov = tail follow-through overshoot (counter-flick after the stroke), rel = release exponent (>1 = longer, smoother tail-off)
const VARS: Record<string, { cg: number; bg: number; ov: number; rel: number }> = { A: { cg: 0.93, bg: 0.045, ov: 0, rel: 1 }, B: { cg: 1.25, bg: 0.045, ov: 0, rel: 1 }, C: { cg: 0.93, bg: 0.11, ov: 0.5, rel: 1 }, D: { cg: 1.25, bg: 0.11, ov: 0.35, rel: 1.6 } };
export const pulseVariant = (): string => { try { const v = (typeof window !== 'undefined' && ((window as unknown as { __pulseVar?: string }).__pulseVar || new URLSearchParams(location.search).get('pulse'))) || 'D'; return VARS[v] ? v : 'D'; } catch { return 'A'; } };
const ss = (x: number) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };
const erf = (x: number) => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const gaussInt = (a: number, b: number, p: number) => SIG * Math.sqrt(Math.PI / 2) * (erf((b - p) / (SIG * Math.SQRT2)) - erf((a - p) / (SIG * Math.SQRT2)));   // integral of the unit Gaussian over [a, b]

interface St { on: boolean; t: number; D: number; Th: number; dphi: number; yaw0: number; kmax: number; psi: number; phi: number; kb: number; kh: number; p: number; A: number; end: number }

export function makePulse(n: number, kinds: ReadonlySet<string> = new Set(['danio'])): PulseCtl {
  const V = VARS[pulseVariant()];
  const S: St[] = Array.from({ length: n }, () => ({ on: false, t: 0, D: 0.15, Th: 0.1, dphi: 0, yaw0: 0, kmax: 0, psi: 0, phi: 0, kb: 0, kh: 0, p: ORIGIN, A: 0, end: 0 }));
  const eval_ = (s: St) => {
    const t = s.t, tp = ONSET * s.D;
    s.A = t <= 0 ? 0 : t < tp ? 0.5 - 0.5 * Math.cos(Math.PI * t / tp) : t < s.D ? Math.pow(0.5 + 0.5 * Math.cos(Math.PI * (t - tp) / (s.D - tp)), V.rel) : 0;
    s.p = Math.min(1, ORIGIN + WAVE * Math.max(t, 0));
    const K = s.kmax * s.A;
    s.kb = K * gaussInt(0, 1, s.p);                         // whole-body mean curvature (1/BL x BL = rad)
    s.kh = K * gaussInt(0, 0.5, s.p);                       // turning from the head to the middle, rad
    s.phi = s.dphi * ss((t - 0.15 * s.D) / s.Th);           // head heading change (rad)
  };
  return {
    cut: 0,
    cancel(i) { const s = S[i]; if (s.on) { s.on = false; this.cut = (this.cut ?? 0) + 1; } },
    flag: k => k !== undefined && kinds.has(k),
    active: i => S[i].on,
    start(i, dphiDeg, yaw, _speed, force) {
      const s = S[i]; if (s.on && !force) return; const ad = Math.abs(dphiDeg); if (ad < 1) return;
      s.dphi = dphiDeg * Math.PI / 180; s.yaw0 = yaw; s.D = (A_D * ad + B_D) / 1000;
      s.kmax = (ad - B_HC) / A_HC / (SIG * Math.sqrt(2 * Math.PI));
      s.Th = 1.5 * ad / (A_HR * ad + B_HR); s.t = 0; s.psi = 0; s.on = true; s.end = s.D + 3 * TAU + 0.02; eval_(s);
    },
    step(i, dt) {
      const s = S[i]; if (!s.on) return; s.t += dt; eval_(s);
      s.psi += (s.phi - s.psi) * (1 - Math.exp(-dt / TAU));
      if (s.t >= s.end) s.on = false;                       // the head sits on its final heading and the path has caught up: the ordinary sim takes over
    },
    yaw: i => S[i].yaw0 + S[i].phi,
    motion(i, out) { const s = S[i], y = s.yaw0 + s.psi; out[0] = Math.cos(y); out[1] = -Math.sin(y); },
    pose(i, P: SwimPose) {
      const s = S[i];
      if (!s.on) { if (P.curl) P.curl = 0; const q = P as SwimPose & { pulse?: number }; if (q.pulse) q.pulse = 0; return; }
      const sg = s.dphi < 0 ? -1 : 1, mag = s.kb;           // concave toward the side the head turns to (yaw increasing = toward -z = negative curl)
      P.curl = -sg * V.cg * mag / 6;                        // shader: curvature = curl x 6 per body length
      P.bend = -sg * V.bg * mag * ss((s.p - 0.5) / 0.25) + sg * V.ov * V.bg * mag * Math.sin(Math.PI * Math.min(1, Math.max(0, (s.t - s.D * 0.6) / (s.D * 0.9)))) * ss((s.p - 0.5) / 0.25);  // a little extra sweep of the tail once the pulse has travelled aft
      P.yaw -= sg * Math.atan(Math.sin(0.5 * V.cg * mag)) * 180 / Math.PI; // the drawn root yaw is the MIDDLE's tangent: the head leads, so the middle sits behind the head heading by exactly the head tangent the drawn arc has (the rendered head then IS the sim heading)
      P.calm = (P.calm ?? 1) * (1 - 0.85 * s.A);            // the bend is the stroke: the ordinary tail beat fades through the pulse and returns after it
      (P as SwimPose & { pulse?: number }).pulse = s.A;
    },
  };
}
