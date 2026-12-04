// @ts-nocheck (uses node:fs)
// Lane LM2: downstream change of the tuning. Every catalogue freshwater bar/clip light x common tank sizes x every plant with a
// fit response: the PG1 gate state with the shipped values vs the pre-LM2 values (wallW 0.7, LED x1). Writes research/light/lm2-impact.json.
// Skipped unless LM2_IMPACT=1 (it is a report, not a check).
import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { TUNE, lightOut } from '../src/scene/lightout';
import { LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { applyLightProduct } from '../src/scene/lightproduct';
import { fitInputs, gateFits, plantFit } from '../src/scene/plantfit';
import { RESPONSE } from '../src/scene/lightneeds';
import { parBand as pb } from '../src/scene/lightout';
const TANKS: [string, number, number, number][] = [['10 gal', 20, 10, 12], ['20 long', 30, 12, 12], ['29 gal', 30, 12, 18], ['40 breeder', 36, 18, 16], ['55 gal', 48, 13, 21], ['75 gal', 48, 18, 21]];
describe('LM2 downstream impact', () => {
  it.skipIf(!process.env.LM2_IMPACT)('counts', () => {
    const base = parseScene(SCENES.planted).scene.tanks[0];
    const NEW = { ...TUNE }, OLD = { wallW: 0.7, led: 1, k: 1 }, rows: any[] = [], plants = Object.keys(RESPONSE);
    for (const [tn, L, D, H] of TANKS) for (const p of LIGHT_PRODUCTS.filter(p => p.water !== 'salt' && p.mount !== 'submersible' && p.mount !== 'hanging')) {
      const Lmm = L * 25.4; if (Lmm < p.fitMinMm || Lmm > p.fitMaxMm) continue;
      const S = structuredClone(base); S.tank = { L: Lmm, D: D * 25.4, H: H * 25.4, shape: 'rect' }; S.items = []; S.light.owned = false;
      applyLightProduct(S.light, S.tank, p);
      const run = (t: any) => { Object.assign(TUNE, t); const o = lightOut(S); const par = o.mean; return { par, band: pb(par), fits: plants.map(v => gateFits(plantFit(v, fitInputs(S, par)).state)) }; };
      const a = run(OLD), b = run(NEW);
      rows.push({ tank: tn, product: p.id, watts: p.watts, parBefore: Math.round(a.par), parAfter: Math.round(b.par), bandBefore: a.band, bandAfter: b.band, flips: plants.filter((v, i) => a.fits[i] !== b.fits[i]).map(v => `${v}:${a.fits[plants.indexOf(v)] ? 'fit->gray' : 'gray->fit'}`), fitBefore: a.fits.filter(Boolean).length, fitAfter: b.fits.filter(Boolean).length });
    }
    Object.assign(TUNE, NEW);
    writeFileSync('research/light/lm2-impact.json', JSON.stringify({ plants: plants.length, rows }, null, 1));
    expect(rows.length).toBeGreaterThan(0);
  });
});
