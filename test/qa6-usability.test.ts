// QA6 (R343, DQA-02 O2 / O3 / typo / File > New dirty state / gallery refs).
import { describe, expect, it } from 'vitest';
import { defaultScene } from '../src/scene/defaults';
import { parseScene } from '../src/scene/validate';
import { atStake } from '../src/ui/newTank';
import { needsAsk } from '../src/ui/projectStart';
import { conflictCardHtml } from '../src/ui/infeasibleCard';

describe('File > New after Save + reload (item 4)', () => {
  const worked = () => { const s = defaultScene(); s.name = 'Reef'; s.tanks[0].tank.L += 100; return s; };
  it('a reloaded save that is unchanged does not ask; real unsaved changes still ask', () => {
    const live = worked(), saved = JSON.stringify(live);                 // what Save wrote
    const reloaded = parseScene(saved).scene;               // what the reload resumes (the parser normalises key order)
    expect(atStake(reloaded, saved)).toBe(false);
    expect(needsAsk(reloaded, saved)).toBe(false);
    // not reloaded: the live scene is the saved text exactly
    expect(needsAsk(live, saved)).toBe(false);
    // real unsaved edits: still asks, before and after a reload
    const edited = parseScene(saved).scene; edited.tanks[0].tank.L += 50;
    expect(atStake(edited, saved)).toBe(true);
    expect(needsAsk(edited, saved)).toBe(true);
    const e2 = structuredClone(live); e2.tanks[0].tank.H += 10;
    expect(needsAsk(e2, saved)).toBe(true);
    // never saved: asks
    expect(needsAsk(reloaded, null)).toBe(true);
  });
});

import { previewAskText } from '../src/shell/logic/files';
describe('dialog copy (item 3)', () => {
  it('no doubled plural', () => {
    for (const v of ['saves', 'shares', 'downloads']) { const t = previewAskText(v); expect(t).not.toMatch(/(saves|shares|downloads)s/); expect(t).toContain(`and ${v} it`); expect(t).toContain(`Discard ${v} the tank`); }
  });
});

describe('conflict card markup (item 1)', () => {
  const html = conflictCardHtml({ conflicts: ['a'], kept: 'the tank', relaxations: [
    { label: 'Relax: one', act: 'x' }, { label: 'Relax: two' }, { label: 'Relax: three' }, { label: '   ', act: 'y' }] });
  it('said relaxations are separate list items (not run-together spans) and no button is empty', () => {
    expect(html).toContain('<ul class="dq12-said">');
    expect((html.match(/<li class="dq10-said">/g) ?? []).length).toBe(2);
    expect(html).toContain('Relax: two (change it yourself)');
    expect(html).not.toMatch(/<button[^>]*>\s*<\/button>/);
    expect((html.match(/<button/g) ?? []).length).toBe(1);
  });
});

import { isBaked } from '../src/shell/logic/gallery';
import { SPECIES } from '../src/data/species';
// @ts-expect-error node only (no node types in this project)
const nodeFs = await import('node:fs');
describe('gallery stills (item 5)', () => {
  it('the Animals list requests only looks that have a file in public/gallery', () => {
    const files = new Set((nodeFs.readdirSync(new URL('../public/gallery/', import.meta.url)) as string[]).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
    let missing = 0;
    for (const s of SPECIES) { expect(isBaked(s.look)).toBe(files.has(s.look)); if (!files.has(s.look)) missing++; }
    expect(missing).toBeGreaterThan(0);   // the known unbaked animals (invertebrates, newer fish) stay drawn, not requested
    expect(isBaked('betta')).toBe(true);
    expect(isBaked('no-such-look')).toBe(false);
  });
});

import { defaultSetup } from '../src/scene/defaults';
import { commercialRows, pickerShowsAll } from '../src/shell/logic/tank';
import { freshFilter } from '../src/shell/logic/tankFilter';
describe('oscar "Tanks that fit" list (item 2)', () => {
  it('at 169+ gal the Common tier is empty but All tanks has rows, so the picker shows All', () => {
    const S = defaultSetup(), f = { ...freshFilter(), gal: [169, null] as [number, number | null] };
    const common = commercialRows(S, 'in', { f, popular: true }), all = commercialRows(S, 'in', { f });
    expect(common.rows.length).toBe(0);
    expect(all.rows.length).toBeGreaterThan(0);
    expect(pickerShowsAll(null, false, common.rows.length, all.rows.length)).toBe(true);
  });
  it('a person\'s own tier pick wins; Common with matches stays Common; a search reaches all', () => {
    expect(pickerShowsAll(false, false, 0, 5)).toBe(false);
    expect(pickerShowsAll(null, false, 3, 9)).toBe(false);
    expect(pickerShowsAll(null, false, 0, 0)).toBe(false);
    expect(pickerShowsAll(false, true, 3, 9)).toBe(true);
  });
});
