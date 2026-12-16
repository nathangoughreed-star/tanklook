// ER2 E1 (review ER2-INV-1 finding 9): one build-scoped room-arm choice; complete arm A until the lazy chunk is in; no mixed arms. No GPU.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { buildTank } from '../src/render/build';
import { applyLighting, setRoomArmHook } from '../src/render/lighting';
import { buildArm, resolveArm, setArmsFailed, withBuildArm, armsPending } from '../src/render/roomArmChoice';
import { roomArmOn } from '../src/render/roomLight';
import { FX_DEFAULT, setFx } from '../src/render/fx';

const noop: any = new Proxy(function () {}, { get: (_t, k) => k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, construct: () => noop });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => noop, toDataURL: () => '', addEventListener() {} });
(globalThis as any).document ??= { createElement: canvas };
(globalThis as any).OffscreenCanvas ??= function () { return canvas(); };
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const stubHook = vi.fn((_o: THREE.Mesh, m: THREE.Material) => { m.userData.roomArm = 'min'; m.userData.aq = true; return m; });
const roomMesh = () => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); mesh.userData.room = true; return mesh; };
const roomScene = () => { const sc = new THREE.Scene(), mesh = roomMesh(); sc.add(mesh); return { sc, mesh }; };

beforeEach(() => { (globalThis as any).localStorage = mem(); setFx({ ...FX_DEFAULT }); setRoomArmHook(null); setArmsFailed(false); stubHook.mockClear(); });
afterEach(() => { setFx({ ...FX_DEFAULT }); setRoomArmHook(null); setArmsFailed(false); delete (globalThis as any).localStorage; });

describe('resolved arm', () => {
  it('flags off: arm A whatever the chunk state', () => {
    expect(resolveArm()).toBe('cur'); setRoomArmHook(stubHook as never); expect(resolveArm()).toBe('cur'); expect(roomArmOn()).toBe(false);
  });
  it('flag on but chunk not loaded: complete A (geometry/vertex-colour switch and material hook both say A), and a load is pending', () => {
    setFx({ roomshader: true });
    expect(armsPending()).toBe(true); expect(resolveArm()).toBe('cur'); expect(roomArmOn()).toBe(false);
    const { sc, mesh } = roomScene(); applyLighting(sc);
    expect(stubHook).not.toHaveBeenCalled(); expect(mesh.material).toBeInstanceOf(THREE.MeshBasicMaterial); expect((mesh.material as THREE.Material).userData.roomArm).toBeUndefined();
  });
  it('flag on and chunk registered: the arm, consumed by the colour switch and the material hook', () => {
    setFx({ roomshader: true }); setRoomArmHook(stubHook as never);
    expect(resolveArm()).toBe('min'); expect(roomArmOn()).toBe(true);
    const { sc, mesh } = roomScene(); applyLighting(sc);
    expect(stubHook).toHaveBeenCalledTimes(1); expect((mesh.material as THREE.Material).userData.roomArm).toBe('min');
    setFx({ roomstd: true }); expect(resolveArm()).toBe('std'); // roomstd wins
  });
  it('import failure: marked failed, every build uses A, nothing waits for the chunk', () => {
    setFx({ roomstd: true }); setArmsFailed(true);
    expect(armsPending()).toBe(false); expect(resolveArm()).toBe('cur'); expect(roomArmOn()).toBe(false);
  });
});

describe('build scope: rapid toggles and stale in-flight work', () => {
  it('a build started under arm X keeps X when the flags flip or the chunk arrives mid-build', () => {
    setFx({ roomshader: true }); setRoomArmHook(stubHook as never);
    const seen: string[] = [];
    withBuildArm(arm => { seen.push(arm, buildArm()); setFx({ roomshader: false }); seen.push(buildArm(), String(roomArmOn())); setFx({ roomstd: true }); seen.push(buildArm()); });
    expect(seen).toEqual(['min', 'min', 'min', 'true', 'min']);
    expect(buildArm()).toBe('std'); // outside the build the live flags rule again
    setRoomArmHook(null); setFx({ roomstd: false, roomshader: true });
    const seen2: string[] = []; withBuildArm(() => { seen2.push(buildArm()); setRoomArmHook(stubHook as never); seen2.push(buildArm()); }); // the chunk arriving mid-build does not upgrade it
    expect(seen2).toEqual(['cur', 'cur']);
  });
  it('rapid toggles settle on the last flag state, with no residue from the one before', () => {
    setRoomArmHook(stubHook as never);
    for (const [a, b] of [[true, false], [false, true], [true, false]] as const) setFx({ roomshader: a, roomstd: b });
    expect(resolveArm()).toBe('min'); setFx({ roomshader: false, roomstd: false }); expect(resolveArm()).toBe('cur');
  });
  it('a built scene keeps its arm tag: a later lighting pass after the flags flipped does not give it the other arm\'s pieces', () => {
    const { sc, mesh } = roomScene(); sc.userData.roomArm = 'cur';
    setFx({ roomshader: true }); setRoomArmHook(stubHook as never); applyLighting(sc);
    expect(stubHook).not.toHaveBeenCalled(); expect((mesh.material as THREE.Material).userData.roomArm).toBeUndefined();
    const t = roomScene(); t.sc.userData.roomArm = 'min'; setFx({ roomshader: false }); applyLighting(t.sc);
    expect(stubHook).toHaveBeenCalledTimes(1); // tagged 'min': finished as 'min' even though the flag is now off
  });
});

describe('a real build', () => {
  const S0 = () => { const sc = parseScene(JSON.parse(SCENES['planted'])).scene, S = sc.tanks[sc.active]; S.person.show = true; S.wall.show = true; S.stand.show = true; return S; };
  const colours = (sc: THREE.Scene) => { const out: number[] = []; sc.traverse(o => { const g = (o as THREE.Mesh).geometry; if (o.userData.room && g?.attributes?.color) out.push(Array.from(g.attributes.color.array as ArrayLike<number>).reduce((a, b) => a + b, 0)); }); return out; };
  it('flag on before the chunk is in: the scene equals the flags-off build (colours) and is tagged A', () => {
    const S = S0(), off = buildTank({ ...S, units: 'cm' }, S.tank, null).scene;
    setFx({ roomshader: true });
    const on = buildTank({ ...S0(), units: 'cm' }, S.tank, null).scene;
    expect(off.userData.roomArm).toBe('cur'); expect(on.userData.roomArm).toBe('cur');
    expect(colours(on)).toEqual(colours(off)); expect(colours(on).length).toBeGreaterThan(0);
  });
  it('flag on and chunk registered: the whole scene is tagged with the arm', () => {
    setFx({ roomshader: true }); setRoomArmHook(stubHook as never);
    const S = S0(), on = buildTank({ ...S, units: 'cm' }, S.tank, null).scene;
    expect(on.userData.roomArm).toBe('min'); expect(stubHook).toHaveBeenCalled();
  });
});
