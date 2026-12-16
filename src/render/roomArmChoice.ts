// ER2 E1 (review ER2-INV-1 finding 9): ONE build-scoped room-arm choice that every consumer reads (geometry colours, vertex colours, materials).
// The arm code is a lazy chunk (roomShader.ts). Until it has loaded, or if it failed to load, the resolved arm is 'cur' (complete arm A, the default
// path, for geometry, vertex colours AND materials together), never a mixed result. A build resolves the arm once at its start (withBuildArm) and the
// built scene is tagged with it (scene.userData.roomArm); later lighting passes over that scene use the tag, so a flag flip or a chunk arriving
// mid-build or after it cannot give a scene pieces from two arms. Capture paths either take the complete-A scene or await awaitRoomArms() first.
// No three.js here: this module is imported by lighting.ts, roomLight.ts, build.ts and the viewer.
import { FX } from './fx';

export type RoomArm = 'cur' | 'min' | 'std';
let hookReady = false, failed = false;
/** Which arm the flags ask for (roomstd wins if both are on). */
export const wantedArm = (): RoomArm => FX.roomstd ? 'std' : FX.roomshader ? 'min' : 'cur';
/** The arm chunk is registered (lighting.ts setRoomArmHook) / gave up (import failure: every build then uses A). */
export const setArmsReady = (v: boolean) => { hookReady = v; if (v) failed = false; };
export const setArmsFailed = (v: boolean) => { failed = v; };
export const armsReady = () => hookReady;
export const armsFailed = () => failed;
/** A flag wants an arm and the chunk is neither loaded nor failed: a build now would fall back to A. */
export const armsPending = () => wantedArm() !== 'cur' && !hookReady && !failed;
/** The arm a build started now would use. */
export const resolveArm = (): RoomArm => { const w = wantedArm(); return w === 'cur' || !hookReady || failed ? 'cur' : w; };

let scope: RoomArm | null = null;
/** The arm of the build in progress (or, outside any build, the one a build started now would use). */
export const buildArm = (): RoomArm => scope ?? resolveArm();
/** Run `fn` with the arm fixed for its whole duration (resolved now, or `forced`: a scene's own tag). Nested calls inherit the outer arm unless forced. */
export function withBuildArm<T>(fn: (arm: RoomArm) => T, forced?: RoomArm): T {
  if (scope && !forced) return fn(scope);
  const prev = scope; scope = forced ?? resolveArm();
  try { return fn(scope); } finally { scope = prev; }
}
/** True when a built scene carries the room look of `arm`. Untagged scenes (built before this existed, or by other paths) count as 'cur'. */
export const sceneArm = (sc: { userData?: Record<string, unknown> } | undefined | null): RoomArm => (sc?.userData?.roomArm as RoomArm | undefined) ?? 'cur';
