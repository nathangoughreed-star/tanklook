// Invert gate (IV1, research/invert-model-method.md "Gates"): every snail spec in src/art/snails.ts is backed by photos
// and sane. Plain-text checks only (no WebGL): a Commons photo reference in the spec's comment, shell colours dark->light,
// numbers inside the generator's working range. Run by `npm test`; not a look check (Nathan judges that).
// @ts-expect-error node only (no node types in this project)
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHELL3D, SNAILS } from '../src/art/snails';

const src = readFileSync('src/art/snails.ts', 'utf8');
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
// species that must cite 2+ photos (the rebuilt ones; the older marine entries are on the to-do list in the method note)
const CITED = ['nerite', 'mystery', 'ramshorn', 'trumpet', 'trochus'];

describe('snail specs', () => {
  for (const k of Object.keys(SNAILS)) {
    const s = SHELL3D[k as keyof typeof SHELL3D], sp = SNAILS[k];
    it(`${k}: shell colours run dark to light, foot colours set`, () => {
      expect(lum(sp.shell[0])).toBeLessThan(lum(sp.shell[1]));
      expect(lum(sp.shell[1])).toBeLessThan(lum(sp.shell[2]));
      expect(sp.foot.every(c => /^#[0-9a-f]{6}$/i.test(c))).toBe(true);
    });
    it(`${k}: generator numbers in range`, () => {
      expect(s.turns).toBeGreaterThan(1); expect(s.turns).toBeLessThan(12);
      expect(s.grow).toBeGreaterThanOrEqual(1.2); expect(s.size).toBeLessThanOrEqual(0.9); expect(s.tall).toBeLessThanOrEqual(0.9);
      expect(s.foot).toBeLessThan(s.footEnd ?? 0.97);
    });
  }
  for (const k of CITED) it(`${k}: spec comment cites 2+ Commons photos`, () => {
    const at = src.indexOf(`  ${k}: { kind: '${k}'`), block = src.slice(Math.max(0, at - 700), at);
    const cites = (block.split('\n').reverse().join('\n').match(/'[^']+\.(jpe?g|png)'|Trochus_\w+|Photos? /gi) ?? []).length;
    expect(cites).toBeGreaterThanOrEqual(2);
  });
});
