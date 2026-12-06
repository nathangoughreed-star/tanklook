// R322 B-34: speed-coupled tail beat for the LIVE sim (scene/swimSim.ts), behind a flag (default off; behavior/params.ts beatSpeedOn).
// Bainbridge (1958) / Bainbridge & Brown: U/L = 0.75 (f - 4/3), U in body lengths per second, f in Hz. Solved for f:  f = U/L / 0.75 + 4/3.
// The renderer beats at a nominal swHz(L) = clamp(2.6 (60/L)^0.35, 1.1, 3.4) Hz (render/swim.ts) at beat clock rate 1, so the pose's `beat` multiplier is f / swHz,
// clamped to a sane range (a lazy fish never freezes, a burst never strobes). Fish that swim on their fins or as eels are exempt (beat stays 1).
// (behavior/tailSim.ts:567 already scales its own beat 0.7-1.5x with speed; this is for the old sim that every non-pilot fish still runs.)
export const bainbridgeHz = (bodyLengthsPerSec: number): number => Math.max(0, bodyLengthsPerSec) / 0.75 + 4 / 3;
export const nominalHz = (lenMm: number): number => Math.min(3.4, Math.max(1.1, 2.6 * Math.pow(60 / lenMm, 0.35)));
export const BEAT_MIN = 0.6, BEAT_MAX = 2.0;
export const beatRate = (bodyLengthsPerSec: number, lenMm: number): number => Math.min(BEAT_MAX, Math.max(BEAT_MIN, bainbridgeHz(bodyLengthsPerSec) / nominalHz(lenMm)));
/** Fin-driven (labyrinth, angel / discus, boxfish, puffers, hatchet, knifefish, bichir) and eel-shaped swimmers: the body wave or the fins make the thrust, not a caudal beat. */
export const BEAT_EXEMPT = new Set(['betta', 'gourami', 'dwarfgourami', 'honeygourami', 'sparklinggourami', 'croakinggourami', 'paradisefish', 'angel', 'flameangel', 'discus', 'agassizii', 'boxfish', 'peapuffer', 'greenspotpuffer', 'hatchet', 'clownknife', 'elephantnose', 'bichir', 'snowflakemoray', 'kuhli', 'seahorse', 'lawnmowerblenny']);
