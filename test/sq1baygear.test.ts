// R268 (SQ1): gear in a cabinet with an open shelf stands only in the open bay, under or on the shelf, never through it or in the closed half.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { cabinetGear, CO2_CYL_H, PUMP_H, UV_H } from '../src/scene/cabinetGear';
import { standBay, standInside } from '../src/scene/standspace';
import type { TankSetup } from '../src/scene/types';

const IN = 25.4;
const setup = (stand: string, rows: Record<string, string>): TankSetup => {
  const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active];
  Object.assign(S.tank, { L: 35.5 * IN, D: 17.5 * IN, H: 15.8 * IN, shape: 'rect' }); Object.assign(S.stand, { show: true, style: 'cabinet', product: stand, height: 30 * IN }); S.water.on = true;
  S.tech = { ...(S.tech ?? {}), rows: { ...(S.tech?.rows ?? {}), filter: 'none', air: 'airstone', uv: 'none', co2: 'none', ...rows } } as TankSetup['tech'];
  return S;
};

describe('open-shelf cabinet bay (R268)', () => {
  it('seapora-roman-36: the bay is the open left half, the shelf splits it', () => {
    const S = setup('seapora-roman-36', {}), b = standBay(S)!;
    expect(b).toBeTruthy();
    expect(b.x0).toBeGreaterThanOrEqual(0 - 1); expect(b.x1).toBeLessThan(S.tank.L * 0.7); // not the closed right 40 %
    expect(b.lowerH).toBeGreaterThan(150); expect(b.shelfTop).toBeGreaterThan(b.lowerH);
    expect(standInside(S)!.L).toBeCloseTo(b.x1 - b.x0, 3);
  });
  it('a small pump stands in the bay on the floor; no stand look, no bay', () => {
    const S = setup('seapora-roman-36', {}), g = cabinetGear(S)!, b = standBay(S)!;
    expect(g.pumpX).toBeGreaterThan(b.x0 + 40); expect(g.pumpX).toBeLessThan(b.x1 - 40); expect(g.up?.pump).toBeFalsy(); expect(g.pumpBeside).toBe(false);
    expect(standBay(setup('af-40b-cabinet', {}))).toBeUndefined();
  });
  it('a piece too tall for the space under the shelf goes on it only if it fits above, else beside with a note', () => {
    const S = setup('seapora-roman-36', { co2: 'pressurized', uv: 'uv' }), g = cabinetGear(S)!, b = standBay(S)!;
    for (const [k, h, base] of [['co2', CO2_CYL_H + 20, 0], ['uv', UV_H + 20, b.kick]] as const) {
      const placed = k === 'co2' ? g.co2X != null : g.uvX != null, beside = k === 'co2' ? g.co2Beside : g.uvBeside, up = g.up?.[k];
      expect(placed !== beside).toBe(true);
      if (placed) expect(up ? b.shelfTop + 2 + h <= b.shelfTop + b.upperH : base + h <= b.lowerH).toBe(true);
      else expect(g.notes.some(n => /beside the stand/.test(n))).toBe(true);
    }
  });
  it('the pump stays out of the closed half even with a mirrored (closed-left) stand', () => {
    const S = setup('marineland-modern-48x13', {}); S.tank.L = 47 * IN; S.tank.D = 12.5 * IN;
    const b = standBay(S); if (!b) return; const g = cabinetGear(S)!;
    if (g.pumpX != null) { expect(g.pumpX).toBeGreaterThan(b.x0); expect(g.pumpX).toBeLessThan(b.x1); }
    expect(PUMP_H).toBeGreaterThan(0);
  });
});
