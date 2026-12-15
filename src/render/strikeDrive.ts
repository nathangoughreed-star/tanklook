// AX1 (R328) run 4 item 5: FEEDING STRIKE (jaw gape + upper-jaw protrusion + buccal expansion) behind a flag, DEFAULT OFF (`?strike=1` or __strikeSet(true)).
// Mechanism only. EVERY NUMBER BELOW IS AN ESTIMATED PLACEHOLDER until RR-AX-2 (research/programs/requests/RR-AX-2.md, jaw protrusion and gape by feeding mode) is answered. Oscar is the first species; the profile is a generic
// suction-ram cichlid strike and applies to any fish with mouth anatomy (mo = 1), gills-only fish never open (mouthDraw multiplies by mo).
// Trigger: `userData.strikeT0` (seconds on STRIKE.now(), set by fireStrike) starts one envelope; a behavior feed (BV1) calls fireStrike(ud) or sets `userData.strikeT0`. No behavior feed exists yet, so in a tank nothing fires it except the dev hook
// `__strikeFire()` (fires every fish that has anatomy). Off: mouthDraw never calls this; nothing is read or written (parity test: test/strikeDrive.test.ts).
// Envelope (suction feeding order, from the general literature, to be measured): the mouth opens fast (gape peaks at 35 % of the strike), the upper jaw protrudes a little later (peak 55 %), the throat swells with the gape and the cover
// lifts slightly; then the jaw closes and the protrusion retracts slower (the premaxilla recovers over the rest of the strike). Duration scales with fish length: 0.14 s at 300 mm, longer for small fish is NOT modelled yet.
export const STRIKE = { on: false, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') { const v = new URLSearchParams(location.search).get('strike'); STRIKE.on = v !== null && v !== '0' && v !== 'false' && v !== 'off'; } // RV3: bare `?strike` works too (Nathan's link had no =1, which silently left it off)
export const STRIKE_PROFILE = { dur: 0.28, gapePeak: 0.95, protrPeak: 0.6, throatPeak: 0.8, operPeak: 0.35, tGape: 0.35, tProtr: 0.55 }; // placeholders (RR-AX-2); gape peak 0.95 of the oscar review range, protrusion 0.6 of the anatomy's full slide

const sm = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
/** Envelope 0..1 of one strike at progress u (0..1): fast rise to u = peak, slower fall to 1. */
export const envelope = (u: number, peak: number) => (u <= 0 || u >= 1 ? 0 : u < peak ? sm(u / peak) : 1 - sm((u - peak) / (1 - peak)));
export const fireStrike = (ud: Record<string, unknown>, at: number = STRIKE.now()) => { ud.strikeT0 = at; };
/** Writes gape, oper, protr, throat of the running strike (if any) into out[0..3]. Returns false and writes zeros when no strike is running. */
export function strikeChannels(ud: Record<string, unknown>, out: number[]): boolean {
  out[0] = out[1] = out[2] = out[3] = 0;
  const t0 = ud.strikeT0 as number | undefined; if (t0 === undefined) return false;
  const u = (STRIKE.now() - t0) / STRIKE_PROFILE.dur;
  if (u >= 1) { ud.strikeT0 = undefined; return false; }
  if (u <= 0) return false;
  const P = STRIKE_PROFILE;
  out[0] = P.gapePeak * envelope(u, P.tGape); out[1] = P.operPeak * envelope(u, P.tGape + 0.1); out[2] = P.protrPeak * envelope(u, P.tProtr); out[3] = P.throatPeak * envelope(u, P.tGape);
  return true;
}
if (typeof window !== 'undefined') {
  const W = window as unknown as { __strikeSet?: (on: boolean) => void; __strikeFire?: () => number; __gb?: { viewer?: { active?: { scene: { traverse: (f: (o: { userData: Record<string, unknown> }) => void) => void } }[] } } };
  W.__strikeSet = on => { STRIKE.on = on; };
  W.__strikeFire = () => { let n = 0; for (const vp of W.__gb?.viewer?.active ?? []) vp.scene.traverse(o => { if (o.userData?.moA) { fireStrike(o.userData); n++; } }); return n; };
}
