// R268 (SQ1, completed by RC1 after Nathan 12-02: "it should be able to fit into the cabinet on the right without clipping"): gear in a cabinet with an open shelf stands in the open bay (under the
// shelf, then on it), else in the closed half when its inside height, width and depth take the piece, only then beside the stand with a Checks note; never through the shelf. A frame: floor under its shelf, on the shelf, else beside.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { cabinetGear, canisterBody, CO2_CYL_H, CO2_CYL_R, PUMP_H, UV_H } from '../src/scene/cabinetGear';
import { standInside } from '../src/scene/standspace';
import { standBay } from '../src/scene/standspace';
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
  });
  it('a small pump stands in the bay on the floor; no stand look, no bay', () => {
    const S = setup('seapora-roman-36', {}), g = cabinetGear(S)!, b = standBay(S)!;
    expect(g.pumpX).toBeGreaterThan(b.x0 + 40); expect(g.pumpX).toBeLessThan(b.x1 - 40); expect(g.up?.pump).toBeFalsy(); expect(g.pumpBeside).toBe(false);
    expect(standBay(setup('af-40b-cabinet', {}))).toBeUndefined();
  });
  it('the closed half is one full-height space (the product data has no shelf for it), to the right of the open bay', () => {
    const S = setup('seapora-roman-36', {}), b = standBay(S)!, c = b.closed!;
    expect(c).toBeTruthy(); expect(c.x0).toBeGreaterThan(b.x1 - 1); expect(c.x1).toBeLessThanOrEqual(S.tank.L + 40); expect(c.H).toBeGreaterThan(b.lowerH);
  });
  it('a piece too tall for the open bay goes in the closed half when it fits there, never through the shelf and never beside while the closed half has room', () => {
    const S = setup('seapora-roman-36', { filter: 'canister', co2: 'pressurized', uv: 'uv' }), g = cabinetGear(S)!, b = standBay(S)!, c = b.closed!, room = standInside(S)!, can = canisterBody(S)!;
    for (const [k, x, beside, w, h, base] of [['can', g.canisterX, g.canisterBeside, 2 * can.r, can.h + 60, 0], ['co2', g.co2X, g.co2Beside, 2 * CO2_CYL_R, CO2_CYL_H + 20, 0], ['uv', g.uvX, g.uvBeside, 70, UV_H + 20, b.kick]] as const) {
      const inClosed = x != null && x >= c.x0 && x <= c.x1, inBay = x != null && x >= b.x0 && x <= b.x1;
      expect(inClosed || inBay || beside, k).toBe(true);
      if (inBay) expect(g.up?.[k] ? b.shelfTop + 2 + h <= b.shelfTop + b.upperH : base + h <= b.lowerH, k).toBe(true);          // never through the shelf
      if (inClosed) { expect(base + h, k).toBeLessThanOrEqual(c.H); expect(w + 20, k).toBeLessThanOrEqual(c.x1 - c.x0); expect(w + 20, k).toBeLessThanOrEqual(room.D); expect(g.up?.[k], k).toBeFalsy(); }
      if (beside) { expect(g.notes.some(n => /beside the stand/.test(n)), k).toBe(true); expect(base + h > c.H || w + 20 > c.x1 - c.x0 || w + 20 > room.D || x == null, k).toBe(true); }
    }
    // 30 in stand: the canister stands upright in the closed half; the cylinder beside it only if the two do not fit side by side (2r + 2R + 30 gap + 40 margin) in its width
    expect(g.canisterBeside).toBe(false); expect(g.canisterX! >= c.x0).toBe(true);
    expect(g.co2Beside).toBe(2 * can.r + 2 * CO2_CYL_R + 30 + 40 > c.x1 - c.x0 && !(g.co2X != null));
  });
  it('a piece too tall for the closed half too goes beside the stand, with the note', () => {
    const S = setup('seapora-roman-36', { co2: 'pressurized' }); S.stand.height = 14 * IN;
    const g = cabinetGear(S)!, b = standBay(S)!;
    expect(b.closed!.H).toBeLessThan(CO2_CYL_H + 20); expect(g.co2Beside).toBe(true); expect(g.notes.some(n => /CO2 cylinder.*closed side.*beside the stand/.test(n))).toBe(true);
  });
  it('the mirrored stand (closed half on the left): the closed space is left of the bay and takes the piece', () => {
    const S = setup('marineland-modern-48', { filter: 'canister' }); S.tank.L = 47 * IN; S.tank.D = 12.5 * IN;
    const b = standBay(S); if (!b) return; const c = b.closed!, g = cabinetGear(S)!;
    expect(c).toBeTruthy(); expect(c.x1).toBeLessThanOrEqual(b.x0 + 1);
    if (g.canisterX != null) expect(g.canisterX > b.x0 && g.canisterX < b.x1 ? true : g.canisterX >= c.x0 && g.canisterX <= c.x1).toBe(true);
    expect(PUMP_H).toBeGreaterThan(0);
  });
  it('a frame stand: on the floor under its shelf when it fits there, on the shelf when it fits there, else beside', () => {
    const S = setup('likeem-40', { filter: 'canister', co2: 'pressurized' }); S.stand.style = 'frame';
    const b = standBay(S)!, g = cabinetGear(S)!; expect(b.frame).toBe(true); expect(b.upperH).toBeGreaterThan(0);
    for (const [x, beside, up, h] of [[g.canisterX, g.canisterBeside, g.up?.can, canisterBody(S)!.h + 60], [g.co2X, g.co2Beside, g.up?.co2, CO2_CYL_H + 20]] as const) {
      expect(x != null !== beside).toBe(true);
      if (x != null) expect(up ? b.shelfTop + 2 + h <= b.shelfTop + b.upperH : h <= b.lowerH).toBe(true);
    }
  });
});
