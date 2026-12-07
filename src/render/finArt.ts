// AX1 (R328) objective 4: pectoral fin BRAKING flare behind a flag, DEFAULT OFF (`?finart=1` or __finSet(true)).
// Mechanism only; every number below is an ESTIMATED PLACEHOLDER until RR-AX-3 comes back (research/programs/requests/RR-AX-3.md): the fins swing out and hold, and the beat is damped, while the fish decelerates.
// Input is an existing pose field, `userData.calm` (1 cruising, near 0 hovering): a fast fall in calm = braking. An explicit `userData.pecBrake` (0..1, from a future behavior feed) wins via max().
// Off: the uniform stays 0, so the FLEX_VERT terms in fish3d.ts add exactly 0 (mix(x, y, 0) = x): parity with main (test/finArt.test.ts). Cost: a few flops per fish per draw plus two ops per pectoral vertex.
import * as THREE from 'three';
import { dk, skip } from './detailAlloc'; // AX1 R332: detail by projected size (default off)

export const FINART = { on: false, force: null as number | null, turn: null as number | null, rev: null as number | null, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') FINART.on = new URLSearchParams(location.search).get('finart') === '1';
if (typeof window !== 'undefined') { const W = window as unknown as { __finSet?: (on: boolean) => void; __finForce?: (v: number | null) => void; __finTurn?: (v: number | null) => void; __finRev?: (v: number | null) => void }; W.__finTurn = v => { FINART.turn = v; }; W.__finRev = v => { FINART.rev = v; }; W.__finSet = on => { FINART.on = on; }; W.__finForce = v => { FINART.force = v; }; } // __finForce(0..1) holds the brake for stills
export const FINART_U = { uPecBrk: { value: 0 }, uPecTurn: { value: 0 }, uPecRev: { value: 0 } };

const DROP0 = 0.3, DROP1 = 0.4, PK_TAU = 0.6, HOLD_S = 0.5; // placeholders: calm 0.7 below its recent peak reads as a full brake (0.3 is the dead zone against wobble); the flare relaxes with a 0.5 s time constant
/** Per draw: updates this fish's brake state from userData.calm and sets the uniform. Call before the fish's meshes draw. */
export function finDraw(ud: Record<string, unknown>) {
  if (!FINART.on) { FINART_U.uPecBrk.value = 0; FINART_U.uPecTurn.value = 0; FINART_U.uPecRev.value = 0; return; }
  if (skip('pec')) { FINART_U.uPecBrk.value = 0; FINART_U.uPecTurn.value = 0; FINART_U.uPecRev.value = 0; return; } // AX1 R332: weight 0 (fish too small or too far): skip the brake state update; it resumes (stale state decays to 0) as the weight ramps up
  const t = FINART.now(), calm = (ud.calm as number | undefined) ?? 1, t0 = ud.fbT as number | undefined;
  let b = (ud.fbB as number | undefined) ?? 0, pk = Math.max(calm, (ud.fbP as number | undefined) ?? calm);
  if (t0 !== undefined && t > t0) {
    const dt = t - t0; b *= Math.exp(-dt / HOLD_S); pk = Math.max(calm, pk * Math.exp(-dt / PK_TAU)); // pk: calm's recent peak, forgotten with a 0.6 s time constant
    // a brake is a DROP from the recent peak (cruise wobble of 0.1 per frame is not one): needs more than DROP0 below the peak, full at DROP0 + DROP1; a slow coast-down decays pk as fast as calm falls, so it never brakes
    b = Math.max(b, Math.min(1, Math.max(0, (pk - calm - DROP0) / DROP1)));
  }
  ud.fbT = t; ud.fbC = calm; ud.fbP = pk; ud.fbB = b;
  const x = Math.max(b, (ud.pecBrake as number | undefined) ?? 0, FINART.force ?? 0);
  const kp = dk('pec'); // AX1 R332: detail by projected size (1 with ?detail off)
  FINART_U.uPecBrk.value = Math.min(1, x) * kp;
  // LO1's pec feed (tailSim, ?finart=1, forwarded by roam.ts): signed turn demand (+ = yaw increasing = turning toward the fish's local -z side: that side's fin flares and holds, the other sculls harder) and reversing (both fins back-paddle). Placeholder gains until RR-AX-3.
  FINART_U.uPecTurn.value = Math.max(-1, Math.min(1, FINART.turn ?? (ud.pecTurn as number | undefined) ?? 0)) * kp; FINART_U.uPecRev.value = Math.max(0, Math.min(1, FINART.rev ?? (ud.pecRev as number | undefined) ?? 0)) * kp;
}
export const finUniforms = () => ({ uPecBrk: FINART_U.uPecBrk, uPecTurn: FINART_U.uPecTurn, uPecRev: FINART_U.uPecRev }) as Record<string, THREE.IUniform>;
