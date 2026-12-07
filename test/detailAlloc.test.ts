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
  it('weight 0: the fin uniforms are 0 but the brake history still advances (no skipped state); flag off never skips', () => {
    FINART.on = true; FINART.force = null; DETAIL.on = true;
    const ud: Record<string, unknown> = { calm: 1 }; DK.pec = 0; expect(skip('pec')).toBe(true); FINART.now = () => 1; finDraw(ud); expect(FINART_U.uPecBrk.value).toBe(0); expect(ud.fbT).toBe(1);
    DETAIL.on = false; expect(skip('pec')).toBe(false);
  });
  it('TRAJECTORY (ChatGPT review 7487313740): a brake while culled, then visible: history and output match the never-culled path exactly', () => {
    // fish A is culled (weight 0) for 0.5-2.0 s then ramps in; fish B is the no-detail reference (always weight 1). Both get the same calm stream: cruise, a hard brake at 1.0 s (inside the culled window), recovery.
    FINART.on = true; FINART.force = null; FINART.turn = null; FINART.rev = null;
    const A: Record<string, unknown> = {}, B: Record<string, unknown> = {}; let maxState = 0, maxOut = 0, sawFlare = false;
    for (let i = 0; i <= 400; i++) {
      const t = i * 0.01, calm = t < 1.0 ? 1 : t < 1.1 ? 0.2 : t < 1.6 ? 0.25 : 0.9; FINART.now = () => t; A.calm = B.calm = calm;
      const w = t < 2.0 ? 0 : Math.min(1, (t - 2.0) / 1.0); // culled for the whole brake, ramps in afterwards
      DETAIL.on = false; finDraw(B); const ub = FINART_U.uPecBrk.value;
      DETAIL.on = true; DK.pec = w; finDraw(A); const ua = FINART_U.uPecBrk.value;
      maxState = Math.max(maxState, Math.abs((A.fbB as number) - (B.fbB as number)), Math.abs((A.fbP as number) - (B.fbP as number)));
      maxOut = Math.max(maxOut, Math.abs(ua - ub * w)); if (t > 2.0 && ua > 0.01) sawFlare = true;
    }
    expect(maxState).toBe(0); expect(maxOut).toBeLessThan(1e-12); // bounded difference: zero (state bit-identical, output = reference x weight)
    expect(sawFlare).toBe(true); // the scenario is not vacuous: the reference brake is still flaring when the fish ramps in (the old skip lost it)
  });
  it('TRAJECTORY: breathing phase with a rest transition and a temperature change while culled matches the never-culled phase exactly; output = reference x weight', () => {
    BREATHE.on = true; BREATHE.legacy = false;
    const mk = () => ({ moA: pack(MOUTH.oscar, true), moTl: 300, moArt: 'oscarb', breath: 0 }) as Record<string, unknown>; const A = mk(), B = mk(); A.brPh = B.brPh = 1.3;
    let maxPh = 0, maxOut = 0;
    for (let i = 0; i <= 600; i++) {
      const t = i * 0.01; BREATHE.now = () => t; BREATHE.tempC = t < 3 ? 25 : 30; A.breath = B.breath = t > 1.5 && t < 4 ? 1 : 0; // rest from 1.5 s to 4 s, warming at 3 s
      const w = t < 3.5 ? 0 : Math.min(1, (t - 3.5) / 1.0);
      DETAIL.on = false; mouthDraw(B); const kb = MOUTH_U.uMoK.value.toArray();
      DETAIL.on = true; DK.gill = w; mouthDraw(A); const ka = MOUTH_U.uMoK.value.toArray();
      maxPh = Math.max(maxPh, Math.abs((A.brPh as number) - (B.brPh as number)));
      for (let c of [0, 1, 3]) maxOut = Math.max(maxOut, Math.abs(ka[c] - kb[c] * w));
    }
    expect(maxPh).toBe(0); expect(maxOut).toBeLessThan(1e-12); BREATHE.on = false; BREATHE.tempC = 25; DETAIL.on = false;
  });
  it('mouthDraw at weight 0: a skipped strike gives the pose-only output; stateless barbels skip to 0', () => {
    const ud = { moA: pack(MOUTH.oscar, true), moTl: 300, gape: 0.3, oper: 0.1, protr: 0.2, throat: 0.05, strikeT0: 0 };
    BREATHE.on = false; DETAIL.on = true; DK.gill = 0; DK.jaw = 0; mouthDraw(ud as Record<string, unknown>);
    expect(MOUTH_U.uMoK.value.toArray()).toEqual([0.3, 0.1, 0.2, 0.05]);
    LIPS.on = true; LIP_U.uBrb.value = 9; DK.lips = 0; lipDraw({ dig: 1 }); expect(LIP_U.uBrb.value).toBe(0);
    LIPS.on = false; DETAIL.on = false;
  });
  it('breath pump memo: the same clock tick returns the same channels; a new tick moves them', () => {
    BREATHE.on = true; BREATHE.tempC = 25; BREATHE.legacy = false; const ud: Record<string, unknown> = { moTl: 100, moArt: 'oscarb' }, A = [0, 0, 0], B = [0, 0, 0];
    BREATHE.now = () => 3.1; breathChannels(ud, A); const ph = ud.brPh; breathChannels(ud, B); expect(B).toEqual(A); expect(ud.brPh).toBe(ph);
    BREATHE.now = () => 3.3; breathChannels(ud, B); expect(B).not.toEqual(A);
    BREATHE.on = false; BREATHE.tempC = 25;
  });
});
