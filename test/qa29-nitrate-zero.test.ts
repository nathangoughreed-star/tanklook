// QA29 (CH2 N3 / NM1): a planted tank's modeled nitrate rise is exactly 0 (kept). The wording must say "nitrate only" and keep the routine change apart.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { IN } from '../src/scene/physics';
import { nitrogenBudget, waterChangeState } from '../src/scene/nitrogen';
import { nitrogenRows, waterChangeText } from '../src/ui/fullnessTile';

const setup = () => { const s = defaultSetup(); s.tank = { ...s.tank, L: 48 * IN, D: 13 * IN, H: 20 * IN }; s.water.on = true; s.water.salt = false; return s; };
describe('QA29 zero nitrate rise wording', () => {
  const zero = () => ({ ...nitrogenBudget(setup(), 100, 25, 0.001), nitrateMgNPerWeek: 0, waterChange: waterChangeState(0, 0) });
  it('keeps the modeled zero but labels it nitrate-only and keeps the routine 10 % change shown', () => {
    const n = zero(); expect(n.waterChange.uncappedPct).toBe(0);
    const t = waterChangeText(n);
    expect(t.value).toBe('none needed for nitrate');
    expect(t.note).toMatch(/nitrate only/i); expect(t.note).toMatch(/routine 10 % a week still applies/); expect(t.note).toMatch(/ammonia/i);
  });
  it('a small nonzero rise keeps its old wording', () => {
    const n = zero(); expect(waterChangeText({ ...n, waterChange: waterChangeState(0.01, 0) }).value).toBe('under 1% a week');
  });
  it('the rows still end with the nitrate-only row', () => { expect(nitrogenRows(zero()).at(-1)!.label).toBe('Nitrate-only water change'); });
});
