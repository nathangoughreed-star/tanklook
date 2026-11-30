p = 'src/render/build.ts'
s = open(p, encoding='utf-8').read()
a = s.index("function addHood(sc: THREE.Scene, S: TankSetup, T: Tank) {")
b = s.index("/** Fine screen:")
new = open('scratch/pm1/hood_new.ts', encoding='utf-8').read()
s = s[:a] + new + "\n" + s[b:]
s = s.replace("import { addProductStand } from './standModel';", "import { addProductStand, sheenQuad } from './standModel';\nimport { hoodOf } from '../data/hoods';", 1)
open(p, 'w', encoding='utf-8').write(s)
p = 'src/render/standModel.ts'
s = open(p, encoding='utf-8').read()
s = s.replace("/** Where the stand is built", """/** A flat quad carrying the soft highlight band for `sheen` (undefined for matte): reused by the PM1 hoods; the caller rotates and places it. */
export function sheenQuad(sheen: 'matte' | 'satin' | 'gloss' | undefined, w: number, h: number): THREE.Mesh | undefined {
  const a = SHEEN_ALPHA[sheen ?? 'matte']; if (!a) return;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: sheenMap(), transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.userData.room = true; return m;
}

/** Where the stand is built""", 1)
open(p, 'w', encoding='utf-8').write(s)
