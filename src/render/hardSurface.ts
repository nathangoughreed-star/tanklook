// GZ1 (R220): the exact rock / wood shapes (behavior/affordance.ts hardDist) for the render side, loaded lazily in their own chunk and built once per
// tank layout. Used by the roam sim's pecks (roam.ts) and by the one-off settle of a clinger placed on hardscape (settleHard.ts). Never per frame.
import { worldKey, type SwimWorld } from './swimWorld';

export type HardFn = (x: number, y: number, z: number, out: [number, number, number]) => number;
let loadedKey = '', loaded: HardFn | null = null, pending = '';
let waiters: { key: string; cb: (f: HardFn) => void }[] = [];
/** Set by the viewer: called after a settle moved something, so the next frame is drawn. */
export const settled = { redraw: null as (() => void) | null };

/** The exact-surface query for this world, or null while it loads (then `then` runs once it is ready, if the layout is still the same). */
export function hardFor(world: SwimWorld, then?: (f: HardFn) => void): HardFn | null {
  const key = worldKey(world);
  if (loadedKey === key && loaded) return loaded;
  if (then) waiters.push({ key, cb: then });
  if (pending === key) return null;
  pending = key;
  void import('../behavior/affordance').then(({ buildHardSurface }) => {
    if (pending !== key) return;
    const hs = buildHardSurface(world.S, world.T);
    loaded = (x, y, z, out) => { const d = hs.hardDist(x, y, z); if (d < 47) { const g = hs.grad(x, y, z); out[0] = g[0]; out[1] = g[1]; out[2] = g[2]; } return d; };
    loadedKey = key;
    const run = waiters.filter(w => w.key === key); waiters = waiters.filter(w => w.key !== key);
    for (const w of run) w.cb(loaded);
  }).catch(() => { pending = ''; });
  return null;
}
