// @ts-nocheck
import { it } from 'vitest';
import { TANK_MODELS, tankFromModel } from '../../src/data/tanks';
import { volume } from '../../src/scene/physics';
it('vol', () => {
  const C = TANK_MODELS.filter(m => !m.terrarium && (m.shape ?? 'rect') === 'rect' && /^[\d.]+ (gal|ft)/.test(m.name));
  console.log(C.map(m => { const T = tankFromModel(m); return `${m.id} "${m.name}" r${m.ratedGal} v${volume(T).gallons.toFixed(0)} L${Math.round(T.L)} D${Math.round(T.D)} H${Math.round(T.H)} p${(m.variants??[]).filter(v=>v.price_usd&&!v.discontinued&&v.price_kind!=='kit').length}`; }).join('\n'));
});
