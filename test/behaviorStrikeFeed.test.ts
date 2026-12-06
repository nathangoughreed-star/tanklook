// BV1: the strike feed fires one AX1 strike per forage bite (rising edge of the pose mouth channel), rate-limited; slow mouth working never fires; flag off writes nothing.
import { describe, it, expect } from 'vitest';
import { feedStrike, MIN_GAP } from '../src/behavior/strikeFeed';
import { newBite, sampleBite, biteDur } from '../src/behavior/peckClip';
import { STRIKE } from '../src/render/strikeDrive';

function rnd() { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

describe('strikeFeed', () => {
  it('flag defaults off (roam never calls the feed)', () => { expect(STRIKE.on).toBe(false); });

  it('one strike per peck bite, over a bout of bites', () => {
    const r = rnd(), ud: Record<string, unknown> = {}; let t = 0, bites = 0, fired = 0; const dt = 1 / 60;
    for (let b = 0; b < 8; b++) {
      const bite = newBite(r, 40), D = biteDur(bite); bites++;
      for (let u = 0; u < D; u += dt) { t += dt; if (feedStrike(ud, sampleBite(u, bite).mouth, t)) fired++; }
      for (let u = 0; u < bite.pause; u += dt) { t += dt; if (feedStrike(ud, 0, t)) fired++; }
    }
    expect(fired).toBe(bites);
  });

  it('a slow mouth-working channel (graze breath) never fires', () => {
    const ud: Record<string, unknown> = {}; let m = 0, n = 0; for (let i = 0; i < 600; i++) { m += ((i % 120 < 60 ? 0.8 : 0) - m) * 0.03; if (feedStrike(ud, m, i / 60)) n++; }
    expect(n).toBe(0);
  });

  it('rate limit: two edges inside MIN_GAP fire once', () => {
    const ud: Record<string, unknown> = {}; expect(feedStrike(ud, 0, 1)).toBe(false);
    expect(feedStrike(ud, 0.5, 1.01)).toBe(true); feedStrike(ud, 0, 1.02); expect(feedStrike(ud, 0.5, 1.02 + MIN_GAP / 2)).toBe(false);
    feedStrike(ud, 0, 1.3); expect(feedStrike(ud, 0.5, 1.3 + MIN_GAP + 0.01)).toBe(true);
  });
});
