// EV1 (R222, 2026-11-30): every house example must pass its own check. The Habitat chip (what the header and the result card show) of each
// example's active tank has to read "Compatible", with nothing amber or red. A new or edited example that fails this fails here.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { EXAMPLES } from '../src/examples';
import { parseScene } from '../src/scene/validate';
import { habitatView } from '../src/shell/logic/checks';

describe('EV1: house examples pass their own check', () => {
  it('every EXAMPLES id has a scene', () => { for (const x of EXAMPLES) expect(SCENES[x.id], x.id).toBeTruthy(); });
  for (const id of Object.keys(SCENES)) {
    it(`${id}: Habitat chip is Compatible (or no water)`, () => {
      const sc = parseScene(JSON.parse(SCENES[id])).scene;
      const v = habitatView(sc.tanks[sc.active], sc.units);
      const word = v.pill.word.split(' · ')[0];
      if (word === 'No water') return;   // a dry habitat (terrarium, rainforest, arid, python): there is no water check to pass
      expect(word, `${id}: ${v.pill.word} ${v.reason ?? ''} ${v.cats.filter(c => c.tone !== 'ok').map(c => c.label).join(', ')}`).toBe('Compatible');
    });
  }
});
