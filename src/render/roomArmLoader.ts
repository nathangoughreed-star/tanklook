// ER2 E1: lazy registration of the experimental room-shading arms (roomshader / roomstd). roomShader.ts is a separate chunk, fetched only
// when one of those flags is on, so the default first-tank chunk does not carry it (1350 KB budget). With the flags off nothing here runs.
import { FX } from './fx';
import { setRoomArmHook } from './lighting';
let ready = false, loading: Promise<void> | null = null;
export const armsWanted = () => FX.roomshader || FX.roomstd;
export const armsReady = () => ready;
export function loadArms(): Promise<void> {
  return loading ??= import('./roomShader').then(m => { setRoomArmHook(m.applyRoomArm); ready = true; });
}
if ((import.meta.env?.DEV || import.meta.env?.VITE_GB_HANDLE) && typeof window !== 'undefined') (window as unknown as { __loadArms: unknown }).__loadArms = loadArms; // A/B scripts (vf-shots) preload the chunk before a synchronous buildNow
