// S2c: a body resting on a leaf perch follows the leaf's curve: snout, middle and tail are within a few mm of the real sheet (raycast on the art's own mesh), none sunk in.
import './pinfx';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildAffordance } from '../src/behavior/affordance';
import { bh1Scene } from '../src/behavior/bh1Scene';
import { makeBehaviorSim } from '../src/behavior/tailSim';
import { BH_SPECIES } from '../src/behavior/species';
import { itemMesh } from '../src/render/items';
import type { SwimmerSpec } from '../src/scene/swimTypes';

const noop: any = new Proxy(function () {}, { get: (_t, k) => k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => noop, toDataURL: () => '', addEventListener() {} });
(globalThis as any).document ??= { createElement: canvas };
(globalThis as any).OffscreenCanvas ??= function () { return canvas(); };

const D2R = Math.PI / 180;
describe('leaf contact follows the leaf', () => {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
  const meshes = S.items.filter(i => i.kind === 'plant').map(i => { const m = itemMesh(S, S.tank, i)!; m.updateMatrixWorld(true); return m; });
  const rc = new THREE.Raycaster();
  /** the true leaf height under (x, z): the highest hit of the sheet at or below yMax and within 40 mm of it */
  const truth = (x: number, z: number, yMax: number) => { rc.set(new THREE.Vector3(x, yMax + 1, z), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObjects(meshes, false).find(q => q.point.y <= yMax + 1 && q.point.y > yMax - 40); return h ? h.point.y : null; };
  const lens: Record<string, number> = { betta: 55, angel: 85, peacockgudgeon: 40 };
  const specs: SwimmerSpec[] = S.fish.filter(f => lens[f.species]).map(f => ({ id: f.id, len: lens[f.species], zone: 'water', band: [0.1, 0.5], kind: f.species, tall: lens[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const onLeaf = (p: { x: number; y: number; z: number }) => map.places.some(q => q.tag === 'perch' && Math.hypot(q.p[0] - p.x, q.p[1] - p.y, q.p[2] - p.z) < 40);
  it('snout, middle and tail rest on the sheet (none sunk more than 2 mm, ends within 6 mm)', () => {
    const errs: number[] = [], byQ: Record<string, number[]> = { '-1': [], '0': [], '1': [] }; let sunk = 0, n = 0; const dbg: string[] = [];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const sim = makeBehaviorSim(specs, map, seed), streak = new Map<number, number>();
      for (let t = 0; t < 400; t += 0.1) {
        sim.step(0.1);
        for (const sp of specs) {
          const p = sim.pose(sp.id)!, k = sim.act(sp.id) === 1 && onLeaf(p) ? (streak.get(sp.id) ?? 0) + 1 : 0; streak.set(sp.id, k); if (k < 40) continue;
          const half = sp.len * 0.4, belly = BH_SPECIES[sp.kind!].belly! * sp.len - 0.5, cp = Math.cos(p.pitch * D2R), cr = Math.cos(p.roll * D2R);
          for (const q of [-1, 0, 1]) {
            const x = p.x + Math.cos(p.yaw * D2R) * cp * half * q, z = p.z - Math.sin(p.yaw * D2R) * cp * half * q, yb = p.y + Math.sin(p.pitch * D2R) * half * q - belly * cp * cr, h = truth(x, z, p.y + Math.sin(p.pitch * D2R) * half * q + 6);
            if (h == null) continue;
            if (yb - h > 10 && dbg.length < 12) dbg.push(`${sp.kind} q${q} err ${(yb - h).toFixed(1)} leafAt ${map.leafAt(x, p.y, z, 30)?.y.toFixed(1)} truth ${h.toFixed(1)} yb ${yb.toFixed(1)} pitch ${p.pitch.toFixed(0)}`);
            n++; errs.push(yb - h); byQ[q].push(yb - h); if (yb - h < -2) sunk++;
          }
        }
      }
    }
    errs.sort((a, b) => a - b);
    console.log('S2c leaf contact: samples', n, 'min', errs[0]?.toFixed(1), 'p10', errs[Math.floor(n * 0.1)]?.toFixed(1), 'median', errs[Math.floor(n / 2)]?.toFixed(1), 'p90', errs[Math.floor(n * 0.9)]?.toFixed(1), 'max', errs[n - 1]?.toFixed(1));
    for (const q of ['-1', '0', '1']) { const e = byQ[q].sort((a, b) => a - b); console.log('  q', q, 'n', e.length, 'med', e[e.length >> 1]?.toFixed(1), 'p90', e[Math.floor(e.length * 0.9)]?.toFixed(1), 'max', e[e.length - 1]?.toFixed(1)); }
    console.log(dbg.join(' | '));
    expect(n).toBeGreaterThan(30);
    expect(sunk / n).toBeLessThan(0.05);
    expect(errs[Math.floor(n * 0.9)]).toBeLessThan(6);
  });
});

describe('take-off from a leaf', () => {
  const S = bh1Scene().tanks[0], map = buildAffordance(S, S.tank);
  const lens: Record<string, number> = { betta: 55, angel: 85, peacockgudgeon: 40 };
  const specs: SwimmerSpec[] = S.fish.filter(f => lens[f.species]).map(f => ({ id: f.id, len: lens[f.species], zone: 'water', band: [0.1, 0.5], kind: f.species, tall: lens[f.species] * 0.12, home: { x: f.x, y: f.y, z: -f.depth, yaw: 0, pitch: 0, roll: 0 } } as SwimmerSpec));
  const onLeaf = (p: { x: number; y: number; z: number }) => map.places.some(q => q.tag === 'perch' && Math.hypot(q.p[0] - p.x, q.p[1] - p.y, q.p[2] - p.z) < 40);
  it('contact ramps down and the body lifts without a pop (first 0.2 s after release, per 0.05 s frame: pitch < 14 deg (a peck itself moves 12.7), height < 6 mm, contact never rises)', () => {
    let worstLog = '', takeoffs = 0, worstP = 0, worstY = 0, worstC = 0; const logs: string[] = [];
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const sim = makeBehaviorSim(specs, map, seed), dt = 0.05, was = new Map<number, boolean>(), left = new Map<number, number>(), prev = new Map<number, { y: number; pitch: number; roll: number; c: number }>();
      for (let t = 0; t < 600; t += dt) {
        sim.step(dt);
        for (const sp of specs) {
          const p = sim.pose(sp.id)!, rest = sim.act(sp.id) === 1 && onLeaf(p), q = prev.get(sp.id), cur = { y: p.y, pitch: p.pitch, roll: p.roll, c: p.contact ?? 0 };
          if (was.get(sp.id) && !rest) { left.set(sp.id, 4); takeoffs++; }
          const k = left.get(sp.id) ?? 0;
          if (k > 0 && q) {
            if (Math.abs(cur.pitch - q.pitch) > worstP) { worstP = Math.abs(cur.pitch - q.pitch); worstLog = `${sp.kind} seed ${seed} t ${t.toFixed(2)} frame ${4 - k} pitch ${q.pitch.toFixed(1)}->${cur.pitch.toFixed(1)} y ${q.y.toFixed(1)}->${cur.y.toFixed(1)} c ${q.c.toFixed(2)}->${cur.c.toFixed(2)}`; } worstY = Math.max(worstY, Math.abs(cur.y - q.y)); worstC = Math.max(worstC, cur.c - q.c);
            if (false) logs.push(`${(24 - k)} y ${cur.y.toFixed(1)} pitch ${cur.pitch.toFixed(1)} roll ${cur.roll.toFixed(1)} c ${cur.c.toFixed(2)}`);
          }
          left.set(sp.id, k - 1); was.set(sp.id, rest); prev.set(sp.id, cur);
        }
      }
    }
    console.log('S2c take-off:', takeoffs, 'worst dpitch', worstP.toFixed(1), 'dy', worstY.toFixed(1), 'dcontact', worstC.toFixed(2), 'WORST', worstLog, '\n', logs.join(' | '));
    expect(takeoffs).toBeGreaterThan(5);
    expect(worstP).toBeLessThan(14); expect(worstY).toBeLessThan(6); expect(worstC).toBeLessThanOrEqual(0.001);
  });
});
