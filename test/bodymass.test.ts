// Body mass data (lane SE). The mass of every species is FishBase length-weight (a * (L/10)^b grams, L in mm), with the
// loft's volume as a cross-check (scripts/body-mass.mjs flags outliers). `GEN_BODYVOLUME=1 npx vitest run test/bodymass.test.ts`
// rewrites src/data/bodyvolume.json after a body plan changes; otherwise the stored volumes are checked against the models.
// R267 C2: the old procedural plans of 81 fish are deleted (build B is the only model). Their stored volumes stay as recorded facts (the cross-checks
// below read them); only a species that still has a plan is checked against it, and regenerating keeps the recorded volumes of the deleted ones.
import { describe, expect, it } from 'vitest';
import { PLANS } from '../src/art/fishgen';
import { SPECIES } from '../src/data/species';
import STORED from '../src/data/bodyvolume.json';
import { unitVolume } from '../scripts/body-volume';

const now = Object.fromEntries(SPECIES.filter(s => PLANS[s.art]).map(s => [s.id, +(unitVolume(PLANS[s.art]) * s.tl ** 3 / 1000).toFixed(3)]));

describe('body mass data', () => {
  if ((globalThis as any).process?.env.GEN_BODYVOLUME) {
    it('recorded', async () => {
      // @ts-expect-error node only (no node types in this project)
      const fs = await import('node:fs');
      fs.writeFileSync(new URL('../src/data/bodyvolume.json', import.meta.url), JSON.stringify({ ...STORED, ...now }, null, 1) + '\n');
    });
    return;
  }
  it('stored model volumes (cm3 at the species length) match the body plans', () => {
    const stored = STORED as Record<string, number>;
    for (const id in now) expect(stored[id], `${id} has a stored volume`).toBeDefined();
    for (const id in now) expect(Math.abs(stored[id] / now[id] - 1), id).toBeLessThan(0.01);
  });
});

// R319 (B-17, 2026-12-06): the condition-factor check the audit asked for (L2 D2), and the four rows it fixed.
import MASS from '../src/data/bodymass.json';
type Row = { a: number; b: number; src: string; note?: string };
const rows = (MASS as unknown as { species: Record<string, Row> }).species;
const massOf = (s: { id: string; tl: number }) => rows[s.id].a * (s.tl / 10) ** rows[s.id].b;
describe('B-17 condition factor and the corrected body-mass rows', () => {
  it('no fish is outside 0.5x to 2x of its genus median condition factor (mass over length cubed) without a note', () => {
    const byGenus = new Map<string, { id: string; k: number }[]>();
    for (const s of SPECIES) { if (!rows[s.id] || !s.sci) continue; const g = s.sci.split(' ')[0], l = byGenus.get(g) ?? []; byGenus.set(g, l); l.push({ id: s.id, k: massOf(s) / (s.tl / 10) ** 3 }); }
    const bad: string[] = [];
    for (const [g, l] of byGenus) if (l.length >= 3) for (const x of l) {
      const others = l.filter(y => y.id !== x.id).map(y => y.k).sort((p, q) => p - q), med = others.length % 2 ? others[(others.length - 1) / 2] : (others[others.length / 2 - 1] + others[others.length / 2]) / 2, r = x.k / med;
      if ((r < 0.5 || r > 2) && !rows[x.id].note) bad.push(`${g} ${x.id}: ${r.toFixed(2)}x the genus median`);
    }
    expect(bad).toEqual([]);
  });
  it('demasoni, labeo and rummynose are within 1.3x of their 3D body mass; none is the elongated-class default any more', () => {
    const vol = STORED as Record<string, number>;
    for (const id of ['demasoni', 'labeo', 'rummynose']) {
      const s = SPECIES.find(x => x.id === id)!, r = massOf(s) / (vol[id] * 1.02);
      expect(r, id).toBeGreaterThan(1 / 1.3); expect(r, id).toBeLessThan(1.3);
    }
    for (const id of ['demasoni', 'labeo', 'rummynose', 'scarletbadis']) expect(rows[id].a === 0.00389 && rows[id].b === 3.12, id).toBe(false);
    const rn = SPECIES.find(x => x.id === 'rummynose')!, g = massOf(rn); expect(g).toBeGreaterThanOrEqual(0.75); expect(g).toBeLessThanOrEqual(1.0);
  });
});

import { spaceOf } from '../src/scene/stocking';
describe('B-17 the space factors were refit with the masses', () => {
  // each fish's own space load before R319: mass^0.45 x factor x tiny-fish discount, from the old rows (a 0.00389, b 3.12) and old factors
  const OLD: Record<string, number> = Object.fromEntries(Object.entries({ demasoni: [1.89, 0.8], labeo: [1.32, 1], rummynose: [1.47, 0.8], scarletbadis: [1.58, 0.8] }).map(([id, [f, tiny]]) => {
    const s = SPECIES.find(x => x.id === id)!; return [id, (0.00389 * (s.tl / 10) ** 3.12) ** 0.45 * f * tiny];
  }));
  it.each(['demasoni', 'labeo', 'rummynose', 'scarletbadis'])('%s: one fish takes the same room as before, within 10 %', id => {
    const s = SPECIES.find(x => x.id === id)!, r = spaceOf(s as never, s.tl) / OLD[id];
    expect(Math.abs(r - 1)).toBeLessThan(0.1);
  });
});
