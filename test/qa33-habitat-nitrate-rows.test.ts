// @ts-nocheck (uses node:fs and process; the repo tsconfig has no node types).
// QA33 part 1 (R357): `?nitrate` (default OFF) adds the nitrate and water-change rows to the Habitat drawer. Flag off = the drawer's DOM exactly as before (pinned in
// test/fixtures/qa33/habitat-off.json, recorded from the code BEFORE this change). Flag on: planted, unplanted and marine tanks, and the QA29 planted-tank wording.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { installDom } from './helpers/miniDom';
import { FIXTURES, habitatDom, nitrateBlock } from './helpers/qa33Fixtures';
import { nitrateRowsOn } from '../src/scene/nitrateFlag';
import { nitrogenV2 } from '../src/scene/nitrogen';
import { stockingMemo } from '../src/scene/stocking';
import { waterChangeText } from '../src/ui/fullnessTile';
import { habitatView } from '../src/shell/logic/checks';
import { defaultSetup } from '../src/scene/defaults';
import { NITROGEN_CAVEAT } from '../src/ui/logic/habitat';

const g = globalThis as unknown as { window?: { __nitrate?: boolean } };
beforeAll(installDom);
afterEach(() => { delete g.window; });
const BEFORE: Record<string, string> = JSON.parse(fs.readFileSync(path.resolve('test/fixtures/qa33/habitat-off.json'), 'utf8'));
const NAMES = Object.keys(FIXTURES);

describe('the flag', () => {
  it('reads ?nitrate, default off; 0 / off / false are off; window.__nitrate overrides the URL', () => {
    expect(nitrateRowsOn('')).toBe(false); expect(nitrateRowsOn('?x=1')).toBe(false); expect(nitrateRowsOn('?nitrogen')).toBe(false);
    expect(nitrateRowsOn('?nitrate')).toBe(true); expect(nitrateRowsOn('?nitrate=1')).toBe(true); expect(nitrateRowsOn('?nitrate=0')).toBe(false); expect(nitrateRowsOn('?nitrate=off')).toBe(false); expect(nitrateRowsOn('?nitrate=false')).toBe(false);
    g.window = { __nitrate: true }; expect(nitrateRowsOn('')).toBe(true);
    g.window = { __nitrate: false }; expect(nitrateRowsOn('?nitrate')).toBe(false);
  });
  it('turning it on never turns ?nitrogen on', () => { g.window = { __nitrate: true }; expect(nitrateRowsOn()).toBe(true); expect(nitrogenV2()).toBe(false); });
});

describe('one set of words', () => {
  it('the drawer caveat is the tile\'s caveat, word for word', () => { expect(fs.readFileSync(path.resolve('src/ui/fullnessTile.ts'), 'utf8')).toContain(NITROGEN_CAVEAT); });
});

describe('flag off: the Habitat drawer is DOM-identical to before', () => {
  for (const k of NAMES) it(`${k}: serialised DOM equals the pre-change snapshot, no nitrate block, no view field`, () => {
    const { S, units } = FIXTURES[k]();
    expect(habitatDom(S, units)).toBe(BEFORE[k]);
    expect(nitrateBlock(S, units)).toBeNull();
    expect('nitrate' in habitatView(S, units)).toBe(false);
  });
});

describe('flag on', () => {
  for (const k of NAMES) it(`${k}: only the nitrate block is added; everything else is the same DOM`, () => {
    g.window = { __nitrate: true }; const { S, units } = FIXTURES[k]();
    expect(habitatDom(S, units, { stripNitrate: true })).toBe(BEFORE[k]);
    expect(habitatDom(S, units)).not.toBe(BEFORE[k]);
    expect(nitrateBlock(S, units)!.blocks).toBe(1);
  });
  it('the numbers are the engine\'s own (the tile\'s copy, default nitrogen path), the caveat and the rise line are there', () => {
    g.window = { __nitrate: true };
    for (const k of NAMES) {
      const { S, units } = FIXTURES[k](), b = nitrateBlock(S, units)!, n = stockingMemo(S).nitrogen, t = waterChangeText(n);
      expect(b.label).toBe('Nitrate-only water change'); expect(b.value).toBe(t.value); expect(b.note).toBe(t.note);
      expect(b.rise).toMatch(/^(Nitrate rises about \d+\.\d mg N\/L a week\.|Modeled nitrate rise from the animals: 0 mg N\/L a week)/); expect(b.caveat).toMatch(/^Rough figures/);
    }
    expect(nitrogenV2()).toBe(false);
  });
  it('freshwater planted, modeled rise 0 (QA29 wording): "none needed for nitrate", the routine 10 % a week and the ammonia note', () => {
    g.window = { __nitrate: true }; const { S, units } = FIXTURES.planted(), b = nitrateBlock(S, units)!;
    expect(b.value).toBe('none needed for nitrate'); expect(b.note).toMatch(/nitrate only/i); expect(b.note).toMatch(/routine 10 % a week still applies/); expect(b.note).toMatch(/ammonia is a separate line/);
    expect(b.rise).toBe('Modeled nitrate rise from the animals: 0 mg N/L a week (the plants take it).');
  });
  it('freshwater planted, nonzero rise: a percent a week, still beside the routine 10 %', () => {
    g.window = { __nitrate: true }; const b = nitrateBlock(FIXTURES.plantedRise().S, 'in')!;
    expect(b.value).toMatch(/^(\d+% a week|under 1% a week)$/); expect(b.note).toMatch(/routine 10 % a week still applies/);
  });
  it('freshwater unplanted: no live plants, so the animals\' nitrogen all shows as nitrate to change out', () => {
    g.window = { __nitrate: true }; const { S, units } = FIXTURES.unplanted(); expect(S.items.some(i => i.kind === 'plant')).toBe(false);
    const b = nitrateBlock(S, units)!; expect(b.value).toMatch(/\d+% a week/); expect(b.value).not.toMatch(/none/); expect(b.rise).toMatch(/^Nitrate rises about [1-9]/);
  });
  it('marine: the same rows from the same engine numbers (the 40 ppm target is the freshwater hobby figure; see the writeup)', () => {
    g.window = { __nitrate: true }; const { S, units } = FIXTURES.marine(); expect(S.water.salt).toBe(true);
    const b = nitrateBlock(S, units)!; expect(b.value).toMatch(/\d+% a week/); expect(b.rise).toMatch(/^Nitrate rises about/);
  });
  it('no block when there is nothing to judge: no animals, or no water', () => {
    g.window = { __nitrate: true };
    const none = defaultSetup(); none.water.on = true; none.fish = []; expect(nitrateBlock(none, 'in')).toBeNull();
    const dry = FIXTURES.planted().S; dry.water.on = false; expect(nitrateBlock(dry, 'in')).toBeNull();
  });
});
