import { describe, it, expect, beforeEach } from 'vitest';
import { DETAIL, DK, dk, skip, DSTAT, weight, projPx, projPxOrtho, smooth01, CAPS, detailPrep } from '../src/render/detailAlloc';
import { MOUTH_U, mouthDraw } from '../src/render/mouth';
import { BREATHE, breathChannels } from '../src/render/breathDrive';
import { LIPS, LIP_U, lipDraw } from '../src/render/lipDrive';
import { MOUTH, pack } from '../src/data/mouthAnatomy';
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

  // AX2 run 2 (PX2 cost model): the allocation must actually skip work.
  const fakeR = (frame: number) => ({ info: { render: { frame } }, getViewport: (v: THREE.Vector4) => v.set(0, 0, 986, 802), getPixelRatio: () => 1 });
  const cam = (() => { const c = new THREE.PerspectiveCamera(45, 1, 0.1, 1000); c.position.set(0, 0, 100); c.updateMatrixWorld(); return c; })();
  it('projected size is computed once per fish per render call; later meshes copy the weights; another fish in between does not corrupt them', () => {
    DETAIL.on = true;
    const a = new THREE.Group(), b = new THREE.Group(); a.userData = { moTl: 300, roam: { spec: { len: 300 } } }; b.userData = { moTl: 30, roam: { spec: { len: 30 } } };
    const r = fakeR(7), f0 = DSTAT.full, h0 = DSTAT.hit;
    detailPrep(a, r, cam); const wa = { ...DK }; detailPrep(b, r, cam); const wb = { ...DK };
    expect(wa.jaw).toBeGreaterThan(wb.jaw);
    for (let i = 0; i < 10; i++) { detailPrep(a, r, cam); expect({ ...DK }).toEqual(wa); detailPrep(b, r, cam); expect({ ...DK }).toEqual(wb); }
    expect(DSTAT.full - f0).toBe(2); expect(DSTAT.hit - h0).toBe(20);
    detailPrep(a, fakeR(8), cam); expect(DSTAT.full - f0).toBe(3); // a new render call recomputes
  });
  it('weight 0 skips the hook: fin brake state is not advanced, uniforms are 0; weight > 0 runs it', () => {
    FINART.on = true; FINART.force = 0.8; DETAIL.on = true;
    const ud: Record<string, unknown> = {}; DK.pec = 0; expect(skip('pec')).toBe(true); finDraw(ud); expect(FINART_U.uPecBrk.value).toBe(0); expect(ud.fbT).toBeUndefined();
    DK.pec = 0.5; expect(skip('pec')).toBe(false); finDraw(ud); expect(ud.fbT).toBeDefined(); expect(FINART_U.uPecBrk.value).toBeCloseTo(0.4, 6);
    DETAIL.on = false; DK.pec = 0; expect(skip('pec')).toBe(false); // flag off never skips
  });
  it('mouthDraw: a skipped breathe / strike gives exactly the output the multiply-by-zero path gave; barbels skip to 0', () => {
    const ud = { moA: pack(MOUTH.oscar, true), moTl: 300, gape: 0.3, oper: 0.1, protr: 0.2, throat: 0.05, strikeT0: 0 };
    BREATHE.on = true; BREATHE.now = () => 0.37; DETAIL.on = true; DK.gill = 0; DK.jaw = 0; mouthDraw(ud as Record<string, unknown>);
    expect(MOUTH_U.uMoK.value.toArray()).toEqual([0.3, 0.1, 0.2, 0.05]);
    expect((ud as Record<string, unknown>).brPh).toBeUndefined(); // the pump did not run at all
    LIPS.on = true; LIP_U.uBrb.value = 9; DK.lips = 0; lipDraw({ dig: 1 }); expect(LIP_U.uBrb.value).toBe(0);
    BREATHE.on = false; LIPS.on = false; DETAIL.on = false;
  });
  it('breath pump memo: the same clock tick returns the same channels; a new tick moves them', () => {
    BREATHE.on = true; BREATHE.tempC = 25; BREATHE.legacy = false; const ud: Record<string, unknown> = { moTl: 100, moArt: 'oscarb' }, A = [0, 0, 0], B = [0, 0, 0];
    BREATHE.now = () => 3.1; breathChannels(ud, A); const ph = ud.brPh; breathChannels(ud, B); expect(B).toEqual(A); expect(ud.brPh).toBe(ph);
    BREATHE.now = () => 3.3; breathChannels(ud, B); expect(B).not.toEqual(A);
    BREATHE.on = false; BREATHE.tempC = 25;
  });
});
