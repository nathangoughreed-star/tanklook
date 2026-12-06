// B-12 follow-up (R314, 2026-12-06, found by the live check): the generator's own proposals for a plant-eater tank. Discover > Fill only the gaps (Fill Plants) and Whole tank
// drew "Dutch Garden" with ludwigia, red stem, rotala and crypts for goldfish. Every recipe scene (scene/recipes.ts recipeBase / stopScene) now goes through eaterSafe, so
// a tank with a plant-eater or uprooter is only proposed with anubias, Java fern and floaters (artificial plants are not live and stay as drawn).
import { describe, expect, it, beforeEach } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { IN } from '../src/scene/physics';
import { lockObject, lockRoster } from '../src/scene/locks';
import { emptyBrief } from '../src/ui/setupBrief';
import { clearPairCache } from '../src/scene/pairGen';
import { finishSetup, nextCandidates } from '../src/scene/candidates';
import { atRiskPlant } from '../src/data/plantEaters';
import type { Fish, TankSetup } from '../src/scene/types';

const B = emptyBrief();
const mk = (): TankSetup => { const t = structuredClone(defaultSetup()); t.tank = { ...t.tank, L: 48 * IN, D: 18 * IN, H: 18 * IN }; t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass'; t.layout = { ...t.layout, id: 'nature', seed: 7 }; regenerate(t, 'all', 1); return ensureUids(t); };
const fishOf = (sp: string, n: number, from = 301): Fish[] => Array.from({ length: n }, (_, i) => ({ id: from + i, species: sp, x: 200 + i * 30, y: 100, depth: 150, yaw: 0, pitch: 0, roll: 0, bend: 0, mood: 0, t: 0 }) as unknown as Fish);
const stocked = (sp: string, n: number): TankSetup => { const t = mk(); t.items = []; t.substrate.show = false; t.patches = []; t.fish = fishOf(sp, n); ensureUids(t); lockObject(t, 'tank'); lockRoster(t, sp, 'exact', n); return t; };
const rooted = (S: TankSetup) => S.items.filter(i => i.kind === 'plant' && atRiskPlant(i.variant)).map(i => i.variant);
beforeEach(() => clearPairCache());

describe('generator proposals for plant eaters', () => {
  it('Fill only the gaps for goldfish proposes no rooted live plant', () => {
    const r = finishSetup({ tank: stocked('goldfish', 2), rev: 1 }, B, { n: 3, breadth: 0.4 }, { now: 1e12, budgetMs: 30000 });
    expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.candidates.length).toBeGreaterThan(0);
    for (const c of r.candidates) expect(rooted(c.snapshot), c.key).toEqual([]);
  }, 120000);
  it('Whole tank (explore) with goldfish kept proposes no rooted live plant', () => {
    const t = stocked('goldfish', 2); t.items = structuredClone(mk().items); ensureUids(t);
    const r = nextCandidates({ tank: t, rev: 1 }, B, { objective: 'explore', n: 3, breadth: 0.5 }, { now: 1e12, budgetMs: 30000 });
    expect(r.ok).toBe(true); if (!r.ok) return;
    for (const c of r.candidates) expect(rooted(c.snapshot), c.key).toEqual([]);
  }, 120000);
  it('controls: with a dwarf crayfish or mystery snails kept, the proposals still draw rooted plants', () => {
    for (const [sp, n] of [['cpo', 1], ['mystery', 2]] as const) {
      const r = finishSetup({ tank: stocked(sp, n), rev: 1 }, B, { n: 3, breadth: 0.4 }, { now: 1e12, budgetMs: 30000 });
      expect(r.ok, sp).toBe(true); if (!r.ok) continue;
      expect(r.candidates.some(c => rooted(c.snapshot).length > 0), sp).toBe(true);
    }
  }, 180000);
});
