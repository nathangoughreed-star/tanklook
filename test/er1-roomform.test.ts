import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FORM, formColors, roomContact, roomForm } from '../src/render/roomLight';
import { FX_DEFAULT, parseFx } from '../src/render/fx';
import { FX_LABELS } from '../src/render/fxPrefs';

// ER1 (R387, investigation): four experiment switches, all off by default, and the pure parts behind them
const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const at = (nx: number, ny: number, nz: number, y = 500) => lum(roomForm(nx, ny, nz, y, 0, 1000, [1, 1, 1]));

describe('ER1 switches', () => {
  it('noink, roomform, roomwood and roomsoft exist, are ON by default (Nathan 2026-12-15), have labels, and turn off from ?fx=-name', () => {
    for (const k of ['noink', 'roomform', 'roomwood', 'roomsoft'] as const) {
      expect(FX_DEFAULT[k]).toBe(true); expect(FX_LABELS[k]?.label).toBeTruthy();
      expect(parseFx('-' + k)[k]).toBe(false); expect(parseFx('none')[k]).toBe(false); expect(parseFx('none,' + k)[k]).toBe(true);
    }
    expect(parseFx('-noink,-roomform,-roomwood,-roomsoft')).toEqual({ ...FX_DEFAULT, noink: false, roomform: false, roomwood: false, roomsoft: false });
  });
});

describe('roomForm (soft daylight form, baked at build)', () => {
  it('the top is the brightest face, the underside and the side away from the window the darkest', () => {
    const top = at(0, 1, 0), front = at(0, 0, 1), left = at(-1, 0, 0), right = at(1, 0, 0), back = at(0, 0, -1), under = at(0, -1, 0);
    expect(top).toBeGreaterThan(front); expect(left).toBeGreaterThan(front); // the window is front-left: the left end is lit, the front a little less
    expect(front).toBeGreaterThan(right); expect(Math.abs(right - back)).toBeLessThan(0.03);
    expect(under).toBeLessThan(front);
  });
  it('faces that share a direction still separate: the foot of a part is darker than its middle, the underside warmer than the top', () => {
    expect(at(0, 0, 1, 20)).toBeLessThan(at(0, 0, 1, 600));
    const u = roomForm(0, -1, 0, 0, 0, 1000), t = roomForm(0, 1, 0, 1000, 0, 1000);
    expect(u[0] / u[2]).toBeGreaterThan(t[0] / t[2]); // warm floor bounce
  });
  it('colours stay in a sane range and keep the part colour in proportion', () => {
    const g = new THREE.BoxGeometry(60, 700, 60, 1, 6, 1), cols = formColors(g, new THREE.Color(0.5, 0.25, 0.1));
    expect(cols.length).toBe(g.attributes.position.count * 3);
    for (let i = 0; i < cols.length; i++) { expect(cols[i]).toBeGreaterThan(0); expect(cols[i]).toBeLessThan(1.5); }
    expect(FORM.key).toBeGreaterThan(0);
  });
});

describe('roomContact soft', () => {
  const stand = new THREE.Box3(new THREE.Vector3(-12, -790, -330), new THREE.Vector3(1244, -28, 12));
  const base = { stand, L: 1232, D: 318, y0: -28, y1: 362, floorY: -790, floor: true, wall: { side: 'back' as const, back: -368, left: -40, right: 1272 } };
  it('soft has more rings (smoother falloff), the same single mesh, and alpha 0..max', () => {
    const hard = roomContact(base)!, soft = roomContact({ ...base, soft: true })!;
    expect(soft.geometry.getAttribute('position').count).toBeGreaterThan(hard.geometry.getAttribute('position').count);
    const c = soft.geometry.getAttribute('color'); let mx = 0, mn = 1; for (let i = 0; i < c.count; i++) { mx = Math.max(mx, c.getW(i)); mn = Math.min(mn, c.getW(i)); }
    expect(mn).toBe(0); expect(mx).toBeLessThan(0.6); expect(mx).toBeGreaterThan(0.3);
    expect(Array.isArray(soft.material)).toBe(false); expect(soft.userData.room).toBe(true);
  });
  it('soft off is the shipped geometry (4 rects x 36 points)', () => {
    expect(roomContact(base)!.geometry.getAttribute('position').count).toBe(4 * 36);
  });
});

describe('soft door gap (roomform)', async () => {
  const { doorEdgeK } = await import('../src/render/build');
  it('darkest at the door edge, none from the reach inward, smooth between, and never a black line', () => {
    expect(doorEdgeK(0, 0.65)).toBeCloseTo(0.35, 5); expect(doorEdgeK(30, 0.65)).toBe(1); expect(doorEdgeK(500, 0.65)).toBe(1);
    expect(doorEdgeK(0, 0.65)).toBeGreaterThan(0.3);
    let prev = 0; for (let d = 0; d <= 30; d += 3) { const k = doorEdgeK(d, 0.65); expect(k).toBeGreaterThanOrEqual(prev); prev = k; }
  });
});
