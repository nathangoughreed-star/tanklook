import { describe, expect, it } from 'vitest';
import { canCopy, hostHasWidth, MAX_FRAME_FAILS, retryFrame } from '../src/render/hostSize';

describe('hostSize', () => {
  it('a host with no width is not drawn into', () => {
    expect(hostHasWidth(0)).toBe(false);
    expect(hostHasWidth(-1)).toBe(false);
    expect(hostHasWidth(NaN)).toBe(false);
    expect(hostHasWidth(986)).toBe(true);
  });
  it('an empty canvas cannot be copied', () => {
    expect(canCopy({ width: 0, height: 60 })).toBe(false);
    expect(canCopy({ width: 986, height: 0 })).toBe(false);
    expect(canCopy({ width: 986, height: 802 })).toBe(true);
  });
  it('a failing frame is retried a few times, then the loop rests (no endless rebuild)', () => {
    expect(retryFrame(1)).toBe(true); expect(retryFrame(MAX_FRAME_FAILS - 1)).toBe(true);
    expect(retryFrame(MAX_FRAME_FAILS)).toBe(false); expect(retryFrame(MAX_FRAME_FAILS + 5)).toBe(false);
  });
});
