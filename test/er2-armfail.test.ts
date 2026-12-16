// ER2 E1 (ER2-INV-1 finding 9): the arm chunk failing to import must not throw or stall the viewer; builds then use complete arm A.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/render/roomShader', () => { throw new Error('chunk 404'); });
import { setFx, FX_DEFAULT } from '../src/render/fx';
import { armsFailed, armsReady, armsWanted, awaitRoomArms, loadArms } from '../src/render/roomArmLoader';
import { resolveArm, armsPending } from '../src/render/roomArmChoice';

describe('arm chunk import failure', () => {
  it('loadArms resolves (no throw), marks failed, stops the wait, and the arm resolves to A; awaitRoomArms never rejects', async () => {
    setFx({ ...FX_DEFAULT, roomshader: true });
    expect(armsWanted()).toBe(true); expect(armsPending()).toBe(true);
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(loadArms()).resolves.toBeUndefined();
    await expect(awaitRoomArms()).resolves.toBeUndefined();
    expect(armsFailed()).toBe(true); expect(armsReady()).toBe(false); expect(armsWanted()).toBe(false); expect(resolveArm()).toBe('cur');
    expect(err).toHaveBeenCalledTimes(1); // once, not every frame
    setFx({ roomshader: false }); setFx({ roomshader: true }); // rapid toggling afterwards: still A, still no retry storm
    expect(resolveArm()).toBe('cur'); await loadArms(); expect(err).toHaveBeenCalledTimes(1);
  });
});
