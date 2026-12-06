// R322 B-34: speed-coupled tail beat in the live sim (scene/beatSpeed.ts), flag default off. Parity: the flag changes `pose.beat` only, never a position or a pose angle.
import { describe, expect, it } from 'vitest';
import { bainbridgeHz, beatRate, BEAT_EXEMPT, BEAT_MAX, BEAT_MIN, nominalHz } from '../src/scene/beatSpeed';
import { makeSwimSim as real } from '../src/scene/swimSim';
import { cast, field } from './swimCast';

describe('Bainbridge beat', () => {
  it('solves U/L = 0.75 (f - 4/3) for f', () => {
    expect(bainbridgeHz(0)).toBeCloseTo(4 / 3, 9); expect(bainbridgeHz(3)).toBeCloseTo(4 + 4 / 3, 9);
    for (const f of [2, 4, 7]) expect(bainbridgeHz(0.75 * (f - 4 / 3))).toBeCloseTo(f, 9);
  });
  it('the multiplier is clamped and rises with speed', () => {
    expect(beatRate(0, 60)).toBeGreaterThanOrEqual(BEAT_MIN); expect(beatRate(50, 60)).toBe(BEAT_MAX);
    expect(beatRate(2, 60)).toBeGreaterThan(beatRate(0.5, 60));
    expect(beatRate(1, 60)).toBeCloseTo((1 / 0.75 + 4 / 3) / nominalHz(60), 6);
  });
  it('fin-driven and eel-shaped species are exempt', () => { for (const k of ['betta', 'angel', 'kuhli', 'snowflakemoray', 'clownknife']) expect(BEAT_EXEMPT.has(k)).toBe(true); expect(BEAT_EXEMPT.has('neon')).toBe(false); });
});
describe('flag parity', () => {
  it('on vs off: same motion, only pose.beat differs (and only for non-exempt fish while swimming)', () => {
    const fish = cast(), a = real(fish, field, 11), b = real(fish, field, 11, { beatSpeed: true }); a.setEvents(false); b.setEvents(false);
    let differs = 0, frames = 0, exemptDiff = 0;
    for (let s = 0; s < 3000; s++) {
      a.step(1 / 30); b.step(1 / 30);
      for (const f of fish) {
        const p = a.pose(f.id)!, q = b.pose(f.id)!, { beat: pb, ...pr } = p, { beat: qb, ...qr } = q;
        expect(qr).toEqual(pr); frames++;
        if ((pb ?? 1) !== (qb ?? 1)) { differs++; if (BEAT_EXEMPT.has(f.kind ?? '')) exemptDiff++; }
      }
    }
    expect(exemptDiff).toBe(0); expect(differs).toBeGreaterThan(frames * 0.05);
  });
  it('off is the default: no opts equals beatSpeed false', () => {
    const fish = cast(), a = real(fish, field, 5), b = real(fish, field, 5, { beatSpeed: false }); a.setEvents(false); b.setEvents(false);
    for (let s = 0; s < 600; s++) { a.step(1 / 30); b.step(1 / 30); }
    for (const f of fish) expect(b.pose(f.id)).toEqual(a.pose(f.id));
  });
});
