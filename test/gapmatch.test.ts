// QA23 (R355): ?gapmatch and ?grainmax are experimental flags, default OFF; off must change nothing.
import { afterEach, describe, expect, it } from 'vitest';
import { gapMatchOn, grainCap, GRAIN_CAP } from '../src/scene/gapmatchFlag';
import { gapMatchColour, grainMeshes } from '../src/render/grains';
import { blendFrom } from '../src/scene/blend';
import { defaultScene } from '../src/scene/defaults';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { Store } from '../src/scene/store';
import { envKey } from '../src/render/build';
import { parseScene } from '../src/scene/validate';
import { readShare, shareHash } from '../src/scene/share';

// a no-op canvas, so the grain textures can be built in node (only matrices are read here)
const noop: object = new Proxy(function () { /* */ }, { get: (_t, k) => (k === 'data' ? new Uint8ClampedArray(4096) : noop), apply: () => noop, set: () => true });
(globalThis as unknown as { document: object }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => noop, style: {} }) };
const g = globalThis as unknown as { __gapMatch?: boolean; __grainMax?: number };
afterEach(() => { delete g.__gapMatch; delete g.__grainMax; });

const scene = (type: string, custom?: object) => { const S = JSON.parse(JSON.stringify(defaultScene().tanks[0])); S.substrate.type = type; if (custom) Object.assign(S.substrate.custom, custom); return S; };
const sum = (S: ReturnType<typeof scene>, T: ReturnType<typeof tankFromModel>) => {
  const ms = grainMeshes(S, T, (x, d) => [x, 12, -d]); let n = 0, h = 0;
  for (const m of ms) { n += m.count; for (const v of m.instanceMatrix.array as Float32Array) h = (h * 31 + Math.round(v * 100)) | 0; }
  return { n, h };
};

describe('QA23 flags', () => {
  it('both are off by default', () => {
    expect(gapMatchOn('')).toBe(false); expect(gapMatchOn('?gapmatch=0')).toBe(false); expect(gapMatchOn('?gapmatch')).toBe(true);
    expect(grainCap('')).toBe(GRAIN_CAP); expect(grainCap('?grainmax=100')).toBe(GRAIN_CAP); expect(grainCap('?grainmax=x')).toBe(GRAIN_CAP); expect(grainCap('?grainmax=60000')).toBe(60000);
    expect(gapMatchColour(scene('gravel').substrate)).toBeNull();
  });
  it('off changes nothing: same grains whether the globals are unset or explicitly off', () => {
    const T = tankFromModel(getTankModel('g125')!), S = scene('gravel');
    const a = sum(S, T); g.__gapMatch = false; g.__grainMax = 30000; const b = sum(S, T);
    expect(b).toEqual(a); expect(a.n).toBe(30000);
  });
  it('on: the cap lifts and the gap colour is the grains\' mean, darker than them', () => {
    const T = tankFromModel(getTankModel('g125')!), S = scene('custom', blendFrom('gravel', '#b8b8b4'));
    g.__grainMax = 60000; expect(sum(S, T).n).toBeGreaterThan(30000);
    g.__gapMatch = true; const c = gapMatchColour(S.substrate)!; expect(c).not.toBeNull();
    expect(c.g).toBeGreaterThan(0.05); expect(c.g).toBeLessThan(0.5);
    expect(gapMatchColour(scene('white').substrate)).toBeNull(); // sand stays painted
  });
  it('gap colour follows a live colour edit, Undo/Redo and a save/share reload (flag on)', async () => {
    g.__gapMatch = true;
    const st = new Store(); st.edit(t => { t.substrate.type = 'custom'; t.substrate.custom = blendFrom('gravel', '#b8b8b4'); });
    const gap = () => gapMatchColour(st.tank.substrate)!.getHexString();
    const key = () => envKey(st.tank), a = gap(), ka = key();
    st.edit(t => { t.substrate.custom = blendFrom('gravel', '#7a5a3a'); });
    const b = gap(); expect(b).not.toBe(a);                    // new colour -> new gap colour
    expect(key()).not.toBe(ka);                                // 3D grains: envKey changes, so the tank rebuilds (patchLook never sees it)
    st.undo(); expect(gap()).toBe(a); expect(key()).toBe(ka);  // Undo restores the old gap colour and build key
    st.redo(); expect(gap()).toBe(b);
    const back = (await readShare(await shareHash(st.scene))).scene.tanks[0];  // share round trip
    expect(gapMatchColour(back.substrate)!.getHexString()).toBe(b);
    const saved = parseScene(JSON.parse(JSON.stringify(st.scene))).scene.tanks[0]; // save/load
    expect(gapMatchColour(saved.substrate)!.getHexString()).toBe(b);
    g.__gapMatch = false; expect(gapMatchColour(saved.substrate)).toBeNull(); // flag off: nothing
  });
});
