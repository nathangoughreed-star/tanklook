// FM1 (R316/R323) B-25: the result card's "not chosen" lines each carry a button, and "Make it mine" goes to the first undone setup step.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { render, h } from 'preact';
import { act } from 'preact/test-utils';
import { body, el, installDom, resetDom, type MNode } from './helpers/miniDom';
import { freshScene } from '../src/scene/freshScene';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { inferTech } from '../src/scene/tech';
import { makeItem } from '../src/scene/items';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import { nextUndoneSection } from '../src/shell/logic/checklist';
import { ResultCard } from '../src/shell/result';
import type { TankSetup } from '../src/scene/types';

beforeAll(installDom);
let root: MNode;
beforeEach(() => { resetDom(); root = el('app'); });

const model = { habitat: { sizeLine: '10 gal', pill: { tone: 'warn', word: 'Caution' }, reason: 'x' }, cost: null };
const mount = (T: TankSetup, onFix: (to: { section: string; group?: string }) => void) =>
  act(() => { render(h(ResultCard as never, { store: { tank: T, scene: { name: 'Test', units: 'in' } }, model, result: { kind: 'animal', list: [], i: 0 }, onMine: () => {}, onAnother: () => {}, onFix }), root as unknown as Element); });

describe('B-25 every "not chosen" line has a button', () => {
  it('a stocked tank with no filter or heater chosen: one button per line, each opens its Equipment group', () => {
    const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on; })!])).scene, S = sc.tanks[sc.active], f0 = S.fish[0];
    const T = { ...S, tech: { rows: { ...inferTech(S).rows, heater: 'none', filter: 'hob' } }, items: [], fish: Array.from({ length: 10 }, () => ({ ...f0, species: 'cardinal' })) } as TankSetup;   // unheated cardinals, a filter chosen (test/hvLifeSupport.test.ts's mk)
    const lines = lifeSupportOf(T); expect(lines.length).toBeGreaterThan(0);
    const got: { section: string; group?: string }[] = [];
    mount(T, to => got.push(to));
    const items = body.querySelectorAll('.rcmiss .fixit');
    expect(items.length).toBe(lines.length);
    for (const b of items) b.click();
    expect(got.every(g => g.section === 'equipment')).toBe(true);
    expect(got.map(g => g.group).sort()).toEqual(lines.map(l => l.go).sort());
  });
});

describe('B-25 "Make it mine" opens the next undone step', () => {
  it('a new tank opens Tank; with the tank chosen it opens the hardscape; with animals and plants but no equipment, Equipment', () => {
    const T = freshScene().tanks[0];
    expect(nextUndoneSection(T)).toBe('tank');
    T.product = 'tank-20-long' as never;
    expect(nextUndoneSection(T)).toBe('scape');
    T.items.push(makeItem(T.tank, 'river', 1, 7, 100, 100));
    expect(nextUndoneSection(T)).toBe('plants');
  });
});
