// "Show at planting" controller (PP1 unit 3, R232): a display-only preview of the active tank as it looks on planting day.
// It never writes the scene; it hands the viewer a derived copy (demand/atplantingView.ts) and refreshes it when the design changes.
import { atPlantingSetup } from '../../demand/atplantingView';
import type { Store } from '../../scene/store';
import type { Viewer } from '../../render/viewer';

let on = false, off: (() => void) | undefined;
const subs = new Set<() => void>();
export const atPlantingOn = () => on;
export const onAtPlanting = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export interface PlantingInfo { kept: number; of: number }
export let plantingInfo: PlantingInfo | null = null;

export function setAtPlanting(store: Store, viewer: Viewer | undefined, want: boolean) {
  const show = () => { const v = atPlantingSetup(store.tank); plantingInfo = { kept: v.kept, of: v.of }; viewer?.setPreview(v.setup); };
  off?.(); off = undefined;
  on = want && !!viewer;
  if (on) {
    show();
    let busy = false;
    off = store.subscribe(kind => { if (busy || (kind !== 'scene' && kind !== 'load')) return; busy = true; try { show(); subs.forEach(f => f()); } finally { busy = false; } });
  } else { plantingInfo = null; viewer?.setPreview(null); }
  subs.forEach(f => f());
}
