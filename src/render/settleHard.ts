// GZ1 (R220): a sucker-mouth grazer (bristlenose, oto, hillstream) placed on hardscape lay on the placement height field, which on a round limb leaves the
// mouth floating off the wood. Once per build, after the exact shapes have loaded, tip it onto the true surface under its snout and put the snout's belly
// point ON it. No per-frame work; the mesh keeps the settled pose until the layout changes (the fish is rebuilt then).
import * as THREE from 'three';
import { hardFor, settled } from './hardSurface';
import type { SwimWorld } from './swimWorld';

const UP = new THREE.Vector3(0, 1, 0);
/** `m` rests on a surface with its belly k mm below its origin (along its own up); its snout is at +x. */
export function settleOnHard(m: THREE.Object3D, world: SwimWorld, w: number, k: number) {
  hardFor(world, hard => {
    const n: [number, number, number] = [0, 1, 0], V = THREE.Vector3;
    m.updateMatrixWorld(true);
    const at = (u: number, v: number) => new V(u * w, -k, v * w).applyMatrix4(m.matrixWorld);
    const qn = at(0.46, 0), hd = hard(qn.x, qn.y, qn.z, n);
    if (hd >= 47 || Math.abs(hd) > w * 0.5) return; // not on a placed piece: leave it as placed
    const hv = new V(n[0], n[1], n[2]).normalize(), cur = new V(0, 1, 0).applyQuaternion(m.quaternion);
    if (cur.angleTo(hv) < 1.05) m.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(cur, hv)); // tip onto the surface (at most 60 deg from how it was laid)
    m.updateMatrixWorld(true);
    const q2 = at(0.46, 0), d2 = hard(q2.x, q2.y, q2.z, n); // after the tilt: bring the snout belly point to the surface, a hair off
    m.position.addScaledVector(hv, -(d2 - 0.3));
    m.updateMatrixWorld(true);
    let low = 1e9; // nothing of the belly in the wood: lift along the normal by the deepest point
    for (const u of [-0.4, -0.2, 0, 0.2, 0.4]) for (const v of [-0.2, 0, 0.2]) { const q = at(u, v); low = Math.min(low, hard(q.x, q.y, q.z, n)); }
    if (low < -0.5) m.position.addScaledVector(hv, Math.min(-low, w * 0.15));
    m.updateMatrix(); m.updateMatrixWorld(true);
    settled.redraw?.();
  });
  void UP;
}
