// AX1 (R328) objective 4: pectoral fin BRAKING flare behind a flag, DEFAULT OFF (`?finart=1` or __finSet(true)).
// Mechanism only; every number below is an ESTIMATED PLACEHOLDER until RR-AX-3 comes back (research/programs/requests/RR-AX-3.md): the fins swing out and hold, and the beat is damped, while the fish decelerates.
// Input is an existing pose field, `userData.calm` (1 cruising, near 0 hovering): a fast fall in calm = braking. An explicit `userData.pecBrake` (0..1, from a future behavior feed) wins via max().
// Off: the uniform stays 0, so the FLEX_VERT terms in fish3d.ts add exactly 0 (mix(x, y, 0) = x): parity with main (test/finArt.test.ts). Cost: a few flops per fish per draw plus two ops per pectoral vertex.
import * as THREE from 'three';

export const FINART = { on: false, force: null as number | null, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') FINART.on = new URLSearchParams(location.search).get('finart') === '1';
if (typeof window !== 'undefined') { const W = window as unknown as { __finSet?: (on: boolean) => void; __finForce?: (v: number | null) => void }; W.__finSet = on => { FINART.on = on; }; W.__finForce = v => { FINART.force = v; }; } // __finForce(0..1) holds the brake for stills
export const FINART_U = { uPecBrk: { value: 0 } };

const GAIN = 0.6, HOLD_S = 0.5; // placeholders: calm falling 1.7 per second reads as a full brake; the flare relaxes with a 0.5 s time constant
/** Per draw: updates this fish's brake state from userData.calm and sets the uniform. Call before the fish's meshes draw. */
export function finDraw(ud: Record<string, unknown>) {
  if (!FINART.on) { FINART_U.uPecBrk.value = 0; return; }
  const t = FINART.now(), calm = (ud.calm as number | undefined) ?? 1, t0 = ud.fbT as number | undefined, c0 = ud.fbC as number | undefined;
  let b = (ud.fbB as number | undefined) ?? 0;
  if (t0 !== undefined && t > t0) {
    const dt = t - t0; b *= Math.exp(-dt / HOLD_S);
    if (c0 !== undefined && dt < 0.5) b = Math.max(b, Math.min(1, Math.max(0, (c0 - calm) / dt * GAIN)));
  }
  ud.fbT = t; ud.fbC = calm; ud.fbB = b;
  const x = Math.max(b, (ud.pecBrake as number | undefined) ?? 0, FINART.force ?? 0);
  FINART_U.uPecBrk.value = Math.min(1, x);
}
export const finUniforms = () => ({ uPecBrk: FINART_U.uPecBrk }) as Record<string, THREE.IUniform>;
