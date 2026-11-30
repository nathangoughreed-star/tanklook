// R208 BH-S5 (clip swap, Nathan 2026-11-30): the display POSES as authored clips on BH-A1's player (clip.ts `playClip`). The brain (displays.ts) decides WHEN (a directive with a `disp` code);
// these clips decide HOW it looks: a flare is a fast snap up, a hold, a slow release; a quiver is a burst of shakes on an arched body, then a rest, then another burst.
// A clip plays forward to its hold point and stays there while the directive lasts; when the directive ends it plays on to the end (the release). Plain numbers, node-testable.
import { playClip, type Clip, type ClipBody } from './clip';

/** A display clip: `holdU` = where it waits while the display goes on; `gap` = for a repeating burst (quiver), seconds of rest between bursts. */
export type DispClip = Clip & { holdU: number; gap?: number };
const base = { fwd: 0, fwdU: [0, 0] as [number, number] };

/** Lateral / frontal display (gudgeon, krib): the dorsal and anal fins snap up with a quick flicker, the paired fins fan; held, then a slow release (0.8 s). */
export const FLARE_SHOW: DispClip = { ...base, dur: 1.6, holdU: 0.5,
  flare: [[0, 0], [0.06, 1], [0.18, 0.84], [0.3, 1], [0.5, 0.92], [1, 0]],
  fan: [[0, 0], [0.06, 1], [0.5, 1], [1, 0]] };
/** Courting colour-up pose (male leading or following): a softer flare, held longer. */
export const FLARE_COURT: DispClip = { ...base, dur: 2.2, holdU: 0.45,
  flare: [[0, 0], [0.12, 0.6], [0.3, 0.5], [0.45, 0.58], [1, 0]],
  fan: [[0, 0], [0.12, 1], [0.45, 1], [1, 0]] };
/** Pleco: the sail fin flares and the spines come out (the cheek spines have no art yet: the flare is what shows); a harder, longer hold. */
export const SPINES: DispClip = { ...base, dur: 2, holdU: 0.5,
  flare: [[0, 0], [0.05, 1], [0.5, 1], [1, 0]] };
/** Krib female: the arch with a burst of fast shakes (about 6 per second for 0.8 s), then the arch alone for a beat before the next burst. */
export const QUIVER: DispClip = { ...base, dur: 0.8, holdU: 1, gap: 0.45,
  bend: [[0, 0.1], [0.125, 0.17], [0.25, 0.03], [0.375, 0.17], [0.5, 0.03], [0.625, 0.17], [0.75, 0.06], [1, 0.1]],
  fan: [[0, 1]] };

/** The clip a directive's display code asks for: 1 lateral, 2 frontal (flare), 3 spines or shove (pleco: spines; others flare), 4 courting colour-up, 5 quiver and arch. */
export function clipFor(disp: number, spines = false): DispClip | null {
  if (disp === 5) return QUIVER;
  if (disp === 4) return FLARE_COURT;
  if (disp === 3 && spines) return SPINES;
  if (disp >= 1 && disp <= 3) return FLARE_SHOW;
  return null;
}

export interface DispPlayer { clip: DispClip | null; u: number; wait: number; body: ClipBody }
export const newPlayer = (): DispPlayer => ({ clip: null, u: 0, wait: 0, body: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, flare: 0, fan: 0, bend: 0 } });
export interface DispOut { flare: number; fan: number; bend: number | null }

/** Advance one fish's display player by dt for the clip its directive wants now (null = none). Returns the channels to write into the pose, or null when no clip is playing. */
export function stepDisplay(pl: DispPlayer, dt: number, want: DispClip | null, len: number): DispOut | null {
  if (want && want !== pl.clip) { pl.clip = want; pl.u = 0; pl.wait = 0; }       // a new display (or a different one): from the start
  const C = pl.clip;
  if (!C) return null;
  if (want) {
    if (pl.u < C.holdU) pl.u = playClip(pl.body, dt, C, pl.u, 0, len);
    else if (C.gap != null) { // repeating burst: rest, then again
      playClip(pl.body, dt, C, C.holdU, 0, len, true);
      if ((pl.wait += dt) >= C.gap) { pl.wait = 0; pl.u = 0; }
    } else playClip(pl.body, dt, C, pl.u, 0, len, true);                             // held at the top of the flare
  } else {
    pl.u = playClip(pl.body, dt, C, Math.max(pl.u, C.holdU), 0, len);               // the release, to the end
    if (pl.u >= 1) { pl.clip = null; pl.body.flare = 0; pl.body.fan = 0; pl.body.bend = 0; return null; }
  }
  return { flare: pl.body.flare ?? 0, fan: pl.body.fan ?? 0, bend: C.bend ? pl.body.bend ?? 0 : null };
}
