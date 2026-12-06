// AX1 run 7: barbel sweep is opt-in and compiled out when off. Off = nothing read or written, no attribute, no patch; on = sweep follows dig / breath, sideways of the barbel.
import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { LIPS, LIPS_FORCE, LIP_U, lipDraw, addSweepAttr, barbelPatch, discGeometry, DISC, SWEEP } from '../src/render/lipDrive';
import fishSrc from '../src/render/fish3d.ts?raw';
import lightSrc from '../src/render/lighting.ts?raw';

describe('lipDrive', () => {
  beforeEach(() => { LIPS.on = false; LIPS_FORCE.v = null; LIP_U.uBrb.value = 0; LIPS.now = () => 1.3; });

  it('default is off', () => { expect(LIPS.on).toBe(false); });

  it('off: lipDraw reads and writes nothing, even while sifting', () => {
    const ud: Record<string, unknown> = { dig: 1, breath: 1 }; lipDraw(ud);
    expect(LIP_U.uBrb.value).toBe(0); expect(Object.keys(ud).sort()).toEqual(['breath', 'dig']);
  });

  it('on: idle fish do not sweep; sifting (dig) and grazing (breath) do, bounded by the amplitude', () => {
    LIPS.on = true; lipDraw({}); expect(LIP_U.uBrb.value).toBe(0);
    let mx = 0; for (const key of ['dig', 'breath']) { const ud: Record<string, unknown> = { [key]: 1 }; for (let i = 0; i < 200; i++) { LIPS.now = () => i * 0.01; lipDraw(ud); mx = Math.max(mx, Math.abs(LIP_U.uBrb.value)); } }
    expect(mx).toBeGreaterThan(SWEEP.amp * 0.9); expect(mx).toBeLessThanOrEqual(SWEEP.amp + 1e-9);
  });

  it('on: __lipsForce wins over state; half activity gives half amplitude', () => {
    LIPS.on = true; LIPS_FORCE.v = 0.5; let mx = 0; const ud: Record<string, unknown> = {};
    for (let i = 0; i < 200; i++) { LIPS.now = () => i * 0.01; lipDraw(ud); mx = Math.max(mx, Math.abs(LIP_U.uBrb.value)); }
    expect(mx).toBeGreaterThan(SWEEP.amp * 0.45); expect(mx).toBeLessThanOrEqual(SWEEP.amp * 0.5 + 1e-9);
  });

  it('addSweepAttr: root fixed, tip moves by the barbel length sideways (perpendicular to the axis and up)', () => {
    const g = new THREE.CylinderGeometry(0.25, 1, 1, 6, 1).translate(0, 0.5, 0), axis = new THREE.Vector3(0.35, -0.7, 0.62).normalize();
    const o = addSweepAttr(g, axis, 0.06), a = o.attributes.aBrb, pos = o.attributes.position;
    expect(a.itemSize).toBe(3); expect(g.attributes.aBrb).toBeUndefined(); // the shared geometry is not touched
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i)), y = pos.getY(i);
      if (y < 1e-6) expect(v.length()).toBeLessThan(1e-9); else if (Math.abs(y - 1) < 1e-6) { expect(v.length()).toBeCloseTo(0.06, 6); expect(v.dot(axis)).toBeCloseTo(0, 6); expect(v.y).toBeCloseTo(0, 6); }
    }
  });

  it('barbelPatch adds the attribute, the uniform and the displacement; nothing else', () => {
    const sh = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: '#include <common>\n#include <begin_vertex>' }; barbelPatch(sh);
    expect(sh.uniforms.uBrb).toBe(LIP_U.uBrb); expect(sh.vertexShader).toContain('attribute vec3 aBrb; uniform float uBrb;'); expect(sh.vertexShader).toContain('transformed += aBrb * uBrb;');
  });

  it('compile-out: fish3d only touches the barbel geometry and material under LIPS.on; the program key only changes for a lips material', () => {
    expect(fishSrc).toContain('if (LIPS.on) m.geometry = addSweepAttr('); expect(fishSrc).toContain('if (LIPS.on) { mat.userData.pre = barbelPatch; mat.userData.lips = true; }');
    expect(lightSrc).toContain("(this.userData.lips ? 'L' : '')");
  });

  it('oral disc: built only under LIPS.on; radial pulse offsets are zero on the y axis and grow outward', () => {
    expect(fishSrc).toContain("if (LIPS.on && (DISC[art] || DISC[art.replace(/b$/, '')])) {");
    expect(Object.keys(DISC).sort()).toEqual(['bristlenose', 'clownpleco', 'oto', 'pleco']);
    const g = discGeometry(0.05, 0.007, 0.04), a = g.attributes.aBrb, p = g.attributes.position; let mx = 0;
    for (let i = 0; i < p.count; i++) { expect(a.getY(i)).toBe(0); expect(a.getX(i)).toBeCloseTo(p.getX(i) * 0.25, 6); mx = Math.max(mx, Math.abs(a.getX(i))); }
    expect(mx).toBeCloseTo(0.0125, 4);
  });
});
