// @ts-nocheck
// lane SU probe (not committed): every species x count, tankFor's pick + filtration, written to PROBE_OUT
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { SPECIES } from '../../src/data/species';
import { countsAgainstWater } from '../../src/scene/stocking';
import { tankFor } from '../../src/scene/tankfit';
it('probe', () => {
  const out: Record<string, unknown> = {};
  for (const sp of SPECIES) {
    if (!countsAgainstWater(sp)) continue;
    for (const n of [1, 3, 6, 12, 25, 50]) {
      const f = tankFor([{ species: sp.id, n }]);
      out[`${sp.id} x${n}`] = f ? { tank: f.tank.id, fails: f.fails.join(','), filt: Math.round(f.filtrationPct), space: Math.round(f.spacePct) } : null;
    }
  }
  writeFileSync(process.env.PROBE_OUT ?? 'probe.json', JSON.stringify(out, null, 0));
  console.log('cases', Object.keys(out).length);
}, 600000);
