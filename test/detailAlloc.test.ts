import { describe, it, expect, beforeEach } from 'vitest';
import { DETAIL, DK, dk, weight, projPx, projPxOrtho, smooth01, CAPS, detailPrep } from '../src/render/detailAlloc';
import { finDraw, FINART, FINART_U } from '../src/render/finArt';
import * as THREE from 'three';

beforeEach(() => { DETAIL.on = false; DETAIL.forcePx = null; for (const k of Object.keys(DK)) (DK as Record<string, number>)[k] = 1; FINART.on = false; FINART.force = null; FINART.turn = null; });

describe('detail allocation (R332, ?detail=1)', () => {
  it('flag off: dk is 1 whatever DK holds', () => { DK.pec = 0.2; expect(dk('pec')).toBe(1); DETAIL.on = true; expect(dk('pec')).toBe(0.2); });
  it('weight is monotone in size, 0 below lo, 1 above hi', () => {
    for (const c of Object.keys(CAPS) as (keyof typeof CAPS)[]) {
      let prev = -1; for (let px = 0; px <= 200; px += 1) { const w = weight(c, 500, px); expect(w).toBeGreaterThanOrEqual(prev); prev = w; }
      expect(weight(c, 500, CAPS[c].lo - 1)).toBe(0); expect(weight(c, 500, CAPS[c].hi + 1)).toBe(1);
    }
  });
  it('no popping: one pixel of size never moves a weight by more than 0.1', () => {
    for (const c of Object.keys(CAPS) as (keyof typeof CAPS)[]) for (let px = 0; px < 200; px += 0.5) expect(Math.abs(weight(c, 500, px + 1) - weight(c, 500, px))).toBeLessThan(0.1);
  });
  it('anatomy tiers: a 30 mm fish has no jaw or barbels, a 100 mm fish has all', () => {
    expect(weight('jaw', 30, 500)).toBe(0); expect(weight('lips', 30, 500)).toBe(0); expect(weight('pec', 30, 500)).toBe(1); expect(weight('gill', 30, 500)).toBe(1);
    expect(weight('jaw', 100, 500)).toBe(1);
  });
  it('projected pixels: halves when the distance doubles, ortho scales with view height', () => {
    expect(projPx(10, 20, 45, 800) / projPx(10, 40, 45, 800)).toBeCloseTo(2, 6); expect(projPxOrtho(10, 100, 800)).toBeCloseTo(80, 6); expect(smooth01(0, 1, 0.5)).toBeCloseTo(0.5, 6);
  });
  it('detailPrep with a forced size sets the weights; no camera and no force leaves everything at 1', () => {
    const root = new THREE.Group(); root.userData = { moTl: 100, roam: { spec: { len: 10 } } };
    DETAIL.on = true; DETAIL.forcePx = 10; detailPrep(root, undefined, undefined); expect(DK.jaw).toBe(0); expect(DK.pec).toBe(0);
    DETAIL.forcePx = 500; detailPrep(root, undefined, undefined); expect(DK.jaw).toBe(1);
    DETAIL.forcePx = null; detailPrep(root, undefined, undefined); expect(DK.jaw).toBe(1);
  });
  it('finDraw scales the pec uniforms by the weight; flag off leaves them as before', () => {
    FINART.on = true; FINART.force = 0.8; FINART.turn = 0.5;
    DETAIL.on = false; finDraw({}); expect(FINART_U.uPecBrk.value).toBeCloseTo(0.8, 6); expect(FINART_U.uPecTurn.value).toBeCloseTo(0.5, 6);
    DETAIL.on = true; DK.pec = 0.5; finDraw({}); expect(FINART_U.uPecBrk.value).toBeCloseTo(0.4, 6); expect(FINART_U.uPecTurn.value).toBeCloseTo(0.25, 6);
  });
});
