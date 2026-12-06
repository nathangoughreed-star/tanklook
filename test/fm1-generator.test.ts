// FM1 (R324) B-31: four generator correctness fixes (L1-R3): the dead no-answer branch and the reef run, catalogue-first in Explore, distance by type and model, catalogue tank sizes only.
import { describe, it, expect } from 'vitest';
import { ARCHETYPES } from '../src/scene/archetypes';
import { lookOrder } from '../src/scene/pairGen';
import { readQuickPrefs, applyQuickPrefs, emptyAnswers } from '../src/scene/quickPrefs';
import { emptyBrief } from '../src/scene/brief';
import { propose, distance, axesOf, PRODUCERS } from '../src/scene/discover';
import { nextCandidates } from '../src/scene/candidates';
import type { PairCache } from '../src/scene/pairGen';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { TANK_MODELS, tankFromModel } from '../src/data/tanks';
import { defaultSetup } from '../src/scene/defaults';
import { IN } from '../src/scene/physics';
import type { TankSetup } from '../src/scene/types';
import type { DiscoveryProposal } from '../src/scene/discover';

const kindOf = (id: string) => { const a = ARCHETYPES.find(x => x.id === id)!; return a.env === 'terrarium' ? 'terrarium' : a.env === 'paludarium' ? 'vivarium' : a.water === 'saltwater' ? 'saltwater' : 'freshwater'; };
const live = readQuickPrefs(applyQuickPrefs(emptyBrief(), emptyAnswers()));   // the live path: prefs are always set, with no card answered

describe('B-31 the no-answer look order', () => {
  for (const [name, ctx] of [['no prefs (a unit call)', { w: {} }], ['prefs set, no card answered (the live path)', { w: {}, prefs: live }]] as const) {
    it(`${name}: the castle (or the themed scene) is among the first three freshwater looks; no three looks in a row share a world through the first 12`, () => {
      const ids = lookOrder(ctx as never, 'unsure', 'first').map(a => a.id);
      const fw = ids.filter(id => kindOf(id) === 'freshwater').slice(0, 3);
      expect(fw.some(id => id === 'castle-coloured-gravel' || id === 'themed-scene'), fw.join()).toBe(true);
      const k = ids.slice(0, 12).map(kindOf);
      for (let i = 2; i < k.length; i++) expect(!(k[i] === k[i - 1] && k[i] === k[i - 2]), `${ids.slice(0, 12).join(' ')} at ${i + 1}`).toBe(true);
    });
  }
  it('the set of looks is unchanged (only the order moves)', () => {
    const a = lookOrder({ w: {} } as never, 'unsure', 'first').map(x => x.id), b = lookOrder({ w: {} } as never, 'unsure', 'fresh').map(x => x.id);
    expect([...a].sort()).toEqual([...b].sort());
  });
});

const one = (): TankSetup => { const k = Object.keys(SCENES)[0], sc = parseScene(JSON.parse(SCENES[k])).scene; return sc.tanks[sc.active]; };

describe('B-31 Explore leads with a catalogue look', () => {
  it('the first Explore result on a stocked project with no answers is a catalogue look, not a variation of the project', () => {
    const T = one(); expect(T.fish.length).toBeGreaterThan(0);
    const cache = { sig: '' } as PairCache;
    const r = nextCandidates({ tank: T, rev: 1 }, emptyBrief(), { objective: 'explore', n: 1, breadth: 0.5 }, { now: 1e12, cache });
    expect(r.ok).toBe(true); if (!r.ok) return;
    const got = cache.pend.find(p => p.rec.key === r.candidates[0].key);
    expect(got?.source).toBe('explore');
  }, 120000);
});

describe('B-31 distance by type and model', () => {
  const base = (tech: string, stocking: string): DiscoveryProposal => ({ axes: { style: 'planted', sizeClass: 'small', stocking, tech }, source: `src ${Math.random()}` } as never);
  it('two variants that differ only in stocking bucket are exactly 1 apart, whatever their source strings', () => expect(distance(base('led||', 'light'), base('led||', 'busy'))).toBe(1));
  it('identical axes are 0 apart (the "nothing different left" stop can now fire)', () => expect(distance(base('led||', 'light'), base('led||', 'light'))).toBe(0));
  it('the tech axis reads the light and the equipment chosen, not the length of their JSON', () => {
    const a = structuredClone(one()), b = structuredClone(one());
    expect(axesOf(a).tech).toBe(axesOf(b).tech);
    b.light = { ...b.light, type: b.light.type === 'led' ? 'fluorescent' : 'led' } as never;
    expect(axesOf(a).tech).not.toBe(axesOf(b).tech);
  });
});

describe('B-31 tank candidates are catalogue sizes only', () => {
  it('0 of 100+ tank candidates have dimensions that match no catalogue model, and each stands on that model', () => {
    const scenes: TankSetup[] = [...Object.keys(SCENES).map(k => { const sc = parseScene(JSON.parse(SCENES[k])).scene; return sc.tanks[sc.active]; })];
    for (const [w, d, h] of [[24, 12, 16], [36, 18, 16], [30, 12, 12], [48, 18, 20], [20, 10, 12], [55, 20, 22], [18, 18, 20], [60, 24, 24], [40, 16, 16], [32, 14, 18], [28, 14, 16], [22, 11, 14], [44, 16, 18], [65, 24, 24], [26, 12, 15], [38, 15, 17], [50, 20, 20], [34, 16, 18], [42, 18, 18], [29, 13, 15]]) { const t = structuredClone(defaultSetup()); t.tank = { ...t.tank, L: w * IN, D: d * IN, H: h * IN }; t.water.on = true; scenes.push(t); }
    const tank = PRODUCERS.find(p => p.id === 'tank')!;
    let made = 0, off = 0;
    for (const S of scenes) for (let k = 0; k < 4; k++) {
      const w = structuredClone(S); tank.run(w, k, 1);
      if (!w.product || w.product.model === S.product?.model) continue;   // no other catalogue size to move to
      made++;
      const m = TANK_MODELS.find(x => x.id === w.product!.model), T = m && tankFromModel(m);
      if (!m || !T || Math.abs(T.L - w.tank.L) > 1 || Math.abs(T.D - w.tank.D) > 1 || Math.abs(T.H - w.tank.H) > 1) off++;
    }
    expect(made).toBeGreaterThanOrEqual(100);
    expect(off).toBe(0);
  });
  it('proposals through propose() carry the model with the dimensions', () => {
    const d = propose(one(), emptyBrief(), { scope: ['tank'], objective: 'explore' } as never, 4, { variants: 4 });
    for (const p of d.proposals) if (p.delta.set?.tank) expect(p.delta.set.product?.model, p.source).toBeTruthy();
  });
});
