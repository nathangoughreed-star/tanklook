// EV3 (R224): saltwater credible. Plants list in saltwater, discover looks that fit the water, the size line that contradicted itself, corals in Animals and the coral light advisory.
import { describe, expect, it } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { IN } from '../src/scene/physics';
import { emptyBrief } from '../src/ui/setupBrief';
import { clearPairCache } from '../src/scene/pairGen';
import { createInline } from '../src/ui/discover/logic';
import { getSpecies } from '../src/data/species';
import { libraryView } from '../src/shell/logic/scape';
import { plantPick } from '../src/shell/logic/plantcards';
import { coralCards } from '../src/shell/logic/corals';
import { fmtOf } from '../src/ui/stockSummary';
import { sameInPrint, type Measured } from '../src/scene/tankMin';
import { verdictOf } from '../src/scene/verdict';
import { bareSetup } from '../src/scene/defaults';
import { coralLightIssues } from '../src/scene/lightcheck';
import type { TankSetup } from '../src/scene/types';

const salt = (on: boolean): TankSetup => {
  const t = structuredClone(defaultSetup());
  t.tank = { ...t.tank, L: 36 * IN, D: 18 * IN, H: 16 * IN }; t.water.on = true; t.water.level = 0.9; t.water.salt = on; t.lid = 'glass';
  regenerate(t, 'all', 1); return ensureUids(t);
};

describe('EV3 item 2: no freshwater plants in saltwater', () => {
  it('the Plants library offers macroalgae and nothing freshwater in a saltwater tank', () => {
    const rows = libraryView(salt(true), 'plants', '').rows, ids = rows.flatMap(r => r.chips.map(c => c.id));
    expect(rows.some(r => r.kind === 'plant' || r.kind === 'artificial')).toBe(false);
    expect(ids).toEqual(['macroalgae']);
  });
  it('the plant cards do not list dwarf sagittaria or the carpet patch in saltwater, and still do in freshwater', () => {
    const ids = (s: TankSetup) => plantPick(s, '', 'in', null).groups.flatMap(g => g.cards.map(c => c.id));
    expect(ids(salt(true))).not.toContain('sagittaria'); expect(ids(salt(true))).not.toContain('carpet');
    expect(ids(salt(false))).toContain('sagittaria');
  });
});

describe('EV3 item 3: Discover never puts freshwater stock in a saltwater tank', () => {
  it('every Whole tank candidate over a saltwater tank is saltwater stock with no freshwater plants', () => {
    clearPairCache();
    const s = new Store({ ...defaultScene(), tanks: [salt(true)] });
    s.update(x => { x.tanks[0].water.level = 0.85; });
    const c = createInline(s, { brief: () => emptyBrief(), show: () => {}, opts: { budgetMs: 30000, now: 1e12 } });
    c.setPreset('explore');
    let seen = 0;
    for (let i = 0; i < 3; i++) {
      const r = c.run('regen'); if (!r.ok) continue; seen++;
      const a = r.preview.after;
      expect(a.fish.every(f => getSpecies(f.species)?.salt), r.preview.title).toBe(true);
      expect(a.items.some(i => i.kind === 'plant'), r.preview.title).toBe(false);
    }
    expect(seen).toBeGreaterThan(0);
  }, 120000);
});

describe('EV3 item 4: the size line never contradicts itself', () => {
  const f = fmtOf('in'), m = (need: number, have: number): Measured => ({ pct: 100 * need / have, limiting: 'length', need, have, mark: 'derived (est)', site: 'Bulk Reef Supply', states: '' });
  it('a need and a tank that print the same are not "below the recommended size"', () => {
    expect(sameInPrint(m(24 * 25.4, 24 * 25.4 - 1), f)).toBe(true);
    expect(sameInPrint(m(24 * 25.4, 23.9 * 25.4), f)).toBe(true);   // the live case: Bulk Reef Supply 24 in, a 20 gal high measuring 23.9 in
    expect(sameInPrint(m(24 * 25.4, 24 * 25.4), f)).toBe(true);
  });
  it('a real shortfall still prints', () => {
    expect(sameInPrint(m(30 * 25.4, 24 * 25.4), f)).toBe(false);
    expect(sameInPrint({ ...m(75, 60), limiting: 'water' }, f)).toBe(false);
  });
});

describe('EV3 item 1: corals in the saltwater Corals tab (not Animals)', () => {
  it('a saltwater tank offers corals with care, light and height; a freshwater tank offers none', () => {
    const cards = coralCards(salt(true), '', 'in');
    expect(cards.length).toBeGreaterThanOrEqual(9);
    expect(cards.map(c => c.id)).not.toContain('anemone'); expect(cards.at(-1)!.id).toBe('macroalgae');
    for (const c of cards) { expect(c.care, c.id).toMatch(/Beginner|Intermediate|Expert/); expect(c.light, c.id).toMatch(/PAR/); expect(c.place, c.id).not.toBe(''); }
    expect(cards.find(c => c.id === 'acropora')!.high).toBe(true);
    expect(cards.find(c => c.id === 'mushroom')!.care).toBe('Beginner');
    expect(coralCards(salt(false), '', 'in')).toEqual([]);
    expect(coralCards(salt(true), 'zoanthid', 'in').map(c => c.id)).toEqual(['zoanthid']);
  });
  it('the verdict names a coral that wants strong light on a light that is not set or too weak', () => {
    const t = salt(true); t.fish = []; t.items = t.items.filter(i => i.kind !== 'coral');
    t.items.push({ id: 900, kind: 'coral', variant: 'acropora', seed: 1, x: t.tank.L / 2, depth: t.tank.D / 2, lift: 0, yaw: 0, pitch: 0, tilt: 0, size: 160 } as never);
    const v = verdictOf(t, emptyBrief());
    expect(v.advisories.some(a => /Branching coral/.test(a.text) && /light/.test(a.text))).toBe(true);
  });
  it('a bubble-tip anemone (a stocked animal) on a weak light is named as too dim; a reef light is not', () => {
    const mk = (watts: number): TankSetup => {
      const t = salt(true); t.items = t.items.filter(i => i.kind !== 'coral'); t.fish = [{ id: 1, species: 'bta', x: t.tank.L / 2, y: 0, depth: t.tank.D / 2, yaw: 0, pitch: 0, roll: 0, bend: 0, surface: 'floor' } as never];
      t.light = { ...bareSetup().light, type: 'led', tech: 'led-reef', count: 1, watts }; return t;
    };
    const weak = coralLightIssues(mk(8)), strong = coralLightIssues(mk(400));
    expect(weak.issues.map(i => i.label)).toContain('Bubble-tip anemone'); expect(weak.issues[0].short).toBe('too dim');
    expect(strong.issues.find(i => i.label === 'Bubble-tip anemone' && i.short === 'too dim')).toBeUndefined();
    expect(verdictOf(mk(8), emptyBrief()).advisories.some(a => a.id === 'light:coral' && /Bubble-tip anemone/.test(a.text))).toBe(true);
    expect(JSON.stringify(verdictOf(mk(8), emptyBrief()).advisories)).not.toBe(JSON.stringify(verdictOf(mk(400), emptyBrief()).advisories));
  });
});

describe('EV3: the Reef example passes its own lid check', () => {
  it('no gate about an open top for the lid-needing animals', async () => {
    const { parseScene } = await import('../src/scene/validate'), { default: raw } = await import('../src/examples/reef.json');
    const t = parseScene(JSON.stringify(raw)).scene.tanks[0];
    expect(t.lid).not.toBe('open');
    const v = verdictOf(ensureUids(structuredClone(t)), emptyBrief());
    expect([...v.gates, ...v.hard].filter(g => /lid|top is open/i.test(g.text))).toEqual([]);
  }, 60000);
});
