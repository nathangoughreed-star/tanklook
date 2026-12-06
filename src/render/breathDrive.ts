// AX1 (R328) M3: idle breathing for fish that carry mouth / gill anatomy (userData.moA). Until now nothing drove gape / oper / throat in a normal tank (only the ?scene=mouth1 review page did).
// Flag `?breathe=1` (or __breatheSet(true)), DEFAULT OFF. Off = mouthDraw reads the pose fields exactly as before (parity test: test/breathDrive.test.ts). On = the buccal-opercular pump is mixed in with MAX(), so any
// real pose input (strike, threat, a review page) always wins over the idle pump.
// Numbers are ESTIMATED PARAMETERS carried over from the MG1 spike and the MG3 review mix Nathan saw ("animation better than expected"); research/programs/requests/RR-AX-1.md asks for measured ones.
// Waveform: the mouth opens first (suction) while the throat swells, the cover opens a quarter cycle later (the two-pump order); rate 1.9 Hz x (60 mm / L)^0.25 clamped 0.7-2.0, Q10 2 around 25 C.
export const BREATHE = { on: false, tempC: 25, now: () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000 };
if (typeof location !== 'undefined') BREATHE.on = new URLSearchParams(location.search).get('breathe') === '1';
if (typeof window !== 'undefined') { const W = window as unknown as { __breatheSet?: (on: boolean) => void; __breatheT?: (s: number | null) => void }; W.__breatheSet = on => { BREATHE.on = on; }; W.__breatheT = s => { BREATHE.now = s == null ? () => performance.now() / 1000 : () => s; }; } // __breatheT(seconds) freezes the clock (stills); null releases it

let seq = 0;
/** Writes the idle-pump channels (gape, oper, throat) for one fish into out[0..2]; stable per-fish phase kept on userData.brPh. */
export function breathChannels(ud: Record<string, unknown>, out: number[]) {
  let ph0 = ud.brPh as number | undefined;
  if (ph0 === undefined) { ph0 = ((++seq * 0.618034) % 1) * 6.2832; ud.brPh = ph0; }
  const L = Math.max(15, (ud.moTl as number | undefined) ?? 100), rest = ((ud.breath as number | undefined) ?? 0) > 0;
  const hz = Math.min(2, Math.max(0.7, 1.9 * Math.pow(60 / L, 0.25))) * Math.pow(2, (BREATHE.tempC - 25) / 10) * (rest ? 0.9 : 1);
  const ph = 6.2832 * hz * BREATHE.now() + ph0, a = rest ? 1.25 : 1;
  out[0] = 0.14 * a * (0.5 + 0.5 * Math.sin(ph)); out[1] = 0.3 * a * (0.5 + 0.5 * Math.sin(ph - 1.6)); out[2] = 0.25 * a * (0.5 + 0.5 * Math.sin(ph));
}
