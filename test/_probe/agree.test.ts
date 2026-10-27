// @ts-nocheck
import { it } from 'vitest';
import { SPECIES } from '../../src/data/species';
import { countsAgainstWater } from '../../src/scene/stocking';
import { tankFor } from '../../src/scene/tankfit';
import { buildsFor } from '../../src/scene/builds';
it('agree', () => {
  let bad = [], n = 0, sumpB = 0;
  for (const sp of SPECIES) { if (!countsAgainstWater(sp)) continue;
    for (const k of [1, 3, 6, 12, 25, 50]) { const a = [{ species: sp.id, n: k }], f = tankFor(a); if (!f || f.fails.length) continue; n++;
      const bs = buildsFor(a, f.tank, Date.parse('2026-10-22')); if (bs.some(b => b.setup.tech?.rows.filter === 'sump')) sumpB++;
      const m = Math.min(...bs.map(b => b.filtrationPct)); if (m > 100) bad.push(`${sp.id} x${k} ${f.tank.id} build ${Math.round(m)} tankfit ${Math.round(f.filtrationPct)}`); } }
  console.log('checked', n, 'with a sump build', sumpB, 'disagree', bad.length, bad.join(' | '));
}, 900000);
