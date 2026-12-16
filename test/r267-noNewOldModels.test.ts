// R267 Stage D: the guard that stops "which model is the real one?" confusion from coming back (research/design/R267-delete-old-models.md).
// Only build-B models are new. A plan key in fishgen.ts PLANS, or an `art` key in species.json, that is neither a build-B look (a fishLive look, or
// a src/data/fishart/<id>.anatomy.json with a render.photo block) nor listed in test/fixtures/r267/legacy-baseline.json fails here.
// The baseline was frozen on 2026-12-16 after Stage B and may only SHRINK: stages C1/C2 delete lines from it as they delete the old models.
// If this test fails because you added a species or a plan: build it as a build-B look (fish-build skill). Do NOT add it to the baseline.
// Non-fish animals (shrimp, snails, crabs, ...) keep their own plans; they are in the baseline as they stand today and new ones need a line added
// by hand with a comment in the pull request saying which animal it is.
import { describe, expect, it } from 'vitest';
import { PLANS } from '../src/art/fishgen';
import fishLive from '../src/data/fishLive.json';
import speciesJson from '../src/data/species.json';
import baseline from './fixtures/r267/legacy-baseline.json';

const anatomy = import.meta.glob('../src/data/fishart/*.anatomy.json', { eager: true, import: 'default' }) as Record<string, any>;
const buildB = new Set<string>(Object.values((fishLive as any).live).map((v: any) => v.look));
for (const [path, j] of Object.entries(anatomy)) if (j?.anatomy?.render?.photo) buildB.add(path.replace(/^.*\//, '').replace(/\.anatomy\.json$/, ''));

describe('R267: no new pre-build-B models', () => {
  it('every literal PLANS key is a build-B look or a frozen legacy plan', () => {
    const legacy = new Set<string>(baseline.plans);
    const fresh = Object.keys(PLANS).filter(k => !k.includes('~') && !buildB.has(k) && !legacy.has(k));
    expect(fresh, `new procedural plan(s) ${fresh.join(', ')}: draw it as a build-B look, do not add to the baseline`).toEqual([]);
  });
  it('every species art key is a build-B look or a frozen legacy art', () => {
    const legacy = new Set<string>(baseline.arts);
    const arts = new Set<string>((speciesJson.species as any[]).map(r => r.art).filter(Boolean));
    const fresh = [...arts].filter(a => !buildB.has(a) && !legacy.has(a));
    expect(fresh, `new species art key(s) ${fresh.join(', ')}: draw it as a build-B look, do not add to the baseline`).toEqual([]);
  });
  it('the baseline only holds things that still exist (shrink it when a stage deletes a model)', () => {
    const arts = new Set<string>((speciesJson.species as any[]).map(r => r.art));
    const gone = [...baseline.plans.filter(k => !(k in PLANS)), ...baseline.arts.filter(a => !arts.has(a))];
    expect(gone, `baseline lists ${gone.join(', ')} which no longer exist: delete those lines`).toEqual([]);
  });
});
