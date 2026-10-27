// @ts-nocheck
import { it } from 'vitest';
import { SCENES } from '../../src/examples/scenes';
import { parseScene } from '../../src/scene/validate';
import { demandOf, defaultProfile } from '../../src/demand';
import { applyPreset, sumpLitres, sumpOf, techOf } from '../../src/scene/tech';
import { volume } from '../../src/scene/physics';
it('reef', () => { const S0 = parseScene(SCENES.reef).scene.tanks[0], S = { ...S0, tech: applyPreset(S0, 'sps') };
  console.log('gal', volume(S.tank).gallons, 'filter', techOf(S).rows.filter, 'sump', JSON.stringify(sumpOf(S)), sumpLitres(S));
  for (const r of demandOf(S, defaultProfile(), {now: Date.parse('2026-10-22')}).items.filter(r => /water|sump|filter/i.test(r.key + r.label))) console.log(r.key, r.label, JSON.stringify(r.setup), JSON.stringify(r.minutes), JSON.stringify(r.upkeep)); });
