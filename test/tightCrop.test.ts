import { describe, it, expect } from 'vitest';
import { alphaBox, paddedBox } from '../src/shell/tightCrop';

const px = (w: number, h: number, on: [number, number][]) => { const d = new Uint8ClampedArray(w * h * 4); for (const [x, y] of on) d[(y * w + x) * 4 + 3] = 255; return d; };

describe('R396 tight card crop', () => {
  it('finds the visible-pixel box (end-exclusive)', () => {
    expect(alphaBox(px(10, 8, [[2, 1], [6, 5]]), 10, 8)).toEqual({ x0: 2, y0: 1, x1: 7, y1: 6 });
  });
  it('ignores faint haze and returns null for an empty picture', () => {
    const d = px(4, 4, []); d[3] = 3;
    expect(alphaBox(d, 4, 4)).toBeNull();
  });
  it('pads by a small margin and stays inside the picture', () => {
    const b = paddedBox({ x0: 0, y0: 40, x1: 100, y1: 60 }, 100, 100);
    expect(b.x0).toBe(0); expect(b.x1).toBe(100); expect(b.y0).toBe(37); expect(b.y1).toBe(63);
  });
});

// R396 fix: the card picture is pinned to its 84px frame (absolute + inset), so contain fits a tall picture inside it
// @ts-expect-error node only (no node types in this project)
const fs = await import('node:fs');
describe('card picture frame CSS', () => {
  it('pins the picture to the frame instead of letting an auto grid row grow it', () => {
    const css = fs.readFileSync('src/shell/shell.css', 'utf8') as string;
    const rule = css.split('\n').find((l: string) => l.includes('.wsbody .ptile .tart img'))!;
    expect(rule).toMatch(/position:\s*absolute/); expect(rule).toMatch(/inset:\s*0/); expect(rule).toMatch(/object-fit:\s*contain/);
  });
});
