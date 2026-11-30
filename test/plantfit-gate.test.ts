import { describe, expect, it } from 'vitest';
import { NEEDS, RESPONSE, isLand } from '../src/scene/lightneeds';
import { gateFits, plantFit, type FitInputs } from '../src/scene/plantfit';

const base: FitInputs = { par: 30, co2: 'none', liquid: false, rootTabs: false, substrate: 'sand', tempF: 76 };
const w = (o: Partial<FitInputs>): FitInputs => ({ ...base, ...o });

describe('plant fit gate (PG1)', () => {
  it('has a response row for every aquatic library plant', () => {
    for (const [k, n] of Object.entries(NEEDS)) {
      if (isLand(n) || 'dosing' in n || (n as { note?: string }).note === 'succulent') continue;
      expect(RESPONSE[k], k).toBeTruthy();
    }
  });
  it('thrives: anubias at 25 PAR, nothing added', () => expect(plantFit('anubias', w({ par: 25 })).state).toBe('thrives'));
  it('plainer: sword dim but above its floor, with tabs', () => {
    const r = plantFit('sword', w({ par: 12, rootTabs: true })); expect(r.state).toBe('plainer'); expect(gateFits(r.state)).toBe(true);
  });
  it('plainer: HC carpet without CO2 stays sparse', () => {
    const r = plantFit('carpet', w({ par: 48, substrate: 'soil', liquid: true })); expect(r.state).toBe('plainer'); expect(r.fixes).toContain('open to CO2');
  });
  it('struggles: red stems without CO2; sword in gravel without tabs; carpet in coarse gravel; stems far too dim', () => {
    expect(plantFit('stemred', w({ par: 70, liquid: true, substrate: 'soil' })).state).toBe('struggles');
    expect(plantFit('sword', w({ par: 30, substrate: 'gravel' })).state).toBe('struggles');
    expect(plantFit('carpet', w({ par: 70, co2: 'inject', liquid: true, substrate: 'gravel' })).state).toBe('struggles');
    expect(plantFit('stem', w({ par: 5 })).state).toBe('struggles');
  });
  it('root tabs or aqua soil each satisfy a root feeder; liquid ferts do not', () => {
    expect(plantFit('sword', w({ substrate: 'gravel', rootTabs: true })).state).not.toBe('struggles');
    expect(plantFit('sword', w({ substrate: 'soil' })).state).not.toBe('struggles');
    expect(plantFit('sword', w({ substrate: 'gravel', liquid: true })).state).toBe('struggles');
  });
  it('liquid ferts and root tabs are separate: redroot needs liquid, tabs do nothing', () => {
    expect(plantFit('redroot', w({ rootTabs: true })).state).toBe('struggles');
    expect(plantFit('redroot', w({ liquid: true })).state).toBe('thrives');
  });
  it('algae: slow plants over 50 PAR with no CO2; CO2 clears it; floaters never', () => {
    expect(plantFit('anubias', w({ par: 60 })).state).toBe('algae');
    expect(plantFit('anubias', w({ par: 60, co2: 'inject' })).state).not.toBe('algae');
    expect(plantFit('frogbit', w({ par: 200, liquid: true })).state).toBe('thrives');
  });
  it('harmed: liquid carbon with vallisneria; hot water with marimo; injected CO2 is fine for vals', () => {
    expect(plantFit('grass', w({ par: 30, co2: 'liquid', rootTabs: true })).state).toBe('harmed');
    expect(plantFit('grass', w({ par: 30, co2: 'inject', rootTabs: true })).state).not.toBe('harmed');
    expect(plantFit('marimo', w({ par: 15, tempF: 80 })).state).toBe('harmed');
  });
  it('injection does nothing for floaters; unknown / land variants always thrive', () => {
    expect(plantFit('salvinia', w({ co2: 'inject' })).state).toBe('thrives');
    expect(plantFit('pothos', w({})).state).toBe('thrives');
  });
});

import { defaultSetup } from '../src/scene/defaults';
import { fitView, gatedFitChips, setFitGate, setOpen, substrateOf } from '../src/ui/logic/plantGate';
import { emptyScene } from '../src/scene/defaults';
import { parseScene } from '../src/scene/validate';

describe('plants menu fit gate (PG1 unit 3)', () => {
  const chips = ['anubias', 'carpet', 'redroot', 'stemred'].map(variant => ({ variant, salt: false }));
  it('is off by default and filters nothing', () => {
    const s = defaultSetup(); s.layout.fit = 'high';
    expect(fitView(s).active).toBe(false); expect(gatedFitChips(fitView(s), s, chips)).toEqual([]);
  });
  it('toggles change what is grayed, with the fix named', () => {
    const s = defaultSetup(); s.layout.fit = 'high'; setFitGate(s, true);
    const grayed = () => new Map(gatedFitChips(fitView(s), s, chips).map(x => [x.variant, x.why]));
    expect([...grayed().keys()].sort()).toEqual(['anubias', 'carpet', 'redroot', 'stemred']); // 65 PAR, nothing added
    expect(grayed().get('stemred')).toContain('open to CO2');
    setOpen(s, 'co2', 'inject'); setOpen(s, 'liquid', true);
    expect(grayed().has('stemred')).toBe(false); expect(grayed().has('redroot')).toBe(false);
  });
  it('open settings survive a save and load; aqua soil is read as soil', () => {
    const S = emptyScene(), s = S.tanks[0]; setFitGate(s, true); setOpen(s, 'co2', 'liquid'); setOpen(s, 'tabs', true);
    const back = parseScene(JSON.parse(JSON.stringify(S))).scene.tanks[0];
    expect(back.layout.gateFit).toBe(true); expect(back.layout.plantOpen).toEqual({ co2: 'liquid', tabs: true });
    s.substrate.type = 'soil'; expect(substrateOf(s)).toBe('soil');
  });
});
