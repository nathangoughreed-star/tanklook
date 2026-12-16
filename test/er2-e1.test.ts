import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FX, FX_DEFAULT, parseFx, setFx } from '../src/render/fx';
import { FX_LABELS } from '../src/render/fxPrefs';
import { BEVEL_MM, bevelBox, bevelRadius, bevelRole, parseBevel } from '../src/render/roomBevel';
import { formColors } from '../src/render/roomLight';
import { applyLighting, setRoomArmHook } from '../src/render/lighting';
import { RSU, ROOM_SHADER, applyRoomArm, roomArm, roomEnvRadiance, roomEnvTexture, roomKeyMin, roomKeyStd, roomPatchMin, roomPatchStd } from '../src/render/roomShader';

// ER2 experiment E1: three switches (all off), bevel geometry, the arm patches (string anchors, no GPU), the material routing in applyLighting
setRoomArmHook(applyRoomArm); // production registers this lazily (roomArmLoader.ts)
afterEach(() => setFx({ roomshader: false, roomstd: false, roombevel: false }));

const room = (mat: THREE.Material, geo: THREE.BufferGeometry = new THREE.BoxGeometry(100, 100, 100)) => { const m: THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]> = new THREE.Mesh(geo, mat); m.userData.room = true; return m; };
const sceneOf = (...m: THREE.Object3D[]) => { const s = new THREE.Scene(); s.add(...m); return s; };
const shaderOf = (lib: { vertexShader: string; fragmentShader: string }) => ({ uniforms: {} as Record<string, THREE.IUniform>, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader });

describe('E1 switches', () => {
  it('roomshader, roomstd, roombevel exist, are OFF, labelled, and change nothing else from the defaults', () => {
    for (const k of ['roomshader', 'roomstd', 'roombevel'] as const) {
      expect(FX_DEFAULT[k]).toBe(false); expect(FX_LABELS[k]?.label).toBeTruthy(); expect(parseFx(k)[k]).toBe(true); expect(parseFx('none')[k]).toBe(false);
    }
    expect(parseFx('roomshader')).toEqual({ ...FX_DEFAULT, roomshader: true });
  });
  it('roomstd wins over roomshader when both are on', () => {
    expect(roomArm()).toBe('cur'); setFx({ roomshader: true }); expect(roomArm()).toBe('min'); setFx({ roomstd: true }); expect(roomArm()).toBe('std');
  });
});

describe('bevelBox', () => {
  const g = bevelBox(300, 700, 80, 2, 6);
  it('has the box outline, unit normals and rounded edges', () => {
    g.computeBoundingBox(); const b = g.boundingBox!;
    expect(b.max.x).toBeCloseTo(150, 4); expect(b.min.y).toBeCloseTo(-350, 4); expect(b.max.z).toBeCloseTo(40, 4);
    const p = g.attributes.position, n = g.attributes.normal; let flatTop = 0;
    for (let i = 0; i < p.count; i++) {
      expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 4);
      // no vertex sits in the sharp corner: it is pulled in by the bevel
      const inside = Math.abs(p.getX(i)) <= 150 + 1e-6 && Math.abs(p.getY(i)) <= 350 + 1e-6 && Math.abs(p.getZ(i)) <= 40 + 1e-6; expect(inside).toBe(true);
      if (Math.abs(n.getY(i) - 1) < 1e-6) flatTop++;
      if (Math.abs(p.getX(i)) > 149.9 && Math.abs(p.getY(i)) > 349.9) throw new Error('sharp edge vertex');
    }
    expect(flatTop).toBeGreaterThan(0);
  });
  it('keeps the indices and uvs of a BoxGeometry, and splits tall parts in height', () => {
    expect(g.index).toBeTruthy(); expect(g.attributes.uv.count).toBe(g.attributes.position.count);
    const ys = new Set<number>(); for (let i = 0; i < g.attributes.position.count; i++) ys.add(Math.round(g.attributes.position.getY(i) * 100));
    expect(ys.size).toBeGreaterThanOrEqual(8); // hSeg 6 + two bevel rings
  });
  it('roles and radii follow the brief ranges', () => {
    expect(bevelRole(1200, 28, 500)).toBe('top'); expect(bevelRole(60, 700, 60)).toBe('stand'); expect(bevelRole(8000, 90, 14, 'trim')).toBe('trim');
    expect(bevelRadius('stand', 60, 700, 60)).toBe(2); expect(bevelRadius('top', 1200, 3, 500)).toBeCloseTo(1.35);
    parseBevel('stand:9,top:0.1,trim:1.5,bogus:3'); expect(BEVEL_MM).toEqual({ stand: 3, top: 2, trim: 1.5 }); parseBevel('stand:2,top:3,trim:1');
  });
});

describe('arm patches (anchors, no GPU)', () => {
  it('arm B patches the basic fragment shader: own lighting, water, no caustics code, the opaque_fragment chunk kept', () => {
    const sh = shaderOf(THREE.ShaderLib.basic), mat = new THREE.MeshBasicMaterial(); mat.userData.gloss = 0.5;
    roomPatchMin.call(mat, sh);
    expect(sh.fragmentShader).toContain('aqRsLt(aqRn)'); expect(sh.fragmentShader).toContain('aqRsWater(outgoingLight'); expect(sh.fragmentShader).toContain('aqSheen('); expect(sh.fragmentShader).not.toContain('aqCaus');
    expect(sh.fragmentShader.match(/#include <opaque_fragment>/g)).toHaveLength(1); expect(sh.vertexShader).toContain('vAqP = ');
    expect(sh.uniforms.uRsHemi).toBe(RSU.uRsHemi); expect(sh.uniforms.uWater).toBeTruthy(); expect(sh.uniforms.uSheenTex).toBeTruthy();
    const plain = shaderOf(THREE.ShaderLib.basic); roomPatchMin.call(new THREE.MeshBasicMaterial(), plain); expect(plain.fragmentShader).not.toContain('aqSheen(');
    expect(roomKeyMin.call(mat)).toBe('rsBx'); expect(roomKeyMin.call(new THREE.MeshBasicMaterial())).toBe('rsB');
  });
  it('arm C patches the physical shader: key through RE_Direct, hemisphere into irradiance, no scene lights needed', () => {
    const sh = shaderOf(THREE.ShaderLib.physical), mat = new THREE.MeshStandardMaterial();
    roomPatchStd.call(mat, sh);
    expect(sh.fragmentShader).toContain('RE_Direct( aqKey'); expect(sh.fragmentShader).toContain('irradiance += '); expect(sh.fragmentShader).toContain('aqRsWater(outgoingLight');
    expect(sh.fragmentShader.indexOf('lights_fragment_begin')).toBeLessThan(sh.fragmentShader.indexOf('RE_Direct( aqKey'));
    expect(sh.fragmentShader.indexOf('RE_Direct( aqKey')).toBeLessThan(sh.fragmentShader.indexOf('aqRsWater(outgoingLight'));
    expect(roomKeyStd.call(mat)).toBe('rsS');
  });
});

describe('environment', () => {
  it('is brighter above than below, warm below, finite, and small', () => {
    const up = roomEnvRadiance(0, 1, 0), dn = roomEnvRadiance(0, -1, 0), win = roomEnvRadiance(-0.72, 0.55, 0.42);
    expect(up[1]).toBeGreaterThan(dn[1]); expect(dn[0] / dn[2]).toBeGreaterThan(up[0] / up[2]); expect(win[1]).toBeGreaterThan(up[1]);
    for (const v of [...up, ...dn, ...win]) expect(Number.isFinite(v)).toBe(true);
    const t = roomEnvTexture(); expect(t.image.width * t.image.height * 8).toBeLessThanOrEqual(128 * 1024); expect(roomEnvTexture()).toBe(t);
  });
});

describe('applyLighting routing', () => {
  const progKey = (m: THREE.Material) => m.customProgramCacheKey();
  it('default: a room material takes the old aq program; the arms do not touch it', () => {
    const m = new THREE.MeshBasicMaterial({ color: 0x88aa66 }), mesh = room(m); applyLighting(sceneOf(mesh));
    expect(mesh.material).toBe(m); expect(progKey(m)).toMatch(/^aq/); expect(m.userData.roomArm).toBeUndefined();
  });
  it('roomshader: the same material is patched into the rsB family; fish-like, cached and transparent materials are left alone', () => {
    setFx({ roomshader: true });
    const wall = new THREE.MeshBasicMaterial({ color: 0xcccccc, userData: { wallPaint: true } }), card = new THREE.MeshBasicMaterial({ transparent: true }), cached = new THREE.MeshBasicMaterial(); cached.userData.cached = true;
    const a = room(wall), b = room(card), c = room(cached), nonRoom = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    applyLighting(sceneOf(a, b, c, nonRoom));
    expect(a.material).toBe(wall); expect(progKey(wall)).toBe('rsB'); expect(wall.userData.roomArm).toBe('min');
    expect(b.material).toBe(card); expect(progKey(c.material as THREE.Material)).toMatch(/^aq/); expect(progKey(nonRoom.material as THREE.Material)).toMatch(/^aq/);
    expect(applyRoomArm(a, wall)).toBeNull(); // already routed
  });
  it('roomstd: a standard copy carrying colour, map, vertex colours, wallPaint (AR and patchLook find the wall by it) and a roughness by kind; the floor is found by its width', () => {
    setFx({ roomstd: true });
    const tex = new THREE.Texture(), wallM = new THREE.MeshBasicMaterial({ color: 0xcccccc, map: tex, vertexColors: true, userData: { wallPaint: true } });
    const wall = room(wallM, new THREE.PlaneGeometry(100, 100)), floorGeo = new THREE.PlaneGeometry(8000, 8000), floor = room(new THREE.MeshBasicMaterial(), floorGeo), stand = room(new THREE.MeshBasicMaterial()), shiny = room(new THREE.MeshBasicMaterial());
    shiny.userData.gloss = 0.9; floor.position.y = -100.5;
    const arr = room(new THREE.MeshBasicMaterial(), new THREE.BoxGeometry(1, 1, 1)); arr.material = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    applyLighting(sceneOf(wall, floor, stand, shiny, arr));
    const w = wall.material as THREE.MeshStandardMaterial, f = floor.material as THREE.MeshStandardMaterial, s = stand.material as THREE.MeshStandardMaterial, sh = shiny.material as THREE.MeshStandardMaterial;
    expect(w.isMeshStandardMaterial).toBe(true); expect(w.map).toBe(tex); expect(w.vertexColors).toBe(true); expect(w.color.getHex()).toBe(wallM.color.getHex()); expect(w.userData.wallPaint).toBe(true); expect(w.envMap).toBe(roomEnvTexture());
    expect(w.roughness).toBeGreaterThan(s.roughness); expect(s.roughness).toBeGreaterThan(f.roughness); expect(sh.roughness).toBeLessThan(s.roughness);
    expect(RSU.uRsFoot.value.x).toBeCloseTo(-100); expect(progKey(w)).toBe('rsS');
    expect((arr.material as THREE.Material[]).every(m => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial)).toBe(true);
  });
  it('a shared basic material gives one shared standard copy', () => {
    setFx({ roomstd: true });
    const shared = new THREE.MeshBasicMaterial(), a = room(shared), b = room(shared); applyLighting(sceneOf(a, b));
    expect(a.material).toBe(b.material);
  });
});

describe('albedo-only colours under an arm', () => {
  it('formColors is the plain colour with an arm on and the ER1 baked light otherwise', () => {
    const geo = new THREE.BoxGeometry(60, 700, 60, 1, 6, 1), c = new THREE.Color(0.5, 0.25, 0.1);
    const baked = formColors(geo, c); expect(Array.from(baked).some((v, i) => v !== [c.r, c.g, c.b][i % 3])).toBe(true);
    setFx({ roomshader: true }); const flat = formColors(geo, c); for (let i = 0; i < flat.length; i++) expect(flat[i]).toBeCloseTo([c.r, c.g, c.b][i % 3], 6);
    expect(FX.roomform).toBe(true); expect(ROOM_SHADER.ao).toBe(1);
  });
});
