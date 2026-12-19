import { afterEach, describe, expect, it } from 'vitest';
import { REEF1, reefShape } from '../src/render/coral3d';
import { defaultScene } from '../src/scene/defaults';
import { LIBRARY, itemDims, makeItem, starterItems, stoneDims } from '../src/scene/items';
import { defaultSetup } from '../src/scene/defaults';
import { LAYOUT_IDS } from '../src/scene/validate';
import { parseScene } from '../src/scene/validate';

const REEF = ['liverock', 'acropora', 'montipora', 'mushroom', 'leather', 'acrofine', 'zoanthid', 'hammer', 'torch', 'anemone', 'montiplate', 'seafan', 'macroalgae'];

describe('live rock and corals (lane E, 2026-10-14)', () => {
  it('are library variants offered in salt tanks only; corals are their own kind, live rock a stone', () => {
    for (const v of REEF) expect(LIBRARY[v].salt).toBe(true);
    expect(LIBRARY.liverock.kind).toBe('stone');
    for (const v of REEF.slice(1)) expect(LIBRARY[v].kind).toBe('coral');
    expect(Object.entries(LIBRARY).filter(([, v]) => v.salt).map(([k]) => k).sort()).toEqual([...REEF].sort());
  });
  it('survive a save and load unchanged', () => {
    const s = defaultScene(), T = s.tanks[0].tank;
    s.tanks[0].water.salt = true;
    // (the anemone is a stocked animal now: a saved anemone item becomes the animal on load, test/sessile.test.ts)
    s.tanks[0].items = REEF.filter(v => v !== 'anemone').map((v, i) => makeItem(T, v, i + 1, 100 + i, T.L * (0.15 + 0.17 * i), T.D / 2, { lift: i * 10 }));
    s.tanks[0].items.forEach(it => { it.uid = `i${it.id}`; }); // (v10: items carry a uid)
    const back = parseScene(JSON.parse(JSON.stringify(s)));
    expect(back.warnings).toEqual([]);
    expect(back.scene.tanks[0].items).toEqual(s.tanks[0].items);
  });
  it('shapes are deterministic, stand on y = 0, carry colour + grit, and are about their size wide', () => {
    for (const v of REEF) for (const seed of [1, 7, 12345]) {
      const size = LIBRARY[v].size, a = reefShape(v, seed, size), b = reefShape(v, seed, size), p = a.attributes.position;
      expect(Array.from(p.array as Float32Array)).toEqual(Array.from(b.attributes.position.array as Float32Array));
      for (const k of ['normal', 'color', 'aGrit']) expect(a.attributes[k]?.count).toBe(p.count);
      expect((p.array as Float32Array).every(Number.isFinite)).toBe(true);
      a.computeBoundingBox();
      const bb = a.boundingBox!, wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), [l, h] = itemDims({ kind: LIBRARY[v].kind, variant: v, seed, size });
      expect(bb.min.y).toBeCloseTo(0, 3);
      expect(wide).toBeGreaterThan(0.6 * l); expect(wide).toBeLessThan(1.35 * l);
      expect(bb.max.y).toBeGreaterThan(0.4 * h); expect(bb.max.y).toBeLessThan(2 * h);
    }
  }); // thirteen pieces x three seeds, each built twice and compared
});

describe('Reef starter set (lane I, 2026-10-14)', () => {
  it('is a layout: live rock islands with corals, deterministic, a new arrangement per Shuffle seed', () => {
    expect(LAYOUT_IDS).toContain('reef');
    const s = defaultSetup(); s.water.salt = true; s.tank = { ...s.tank, L: 610, H: 457, D: 457 };
    const sets = [1, 2, 3, 4].map(seed => { s.layout = { id: 'reef', seed }; return starterItems(s); });
    s.layout = { id: 'reef', seed: 1 };
    expect(starterItems(s)).toEqual(sets[0]);
    for (const items of sets) {
      expect(items.filter(i => i.variant === 'liverock').length).toBeGreaterThanOrEqual(4);
      expect(items.filter(i => i.kind === 'coral').length).toBeGreaterThanOrEqual(2);
      expect(items.every(i => LIBRARY[i.variant].salt)).toBe(true);           // reef pieces only: no plants, no wood
      expect(items.some(i => i.kind === 'coral' && i.lift > 20)).toBe(true);   // corals up on the rock
      for (const i of items.filter(i => i.kind === 'coral')) expect(i.lift + itemDims(i)[1]).toBeLessThanOrEqual(s.tank.H); // under the top
    }
    expect(new Set(sets.map(a => JSON.stringify(a))).size).toBe(4);
  });
});

// Pass 3 is the default since 2026-12-19 (Nathan's approval); ?reef1=0 = the old shapes. These tests set the switches
// themselves and put the default back afterwards.
const DEF = { ...REEF1 }, setReef = (on: boolean, v2: boolean, v3: boolean) => Object.assign(REEF1, { on, v2, v3 });
afterEach(() => { Object.assign(REEF1, DEF); });
it('R416: pass 3 is the default look', () => { expect(DEF).toEqual({ on: true, v2: true, v3: true }); });

describe('R416 photo-matched reef look (?reef1=1)', () => {
  const sig = (v: string) => { const g = reefShape(v, 7, 150), p = g.attributes.position.array, c = g.attributes.color.array; let a = 0; for (let i = 0; i < p.length; i += 97) a += p[i]; for (let i = 0; i < c.length; i += 89) a += c[i]; return [p.length, Math.round(a * 1000)]; };
  const R1 = ['liverock', 'acropora', 'montipora', 'mushroom', 'leather', 'zoanthid'];
  it('builds every piece with finite positions and colours in 0..1, and differs from the default look', () => {
    setReef(false, false, false); const off = R1.map(sig);
    REEF1.on = true;
    try {
      for (const v of R1) {
        const g = reefShape(v, 7, 150), p = g.attributes.position.array, c = g.attributes.color.array;
        expect(p.every(Number.isFinite), v).toBe(true);
        expect(c.every(x => x >= 0 && x <= 1.0001), v).toBe(true);
        g.computeBoundingBox(); expect(g.boundingBox!.min.y, v).toBeCloseTo(0, 3);
      }
      expect(R1.map(sig)).not.toEqual(off);
    } finally { REEF1.on = false; }
    expect(R1.map(sig)).toEqual(off); // flag off again: exactly the default shapes
  });
  it('pass 2 (?reef1=2) marks live rock for the per-pixel coralline pass (grit kind 16); pass 1 and off keep 13 and 3', () => {
    const kind = () => Math.round(reefShape('liverock', 7, 150).attributes.aGrit.getW(0));
    setReef(false, false, false); expect(kind()).toBe(3);
    REEF1.on = true; try { expect(kind()).toBe(13); REEF1.v2 = true; expect(kind()).toBe(16); } finally { REEF1.on = false; REEF1.v2 = false; }
  });
});

describe('R416 pass 3 rock forms (?reef1=3)', () => {
  it('keeps each live-rock piece in its footprint (length, height, width within 1 mm), builds every seed, off unchanged', () => {
    setReef(false, false, false); const off = [1, 2, 3, 4, 5, 6, 7, 8].map(sd => reefShape('liverock', sd, 160).attributes.position.count);
    REEF1.on = REEF1.v2 = REEF1.v3 = true;
    try {
      for (let sd = 1; sd <= 8; sd++) {
        const g = reefShape('liverock', sd, 160); g.computeBoundingBox(); const b = g.boundingBox!;
        const [l, h, w] = stoneDims('liverock', sd, 160);
        expect(b.max.x - b.min.x).toBeCloseTo(l, 0); expect(b.max.y - b.min.y).toBeCloseTo(h, 0); expect(b.max.z - b.min.z).toBeCloseTo(w, 0);
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
        expect(g.attributes.position.count).toBeLessThan(12000); // near the boulder's budget (detail-3 lumps)
      }
    } finally { REEF1.on = REEF1.v2 = REEF1.v3 = false; }
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(sd => reefShape('liverock', sd, 160).attributes.position.count)).toEqual(off);
  });
});
