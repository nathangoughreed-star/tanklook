import { describe, expect, it } from 'vitest';
import { ARCHETYPES } from '../src/demand/suggest';
import { buildsFor, distinctBuilds, meetsNeeds } from '../src/scene/builds';
import { finishTiers } from '../src/scene/finish';
import { itemLights } from '../src/scene/lightcheck';
import { outcomeOf } from '../src/scene/plantfit';
import { tankOptions } from '../src/scene/tankfit';

// B-23 stage 1 (R317): a shade plant that is only too bright is kept (with a finish line), not swapped for an artificial plant.
const NOW = Date.parse('2026-10-27');
describe('shade plants under bright light (B-23 stage 1)', () => {
  it('anubias, Java fern, crypts and moss at 120 PAR are "too bright" and kept; hard limits and bright-band plants are not', () => {
    for (const v of ['anubias', 'fern', 'crypt', 'buce', 'moss']) { const o = outcomeOf(v, 120, 'low'); expect([o.state, o.why], v).toEqual(['ok', 'bright']); expect(o.text, v).toMatch(/algae/); }
    expect(outcomeOf('marimo', 120, 'low').text).not.toMatch(/shade plant/); // a plant with a sourced hard bright limit is not given the shade-plant pass
    expect(outcomeOf('stem', 1, 'low').state).toBe('struggle'); // too dim is still a real problem
    expect(outcomeOf('anubias', 30, 'low').state).toBe('thrive');
  });
  it('a finish under a very strong light keeps its shade plants live and says so', () => {
    let kept = 0, said = 0;
    for (const a of ARCHETYPES) for (const t of tankOptions(a.animals).filter(x => !x.fails.length).slice(0, 2)) {
      const b = distinctBuilds(buildsFor(a.animals, t.tank, NOW)).filter(meetsNeeds)[0]; if (!b) continue;
      b.setup.light = { ...b.setup.light, watts: Math.max(400, (b.setup.light.watts ?? 0) * 6) };
      for (const f of finishTiers(b, NOW)) {
        const lights = itemLights(f.setup); if (!lights) continue;
        const glare = f.setup.items.filter(i => i.kind === 'plant' && lights.get(i.id)?.outcome.why === 'bright' && lights.get(i.id)?.outcome.state === 'ok');
        kept += glare.length; if (glare.length) { said++; expect(f.finish!.lines.some(l => l.startsWith('Bright light:')), a.id).toBe(true); }
        for (const i of f.setup.items) expect(lights.get(i.id)?.outcome.state, `${a.id} ${i.variant}`).not.toBe('struggle');
      }
    }
    expect(kept).toBeGreaterThan(0); expect(said).toBeGreaterThan(0);
  });
});
