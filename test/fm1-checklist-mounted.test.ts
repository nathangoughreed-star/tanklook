// FM1 (R316) B-24: the setup checklist is MOUNTED here, through the same ChecklistDock the App renders, and App re-renders are simulated.
// The 11-26 regression: the dock rebuilt its Preact root on every App render, so the card's state started over and the pill vanished at the first piece placed.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { render, h } from 'preact';
import { act } from 'preact/test-utils';
import { body, el, installDom, resetDom, type MNode } from './helpers/miniDom';
import { freshScene } from '../src/scene/freshScene';
import { defaultScene } from '../src/scene/defaults';
import { makeItem } from '../src/scene/items';
import { resetChecklist, hideChecklist, checklistOf } from '../src/shell/logic/checklist';
import { ChecklistDock } from '../src/shell/checklist';
import type { TankSetup } from '../src/scene/types';

beforeAll(installDom);
let appRoot: MNode, T: TankSetup;
const rock = () => makeItem(T.tank, 'river', ++uid, 7, 100, 100);
let uid = 100;
const fish = () => structuredClone(defaultScene().tanks[0].fish[0]);
/** One App render: the dock is given the (edited in place) tank again, as App.tsx does after every store event. */
const appRender = (on = true, open: 'animals' | 'scape' | null = 'animals') => act(() => { render(h(ChecklistDock, { tank: T, open, onOpen: () => {}, onAnimal: () => {}, phone: false, on }), appRoot as unknown as Element); });
const pill = () => body.querySelector('.gstitle');
const title = () => pill()?.textContent ?? null;

beforeEach(() => {
  resetDom(); resetChecklist();
  const panel = el('panel'); el('sec-head', panel); appRoot = el('app');
  T = freshScene().tanks[0];
});

describe('B-24 checklist state survives App re-renders', () => {
  it('draws once on a new tank, in the open panel under its header', () => {
    appRender();
    expect(title()).toBe('0 of 5 setup steps done');
    expect(body.querySelectorAll('.gsslot').length).toBe(1);
    expect(body.querySelector('.panel .sec-head')!.nextSibling).toBe(body.querySelector('.gsslot'));
  });
  it('after one species and one rock the pill reads "2 of 5 setup steps done" and stays', () => {
    appRender();
    T.fish.push(fish()); appRender();
    expect(title()).toBe('1 of 5 setup steps done');   // it did NOT vanish at the first animal
    T.items.push(rock()); appRender();
    expect(title()).toBe('2 of 5 setup steps done');
    for (let i = 0; i < 10; i++) appRender();
    expect(title()).toBe('2 of 5 setup steps done');
    expect(body.querySelectorAll('.gsslot').length).toBe(1);
    expect(checklistOf(T).done).toBe(2);
  });
  it('an unfolded list stays unfolded through ten camera moves (ten App renders)', () => {
    appRender();
    act(() => pill()!.click());
    expect(pill()!.getAttribute('aria-expanded')).toBe('true');
    expect(body.querySelectorAll('.gslist .gst').length).toBe(5);
    for (let i = 0; i < 10; i++) appRender();
    expect(pill()!.getAttribute('aria-expanded')).toBe('true');
    expect(body.querySelectorAll('.gslist .gst').length).toBe(5);
  });
  it('unfolded state and the pill also survive the panel being replaced (a section change moves the slot)', () => {
    appRender(); act(() => pill()!.click());
    T.fish.push(fish()); appRender();
    body.childNodes[0].remove(); const panel2 = el('panel'); el('sec-head', panel2); body.insertBefore(panel2, appRoot);   // another section's panel
    appRender(true, 'scape');
    expect(body.querySelectorAll('.gsslot').length).toBe(1);
    expect(title()).toBe('1 of 5 setup steps done');
    expect(pill()!.getAttribute('aria-expanded')).toBe('true');
  });
  it('goes away when nothing is open, comes back with its state, and the x hides it for the tank', () => {
    appRender(); T.fish.push(fish()); appRender();
    appRender(false); expect(body.querySelectorAll('.gsslot').length).toBe(0);
    appRender(true); expect(title()).toBe('1 of 5 setup steps done');
    act(() => hideChecklist()); expect(body.querySelectorAll('.gstitle').length).toBe(0);
  });
  it('a new project starts the card over (folded, shown again on the empty tank)', () => {
    appRender(); act(() => pill()!.click()); T.fish.push(fish()); appRender();
    act(() => resetChecklist()); T = freshScene().tanks[0]; appRender();
    expect(title()).toBe('0 of 5 setup steps done');
    expect(pill()!.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('B-27 substrate ticks the hardscape step', () => {
  it('choosing a ground ticks it (a new tank has none); so does a rock', () => {
    const step = () => checklistOf(T).steps.find(s => s.id === 'scape')!;
    expect(T.substrate.show).toBe(false); expect(step().done).toBe(false);
    T.substrate.show = true; expect(step().done).toBe(true);
    T.substrate.show = false; expect(step().done).toBe(false);
    T.items.push(rock()); expect(step().done).toBe(true);
  });
});
