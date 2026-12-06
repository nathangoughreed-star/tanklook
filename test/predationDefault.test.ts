// B-19 (R321): the default predation Caution is behind a flag and off by default.
import { afterEach, describe, expect, it } from 'vitest';
import { SPECIES, getSpecies } from '../src/data/species';
import { whysAnimal, defaultPreyRisk } from '../src/scene/animalfit';
import { PREDATOR_DIET, defaultPredationOn, setDefaultPredation } from '../src/data/predationDefault';
import { preyKnowledge } from '../src/data/care';

const sp = (id: string) => getSpecies(id)!;
const texts = (a: string, b: string) => whysAnimal(sp(a), Infinity, 3, [sp(b)]).map(w => w.text);
const ate = (a: string, b: string) => texts(a, b).some(t => /may eat it|may eat this one/.test(t) && /diet-based/.test(t));
afterEach(() => setDefaultPredation(false));

describe('B-19 default predation Caution', () => {
  it('is off by default and with the flag absent every pair is identical to before (parity over all same-water pairs)', () => {
    expect(defaultPredationOn()).toBe(false);
    const fam = (c: string) => (c.startsWith('sw') ? 'sw' : 'fw');
    let checked = 0;
    for (const a of SPECIES) for (const b of SPECIES) {
      if (a.id === b.id || fam(a.cat) !== fam(b.cat)) continue;
      expect(whysAnimal(a, Infinity, 3, [b]).some(w => /diet-based/.test(w.text)), `${a.id} + ${b.id}`).toBe(false);
      checked++;
    }
    expect(checked).toBeGreaterThan(10000);
  });
  it('with the flag on: arowana + neon and arowana + cherry shrimp give a Caution, from either side, and never a block', () => {
    setDefaultPredation(true);
    for (const o of ['neon', 'cherryshrimp']) {
      expect(ate('arowana', o), `arowana + ${o}`).toBe(true);
      expect(ate(o, 'arowana'), `${o} + arowana`).toBe(true);
      expect(whysAnimal(sp('arowana'), Infinity, 3, [sp(o)]).filter(w => /diet-based/.test(w.text)).every(w => w.concern)).toBe(true);
    }
  });
  it('with the flag on: common pleco + neon and yellow tang + chromis give none; a fish bigger than half the arowana is left alone', () => {
    setDefaultPredation(true);
    expect(ate('pleco', 'neon')).toBe(false);
    expect(ate('neon', 'pleco')).toBe(false);
    expect(ate('yellowtang', 'chromis')).toBe(false);
    expect(defaultPreyRisk(sp('arowana'), sp('arowana'))).toBeNull();
  });
  it('never touches a species that has a prey rule or a checked mark', () => {
    setDefaultPredation(true);
    for (const id of Object.keys(PREDATOR_DIET)) expect(preyKnowledge(id), id).toBe('unknown');
    for (const a of SPECIES) if (preyKnowledge(a.id) !== 'unknown') for (const b of SPECIES) expect(defaultPreyRisk(a, b), `${a.id}>${b.id}`).toBeNull();
  });
  it('size matters: a firemouth (about 5.7 in) is flagged against a neon, not against a fish half its own length', () => {
    setDefaultPredation(true);
    expect(defaultPreyRisk(sp('firemouth'), sp('neon'))).not.toBeNull();
    expect(defaultPreyRisk(sp('firemouth'), sp('jackdempsey'))).toBeNull();
  });
  it('a young predator has a young mouth: a 2 in arowana takes no adult neon', () => {
    setDefaultPredation(true);
    expect(defaultPreyRisk(sp('arowana'), sp('neon'), 50)).toBeNull();
  });
});
