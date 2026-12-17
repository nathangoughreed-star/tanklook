// R322 go-live gate: src/data/behaviorLive.json decides per species whether the new behavior system runs for every visitor. Default OFF (empty), and with it off a tank
// built through the gated mixed sim moves exactly like today's swim sim (parity), pilots included.
import { afterEach, describe, expect, it, vi } from 'vitest';
import behaviorLive from '../src/data/behaviorLive.json';
import { bhOnFor, bhSpecies } from '../src/behavior/params';
import { BH_SPECIES } from '../src/behavior/species';
import { makeMixedSim } from '../src/behavior/mixSim';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { flexOld } from '../src/behavior/schoolFlex';
import { makeSwimSim } from '../src/scene/swimSim';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
const specs: SwimmerSpec[] = S.fish.filter(f => f.species !== 'bristlenose').map(f => {
  const len = 60;
  return { id: f.id, len, zone: 'water', band: [0.1, 0.9], kind: f.species, tall: len * 0.2, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec;
});
describe('behavior go-live gate (R322)', () => {
  it('only the species Nathan approved are live', () => {
    expect(Object.keys(behaviorLive.live)).toEqual(['royalgramma']);
    for (const k of Object.keys(BH_SPECIES)) expect(bhOnFor(k)).toBe(k === 'royalgramma');
    expect(bhOnFor(undefined)).toBe(false);
  });
  it('gate off: the mixed sim poses equal today\'s sim frame for frame (pilots included)', () => {
    expect(specs.some(s => BH_SPECIES[s.kind ?? ''])).toBe(true);
    const a = makeMixedSim(specs, map.field, 9, { S, T: S.tank }, bhOnFor), b = flexOld(makeSwimSim(specs, map.field, 9), specs);
    for (let i = 0; i < 400; i++) { a.step(0.05); b.step(0.05); }
    for (const s of specs) expect(a.pose(s.id)).toEqual(b.pose(s.id));
  });
  it('gate on for one species: only that species leaves the old sim', () => {
    const only = (k: string | undefined) => k === 'pandacory';
    const a = makeMixedSim(specs, map.field, 9, { S, T: S.tank }, only), b = flexOld(makeSwimSim(specs, map.field, 9), specs);
    for (let i = 0; i < 200; i++) { a.step(0.05); b.step(0.05); }
    const cory = specs.find(s => s.kind === 'pandacory')!;
    expect(a.mind(cory.id)).not.toBeNull();
    const other = specs.find(s => s.kind !== 'pandacory')!;
    expect(a.mind(other.id)).toBeNull();
  });
  describe('?bhsp per-species review switch (R326)', () => {
    afterEach(() => vi.unstubAllGlobals());
    it('parses ids, ignores blanks, default empty', () => {
      expect([...bhSpecies('')]).toEqual([]);
      expect([...bhSpecies('?bhsp= pandacory,,kuhli ')]).toEqual(['pandacory', 'kuhli']);
    });
    it('?scene=bh1 turns every pilot on for review, unless ?bhsp narrows it', async () => {
      const { bhParams } = await import('../src/behavior/params');
      expect(bhParams('?scene=bh1').on).toBe(true);
      expect(bhParams('?scene=bh1&bhsp=none').on).toBe(false);
      expect(bhParams('?bh&bhsp=pandacory').on).toBe(true);
    });
    it('without the param only live species are on; with it only the named one is, and none switches live species off', () => {
      vi.stubGlobal('location', { search: '' });
      for (const k of Object.keys(BH_SPECIES)) expect(bhOnFor(k)).toBe(k === 'royalgramma');
      vi.stubGlobal('location', { search: '?bhsp=none' });
      for (const k of Object.keys(BH_SPECIES)) expect(bhOnFor(k)).toBe(false);
      vi.stubGlobal('location', { search: '?bhsp=pandacory' });
      expect(bhOnFor('pandacory')).toBe(true);
      expect(bhOnFor('kribensis')).toBe(false);
      expect(bhOnFor(undefined)).toBe(false);
    });
    it('param off: the gated sim equals the old sim; param on for cory: only the cory leaves it', () => {
      vi.stubGlobal('location', { search: '' });
      const a = makeMixedSim(specs, map.field, 9, { S, T: S.tank }, bhOnFor), b = flexOld(makeSwimSim(specs, map.field, 9), specs);
      for (let i = 0; i < 200; i++) { a.step(0.05); b.step(0.05); }
      for (const s of specs) expect(a.pose(s.id)).toEqual(b.pose(s.id));
      vi.stubGlobal('location', { search: '?bhsp=pandacory' });
      const c = makeMixedSim(specs, map.field, 9, { S, T: S.tank }, bhOnFor);
      expect(c.mind(specs.find(s => s.kind === 'pandacory')!.id)).not.toBeNull();
      expect(c.mind(specs.find(s => s.kind !== 'pandacory')!.id)).toBeNull();
    });
  });
});
