import { describe, expect, it } from 'vitest';
import { BRANDS } from '../src/data/substrateBrands';
import { defaultSetup } from '../src/scene/defaults';
import { plantFit, fitInputs, substrateOf, type SubstrateInput } from '../src/scene/plantfit';
import type { SubstrateType } from '../src/scene/types';

// B-13 (R314): every product reads as the substrate it is. Expected values are written out by id, not derived from the rule.
const EXPECT: Record<string, SubstrateInput> = {
  'sb-topfin-rainbow': 'gravel', 'sb-topfin-raspberry': 'gravel', 'sb-topfin-pink': 'gravel', 'sb-topfin-green': 'gravel', 'sb-topfin-bgp': 'gravel',
  'sb-topfin-mardigras': 'gravel', 'sb-glofish-pgb': 'gravel', 'sb-imagitarium-darkblue': 'gravel', 'sb-imagitarium-black': 'gravel',
  'sb-topfin-beach': 'gravel', 'sb-topfin-river': 'gravel', 'sb-pea-bagged': 'gravel',
  'sb-caribsea-peace-river': 'sand', 'sb-flourite-black-sand': 'soil', 'sb-quikrete-play-sand': 'sand', 'sb-black-diamond': 'sand',
  'sb-fluval-stratum': 'soil', 'sb-ecocomplete-black': 'soil', 'sb-ecocomplete-red': 'soil', 'sb-flourite-red': 'sand', 'sb-flourite-dark': 'sand',
  'sb-ada-amazonia': 'soil', 'sb-uns-controsoil': 'soil',
  'sb-aragalive-special': 'sand', 'sb-aragalive-natural': 'sand', 'sb-aragalive-fiji': 'sand', 'sb-caribsea-coral': 'gravel',
};
const on = (t: string) => { const s = defaultSetup(); s.substrate.type = t as SubstrateType; return s; };

describe('substrate identity (B-13)', () => {
  it('the table covers all 27 products', () => { expect(BRANDS.length).toBe(27); expect(Object.keys(EXPECT).sort()).toEqual(BRANDS.map(b => b.id as string).sort()); });
  it.each(Object.entries(EXPECT))('%s reads as %s', (id, want) => expect(substrateOf(on(id))).toBe(want));
  it('generic types are unchanged', () => {
    for (const [t, w] of [['gravel', 'gravel'], ['pea', 'gravel'], ['black', 'gravel'], ['aragonite', 'sand'], ['tsand', 'sand'], ['soil', 'soil'], ['layered', 'soil']] as const) expect(substrateOf(on(t)), t).toBe(w);
  });
  const carpet = (id: string, par: number) => { const s = on(id); s.layout.plantOpen = { co2: 'inject', liquid: true }; return plantFit('carpet', fitInputs(s, par)); };
  it('carpet on ADA Amazonia at 65 PAR with CO2 (and liquid ferts) thrives', () => expect(carpet('sb-ada-amazonia', 65).state).toBe('thrives'));
  it('carpet on pea gravel struggles', () => {
    for (const id of ['pea', 'sb-pea-bagged']) { const r = carpet(id, 65); expect(r.state, id).toBe('struggles'); expect(r.reasons.join()).toContain('fine'); }
  });
});
