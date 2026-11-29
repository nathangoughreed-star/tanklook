import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { roomContact, RR_CONTACT } from '../src/render/roomLight';
import { FX_DEFAULT, parseFx } from '../src/render/fx';

// plan RR2 (fx roomcontact): one mesh of soft rectangles in vertex alpha
const stand = new THREE.Box3(new THREE.Vector3(-12, -790, -330), new THREE.Vector3(1244, -28, 12));
const base = { stand, L: 1232, D: 318, y0: -28, y1: 362, floorY: -790, floor: true, wall: { side: 'back' as const, back: -368, left: -40, right: 1272 } };
const alphas = (m: THREE.Mesh) => { const c = m.geometry.getAttribute('color'); return Array.from({ length: c.count }, (_, i) => c.getW(i)); };

describe('roomContact', () => {
  it('is one mesh, unlit, hidden with the room in AR', () => {
    const m = roomContact(base)!;
    expect(m).toBeTruthy();
    expect(m.userData.nolight).toBe(true);
    expect(m.userData.room).toBe(true);
    expect(Array.isArray(m.material)).toBe(false);
    expect(m.geometry.getAttribute('color').itemSize).toBe(4);
  });
  it('has floor, seam, wall and wall-floor rects; alpha never above the strongest core', () => {
    const m = roomContact(base)!, a = alphas(m);
    expect(m.geometry.getAttribute('position').count).toBe(4 * 36);
    expect(Math.max(...a)).toBeLessThanOrEqual(Math.max(RR_CONTACT.floor, RR_CONTACT.seam, RR_CONTACT.wall, RR_CONTACT.corner) + 1e-6);
    expect(Math.min(...a)).toBe(0);
  });
  it('a wall far away casts (nearly) nothing, and no wall / stand / floor means nothing', () => {
    const far = roomContact({ ...base, wall: { ...base.wall, back: -5000 } })!;
    expect(far.geometry.getAttribute('position').count).toBe(3 * 36); // the wall rect drops out (strength under the cut)
    expect(roomContact({ ...base, stand: null, wall: null, floor: false })).toBeNull();
  });
  it('the shadow lies on the floor under the stand', () => {
    const m = roomContact({ ...base, wall: null })!, p = m.geometry.getAttribute('position');
    const ys = new Set(Array.from({ length: p.count }, (_, i) => Math.round(p.getY(i))));
    expect(ys.has(-789)).toBe(true); // floor
    expect(ys.has(-28)).toBe(true); // seam on the stand top
  });
  it('fx keys ship on (Nathan 2026-11-29) and parse', () => {
    expect(FX_DEFAULT.roomlight).toBe(true);
    expect(FX_DEFAULT.roomcontact).toBe(true);
    expect(parseFx('-roomlight').roomlight).toBe(false);
    expect(parseFx('roomlight,roomcontact').roomlight).toBe(true);
    expect(parseFx('none').roomcontact).toBe(false);
  });
});
