// VH (R273): in generated rockwork a stacked stone's centre stays over the stone below it (items.ts `over`).
import { describe, expect, it } from 'vitest';
import { DEFAULT_DENS, isLandStyle, isReefy, isSwampy, starterItems } from '../src/scene/items';
import { defaultSetup } from '../src/scene/defaults';
import { swampTerrain } from '../src/scene/terrain';
import { LAYOUT_IDS } from '../src/scene/validate';
import type { LayoutId } from '../src/scene/types';

const IN = 25.4;
const setup = (id: LayoutId, seed: number) => {
  const s = defaultSetup(); s.tank = { ...s.tank, L: 36 * IN, H: 18 * IN, D: 18 * IN };
  s.layout = { id, seed, dens: { ...DEFAULT_DENS, hard: 4 } }; s.water.salt = isReefy(id); s.fish = [];
  if (isLandStyle(id)) s.water.on = false;
  if (isSwampy(id)) s.terrain = swampTerrain(s, s.tank, seed);
  return s;
};
describe('stacked rockwork stays over its support', () => {
  it('every stacked stone has a lower stone within 0.25 of that stone\'s length (centre to centre)', () => {
    let stacked = 0, off = 0, worst = 0;
    for (const id of LAYOUT_IDS.filter(i => i !== 'none') as LayoutId[]) for (let seed = 1; seed <= 6; seed++) {
      const items = starterItems(setup(id, seed)), stones = items.filter(i => i.kind === 'stone' && !i.pile);
      for (const u of stones.filter(i => i.lift > 20)) {
        const lower = stones.filter(l => l !== u && l.lift < u.lift - 5);
        if (!lower.length) continue; stacked++;
        const near = Math.min(...lower.map(l => Math.hypot(l.x - u.x, l.depth - u.depth) / l.size)); worst = Math.max(worst, near); if (near > 0.21) off++; // a lower stone is nearly under its middle
      }
    }
    console.log('STACKED', stacked, 'off', off, 'worst', worst.toFixed(2));
    expect(stacked).toBeGreaterThan(5);
    expect(off).toBe(0);
  });
});
