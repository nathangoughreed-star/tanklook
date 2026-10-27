// @ts-nocheck
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { SCENES } from '../../src/examples/scenes';
import { parseScene } from '../../src/scene/validate';
import { stockingOf } from '../../src/scene/stocking';
import { demandOf, defaultProfile } from '../../src/demand';
import { SPECIES } from '../../src/data/species';
import { countsAgainstWater } from '../../src/scene/stocking';
import { tankFor } from '../../src/scene/tankfit';
import { buildsFor } from '../../src/scene/builds';
import { applyPreset } from '../../src/scene/tech';
it('scenes', () => {
  const out = {};
  for (const [name, sc] of Object.entries(SCENES)) parseScene(sc).scene.tanks.forEach((S, i) => {
    if (!S.water.on) return;
    const variants = { file: S };
    if (S.water.salt) variants.sps = { ...S, tech: applyPreset(S, 'sps') };
    for (const [v, T] of Object.entries(variants)) { const r = stockingOf(T), d = demandOf(T, defaultProfile(), { now: Date.parse('2026-10-22') }).totals;
      out[`scene ${name}#${i} ${v}`] = { stock: Math.round(r.percent), filt: Math.round(r.filtrationPercent), space: Math.round(r.spacePercent), setup: Math.round(d.setupUsd), mo: Math.round(d.upkeepUsdMo), min: Math.round(d.minPerWeek) }; }
  });
  for (const sp of SPECIES) { if (!countsAgainstWater(sp)) continue;
    for (const k of [1, 3, 6, 12, 25, 50]) { const a = [{ species: sp.id, n: k }], f = tankFor(a); if (!f) continue;
      const bs = buildsFor(a, f.tank, Date.parse('2026-10-22')); out[`build ${sp.id} x${k}`] = { tank: f.tank.id, ...Object.fromEntries(bs.map(b => [b.id, `${b.setup.tech?.rows.filter} $${b.setupUsd} ${Math.round(b.filtrationPct)}%`])) }; } }
  writeFileSync(process.env.PROBE_OUT, JSON.stringify(out));
}, 900000);
