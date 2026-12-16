// ER2 E1: lazy registration of the experimental room-shading arms (roomshader / roomstd). roomShader.ts is a separate chunk, fetched only
// when one of those flags is on, so the default first-tank chunk does not carry it (1350 KB budget). With the flags off nothing here runs.
// The arm a build uses is resolved once per build in roomArmChoice.ts: complete A until the chunk is in, and for good if it failed to load.
import { setRoomArmHook } from './lighting';
import { armsFailed, armsPending, armsReady, setArmsFailed, wantedArm } from './roomArmChoice';
let loading: Promise<void> | null = null;
/** A flag asks for an arm and the chunk is not in yet (and has not failed): the viewer loop waits for it instead of building. */
export const armsWanted = () => armsPending();
export { armsReady, armsFailed };
/** Fetch the arm chunk. Never rejects: an import failure marks the arms failed, so every later build uses complete arm A (and the viewer stops waiting). */
export function loadArms(): Promise<void> {
  return loading ??= import('./roomShader').then(m => { setRoomArmHook(m.applyRoomArm); }, e => { setArmsFailed(true); console.error('room arm chunk failed; using the default room path', e); });
}
/** For capture paths (thumbnail, export, report picture, AR rebuild): resolves once the chunk is registered or has failed, so a capture started after it uses the arm the flags ask for (or A). */
export function awaitRoomArms(): Promise<void> { return wantedArm() === 'cur' || armsReady() || armsFailed() ? Promise.resolve() : loadArms(); }
if ((import.meta.env?.DEV || import.meta.env?.VITE_GB_HANDLE) && typeof window !== 'undefined') (window as unknown as { __loadArms: unknown }).__loadArms = loadArms; // A/B scripts (vf-shots) preload the chunk before a synchronous buildNow
