// R208 BH-S2: the movement clock. Every pilot moves on one burst / glide / pause cycle instead of today's steady cruise with steering
// (the biggest "doesn't look real" cause in every ethogram): a burst is 1-3 tail beats at full speed, a glide lets the speed decay with the
// body still, a pause is stillness with the pectorals working. The dart is a burst with no glide and no wind-up (`explosive`).
// Plain numbers, no three.js.
export type Phase = 'burst' | 'glide' | 'pause';
/** R244: ramp = seconds a burst takes to reach full speed (default 0.1); decay = glide decay divisor (the speed falls to exp(-decay) of the burst's by the end of the glide; default 2.2); pulse = pectoral pulses per second while still (absent = fins fully fanned in a pause). */
export interface ClockSpec { burst: [number, number]; glide: [number, number]; pause: [number, number]; explosive?: boolean; ramp?: number; decay?: number; pulse?: number }
/** Pectoral fanning 0..1 as pulses: a fan of about 0.4 s every 1/rate seconds, a little fin movement in between. `ph` shifts one fish's pulses against another's. */
export function pulseFan(t: number, ph: number, rate: number): number {
  const s = (((t * rate + ph * 0.159) % 1) + 1) % 1, w = Math.min(0.9, 0.4 * rate);
  return s < w ? 0.1 + 0.8 * Math.sin(Math.PI * s / w) ** 2 : 0.1;
}
export interface ClockOut {
  phase: Phase;
  /** Speed as a share of this burst's peak, 0..1. */
  v: number;
  /** Tail-beat strength for the shader (1 = the usual beat, 0 = still body). */
  calm: number;
  /** Pectoral fanning 0..1 (only in a pause). */
  fan: number;
}

export class MoveClock {
  phase: Phase = 'pause';
  private t = 0;
  private dur = 0;
  private clk = 0;
  private ph = 0;
  /** Peak speed multiplier of the current burst (a little random each time). */
  peak = 1;
  /** R255: bursts started so far (speed.ts draws one peak per burst) */
  bursts = 0;
  readonly out: ClockOut = { phase: 'pause', v: 0, calm: 0, fan: 1 };
  constructor(private spec: ClockSpec, private rnd: () => number) { this.dur = this.draw(spec.pause); this.ph = rnd() * 6.28; }
  private draw(r: [number, number]) { return r[0] + (r[1] - r[0]) * this.rnd(); }
  private go(p: Phase) {
    this.phase = p; this.t = 0;
    this.dur = this.draw(p === 'burst' ? this.spec.burst : p === 'glide' ? this.spec.glide : this.spec.pause);
    if (p === 'burst') { this.peak = 0.8 + 0.4 * this.rnd(); this.bursts++; }
  }
  /** Force a pause now (arrival, rest). */
  still() { if (this.phase !== 'pause') this.go('pause'); }
  /** Start a burst now if paused (a fish that knows where it is going does not wait). */
  kick() { if (this.phase === 'pause') this.go('burst'); }
  step(dt: number): ClockOut {
    this.t += dt; this.clk += dt;
    if (this.t >= this.dur) {
      // the burst of a dart goes straight to the pause; otherwise burst -> glide -> pause -> burst
      if (this.phase === 'burst') this.go(this.spec.explosive && this.rnd() < 0.5 ? 'pause' : 'glide');
      else if (this.phase === 'glide') this.go('pause');
      else this.go('burst');
    }
    const o = this.out; o.phase = this.phase;
    if (this.phase === 'burst') { const k = this.spec.explosive ? 1 : Math.min(1, 0.35 + 0.65 * this.t / (this.spec.ramp ?? 0.1)); o.v = k; o.calm = this.spec.explosive && this.t < 0.12 ? 1.35 : 1; o.fan = 0; }
    else if (this.phase === 'glide') { o.v = Math.exp(-this.t / Math.max(0.1, this.dur / (this.spec.decay ?? 2.2))); o.calm = 0.06; o.fan = 0.3; }
    else { o.v = 0; o.calm = 0; o.fan = this.spec.pulse ? pulseFan(this.clk, this.ph, this.spec.pulse) : 1; }
    return o;
  }
}
