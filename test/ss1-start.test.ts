// SS1: the new UI's Start sheet rules.
import { describe, it, expect } from 'vitest';
import { shouldWelcome, nearEmpty, markWelcomed, doorsFor, blankKinds, WELCOME_KEY } from '../src/shell/logic/start';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('SS1 start sheet', () => {
  it('shows by itself once, on a first visit only', () => {
    const st = mem();
    expect(shouldWelcome(null, undefined, st)).toBe(true);
    markWelcomed(st);
    expect(st.getItem(WELCOME_KEY)).toBe('1');
    expect(shouldWelcome(null, undefined, st)).toBe(false);
  });
  it('a return visit or an unreadable save does not show it', () => {
    expect(shouldWelcome({ any: 1 }, undefined, mem())).toBe(false);
    expect(shouldWelcome(null, 'bad file', mem())).toBe(false);
  });
  it('EV1: a saved scene that is still the bare box (one animal or none, no scape) shows the doors again', () => {
    const bare = { tanks: [{ fish: [{}], items: [] }] }, stocked = { tanks: [{ fish: [{}, {}], items: [] }] }, scaped = { tanks: [{ fish: [], items: [{}] }] };
    expect(shouldWelcome(bare, undefined, mem())).toBe(true);
    expect(shouldWelcome({ tanks: [{ fish: [], items: [] }] }, undefined, mem())).toBe(true);
    expect(shouldWelcome(stocked, undefined, mem())).toBe(false);
    expect(shouldWelcome(scaped, undefined, mem())).toBe(false);
    expect(shouldWelcome(bare, 'bad file', mem())).toBe(false);
  });
  it('four doors with saved tanks, three without', () => {
    expect(doorsFor(0).map(d => d.id)).toEqual(['blank', 'examples', 'deals', 'animal']);
    expect(doorsFor(2).map(d => d.id)).toEqual(['blank', 'examples', 'deals', 'animal', 'open']);
    expect(doorsFor(2)[4].hint).toContain('2 saved');
  });
  it('the blank door offers the aquarium kinds', () => {
    const k = blankKinds().map(x => x.kind);
    expect(k).toContain('freshwater'); expect(k).toContain('saltwater');
  });
});

describe('B-26 near-empty counts a chosen catalogue tank as work', () => {
  const box = (o: object = {}) => ({ fish: [], items: [], ...o });
  it('the default box with nothing, or with one fish, is the bare box', () => {
    expect(nearEmpty({ tanks: [box()] })).toBe(true);
    expect(nearEmpty({ tanks: [box({ fish: [{}] })] })).toBe(true);
  });
  it('equipment alone does not count: default box + one betta + a chosen filter is still the bare box (EV1)', () => {
    expect(nearEmpty({ tanks: [box({ fish: [{}], tech: { filters: [{ kind: 'hob' }], heaters: [{}] }, light: { product: 'L1' } })] })).toBe(true);
  });
  it('a chosen catalogue tank with nothing else is work; so is a 5 gal betta setup', () => {
    expect(nearEmpty({ tanks: [box({ product: 'tank-5g' })] })).toBe(false);
    expect(nearEmpty({ tanks: [box({ product: 'tank-5g', fish: [{}] })] })).toBe(false);
    expect(shouldWelcome({ tanks: [box({ product: 'tank-5g', fish: [{}] })] }, undefined, mem())).toBe(false);
  });
});
