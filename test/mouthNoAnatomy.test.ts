// QA22 block 3: a fish with no registered mouth anatomy must not run the lip / gill cut (the shader cut runs when uMoY.w > 0; the
// default Vector4 has w = 1, so a fish with no anatomy used to draw a long pale line across its flank from all-zero landmarks).
import { describe, it, expect } from 'vitest';
import { MOUTH_U, mouthDraw } from '../src/render/mouth';

describe('mouth cut is off without anatomy', () => {
  it('the uniform starts with the cut off', () => {
    expect(MOUTH_U.uMoY.value.w).toBe(0);
  });
  it('a fish with anatomy switches it on, the next fish without anatomy switches it off again', () => {
    const a = new Float32Array(45); a[11] = 0.01; a[44] = 1;
    mouthDraw({ moA: a });
    expect(MOUTH_U.uMoY.value.w).toBeCloseTo(0.01);
    mouthDraw({});
    expect(MOUTH_U.uMoY.value.w).toBe(0);
  });
});
