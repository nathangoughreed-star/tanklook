// PX1 option A (`?po1=fishu`): per-fish uniform record. The shared fish uniforms seen by every mesh draw must be IDENTICAL with the flag on and off, for any draw order
// (meshes of one fish consecutive, interleaved with other fish, a fish with no anatomy between two fish with anatomy), across several render calls.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { SWIM, hookCalm, FISHU } from '../src/render/swim';
import { MOUTH_U } from '../src/render/mouth';
import { FINART, FINART_U } from '../src/render/finArt';
import { fishuFor } from '../src/render/po1';

const mkRoot = (seed: number, anat: boolean) => {
  const root = new THREE.Group(), r = (k: number) => Math.sin(seed * 12.9898 + k * 78.233) * 0.5 + 0.5;
  const ud = root.userData; ud.calm = r(1) * 1.4; ud.breath = r(2); ud.beatT = r(3) * 9; ud.bend = r(4); ud.und = r(5); ud.curl = r(6); ud.ss = r(7); ud.dip = r(8); ud.fold = r(9); ud.flare = r(10); ud.thrust = r(11) * 2 - 1;
  ud.finAmp = r(12); ud.finCalm = r(13); ud.pelvicAmp = r(14); ud.headWhip = r(15); ud.headWhipHz = 2 + r(16) * 6; ud.contact = r(17) > 0.5 ? r(18) : 0; ud.contactN = [r(19) - 0.5, 1, r(20) - 0.5]; ud.restY = r(21) * 0.2; ud.dfold = r(22);
  ud.gape = r(23); ud.oper = r(24); ud.protr = r(25); ud.throat = r(26); ud.branchio = r(27); ud.pecBrake = r(28); ud.pecTurn = r(29) * 2 - 1; ud.pecRev = r(30);
  ud.roam = { spec: { len: 10 + seed, id: seed } }; root.position.set(seed * 3, seed, -seed); root.quaternion.setFromEuler(new THREE.Euler(0.1 * seed, 0.2 * seed, 0.3));
  if (anat) { const a = new Float32Array(45); for (let i = 0; i < 45; i++) a[i] = r(40 + i + seed); ud.moA = a; }
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()); m.material.userData.swim = true; root.add(m); }
  hookCalm(root); return root;
};
const snap = () => {
  const o: number[] = [];
  for (const k of Object.keys(SWIM).sort()) { const x = (SWIM as Record<string, { value: unknown }>)[k].value as number | { elements?: number[]; toArray?: () => number[] }; if (typeof x === 'number') o.push(x); else if (x.elements) o.push(...x.elements); else o.push(...x.toArray!()); }
  for (const k of Object.keys(FINART_U).sort()) o.push((FINART_U as Record<string, { value: number }>)[k].value);
  return o;
};
const meshesOf = (r: THREE.Object3D) => r.children as THREE.Mesh[];
const runOrder = (roots: THREE.Group[], order: [number, number][], frame: number) => {
  const renderer = { info: { render: { frame } } }, out: number[][] = [];
  for (const [f, m] of order) { const me = meshesOf(roots[f])[m]; me.onBeforeRender(renderer as never, null as never, null as never, null as never, me.material as never, null as never); out.push(snap()); }
  return out;
};

describe('fishu', () => {
  it('parses the flag only for po1=fishu', () => {
    expect(fishuFor('?po1=fishu')).toBe(true); expect(fishuFor('?po1=gov20,fishu')).toBe(true); expect(fishuFor('?po1=gov20')).toBe(false); expect(fishuFor('')).toBe(false); expect(FISHU.on).toBe(false);
  });
  it('a draw trace with the flag on equals the trace with it off (interleaved fish, a no-anatomy fish between two anatomy fish, several frames, AX1 flag on)', () => {
    const was = FINART.on; FINART.on = true; FINART.now = () => 5;
    const roots = [mkRoot(1, true), mkRoot(2, false), mkRoot(3, true), mkRoot(4, true), mkRoot(5, false)];
    const orders: [number, number][][] = [
      [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2], [4, 0], [4, 1], [4, 2]], // fish by fish
      [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], // layer by layer: every neighbour a different fish
      [[2, 0], [0, 0], [0, 1], [1, 0], [2, 1], [1, 1], [3, 0], [3, 1], [0, 2], [4, 0], [2, 2], [4, 1], [1, 2], [3, 2], [4, 2]], // mixed
    ];
    try {
      for (let frame = 1; frame <= 6; frame++) {
        const order = orders[frame % 3]; FINART.now = () => 5 + frame * 0.016;
        if (frame % 2) roots[2].userData.moA = undefined; else roots[2].userData.moA = new Float32Array(45).fill(0.3);
        for (const r of roots) r.userData.calm = (r.userData.calm as number) * 0.9 + 0.05; // the sims move the pose between render calls
        FISHU.on = false; const off = runOrder(roots, order, 100 + frame * 2);
        FISHU.on = true; const on = runOrder(roots, order, 101 + frame * 2); // a different render call: records are recomputed
        expect(on).toEqual(off);
        FISHU.on = false;
      }
    } finally { FISHU.on = false; FINART.on = was; }
  });
  it('without a renderer argument it recomputes every mesh (no caching)', () => {
    const roots = [mkRoot(7, true), mkRoot(8, true)];
    const call = (f: number, m: number) => { const me = meshesOf(roots[f])[m]; me.onBeforeRender(undefined as never, null as never, null as never, null as never, me.material as never, null as never); return snap(); };
    FISHU.on = false; const off = [call(0, 0), call(1, 0), call(0, 1)];
    FISHU.on = true; const on = [call(0, 0), call(1, 0), call(0, 1)]; FISHU.on = false;
    expect(on).toEqual(off);
  });
  it('a MOUTH_U matrix written for one fish is rewritten for the next (anatomy identity change)', () => {
    const roots = [mkRoot(9, true), mkRoot(10, true)]; FISHU.on = true;
    try {
      runOrder(roots, [[0, 0], [1, 0], [0, 1]], 500);
      expect(Array.from(MOUTH_U.uMoR.value.elements)).toEqual(Array.from((roots[0].userData.moA as Float32Array).subarray(12, 28)));
    } finally { FISHU.on = false; }
  });
});
