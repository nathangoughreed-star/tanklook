// R244: gaits. A species names one of four ways of getting about (glider / cruiser / darter / hoverer); the gait supplies the defaults for the
// movement clock, the turn rate, the peak cruise speed and how easily the animal is startled. Numbers written in species.json override the gait.
// Real-world basis and the measured before / after: research/behavior/gait.md. Plain numbers, no three.js.
import type { ClockSpec } from './clock';
import type { SpeedSpec } from './speed';

export type GaitName = 'glider' | 'cruiser' | 'darter' | 'hoverer';
export interface Gait {
  /** peak cruise speed, body lengths per second (a burst peaks at this x 0.8..1.2; the time average is about half) */
  speedBL: number;
  clock: ClockSpec;
  /** R255: BL/s at a 60 mm body (speed.ts); max is derived from speedBL x the dart multiple unless the species writes it */
  speed: Omit<SpeedSpec, 'max'>;
  /** turn rate deg/s [during a burst, while gliding] */
  turn: [number, number];
  startle: {
    /** share of the tap / glass-tap radius that reaches this animal (1 = the full 380 mm) */
    radius: number;
    /** multiplies the chance that an animal inside the radius reacts */
    chance: number;
    /** how long a fright run lasts, seconds (the dart) */
    dartT: number;
    /** turn-rate multiplier during the dart (1 = the burst turn rate) */
    dartTurn: number;
    /** dart speed as a multiple of the cruise peak */
    dartSpeed: number;
    /** share of a bolting animal's neighbours that bolt with it (mind.escape.spread default) */
    spread: number;
  };
}
export const GAITS: Record<GaitName, Gait> = {
  // slow continuous glide: long soft bursts, long coasts that barely decay, slow turns, a startle that is a short hurry rather than a bolt
  glider: { speed: { hover: 0.1, cruise: 0.45, travel: 0.9 }, speedBL: 1.2, clock: { burst: [1.5, 3], glide: [2, 4.5], pause: [0.5, 2], ramp: 0.7, decay: 1.2, pulse: 0.4 }, turn: [65, 35], startle: { radius: 0.55, chance: 0.5, dartT: 1, dartTurn: 1, dartSpeed: 2.5, spread: 0.4 } },
  // steady swimmer with short coasts and ordinary turns
  cruiser: { speed: { hover: 0.15, cruise: 0.7, travel: 1.5 }, speedBL: 2.2, clock: { burst: [0.4, 1], glide: [0.7, 1.8], pause: [0.4, 1.4], ramp: 0.25 }, turn: [200, 80], startle: { radius: 0.8, chance: 0.8, dartT: 4, dartTurn: 1.5, dartSpeed: 2, spread: 0.5 } },
  // stop-and-go: short sharp bursts between stillnesses, quick turns, easily startled
  darter: { speed: { hover: 0.2, cruise: 1, travel: 2.2 }, speedBL: 3.5, clock: { burst: [0.2, 0.45], glide: [0.3, 0.8], pause: [0.2, 0.8], ramp: 0.1 }, turn: [320, 120], startle: { radius: 1, chance: 1.2, dartT: 5, dartTurn: 1.5, dartSpeed: 2.2, spread: 0.7 } },
  // mostly holds station with pulses of the pectoral fins, drifts slowly toward where it is going, a fast dart only when really startled
  hoverer: { speed: { hover: 0.08, cruise: 0.4, travel: 0.9 }, speedBL: 0.9, clock: { burst: [1.2, 2.6], glide: [1.8, 4], pause: [1, 3], ramp: 0.6, decay: 1.2, pulse: 0.45 }, turn: [80, 40], startle: { radius: 0.5, chance: 0.5, dartT: 1, dartTurn: 1.5, dartSpeed: 8, spread: 0.4 } },
};
