// P5 substrate scaling fixtures (harness-side; no app code). Base: photo-60t with fish and items removed, so what is drawn is the room, glass,
// water, ground and (arm-dependent) grains. Axes: tank size (20-gal long, 60-gal, 125-gal) x ground arm (none, sand, gravel 3 / 5 / 8 / 12 mm).
// Plus per arm an A/A twin of the control (`none`, query ?x=2) per size. Writes data/p5/scenes/*.json and data/p5/plan.json (po1-bench plan).
// Fixture ids are deterministic; scenes are artificial (labelled), not realistic tanks.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const OUT = 'research/programs/perf-campaign/data/p5';
mkdirSync(`${OUT}/scenes`, { recursive: true });
const base = JSON.parse(readFileSync('research/visual/vf0/scenes/photo-60t.json', 'utf8'));
const SIZES = { g20L: { L: 762, H: 305, D: 305 }, g60: { L: 1231.9, H: 635, D: 323.85 }, g125: { L: 1829, H: 533, D: 457 } };
const ARMS = { none: null, sand: { grain: 'sand' }, g3: { grain: 'gravel', size: [2.5, 3.5] }, g5: { grain: 'gravel', size: [4, 6] }, g8: { grain: 'gravel', size: [8, 10] }, g12: { grain: 'gravel', size: [11, 13] } };
// pre: one draw, then renderer.info and the instanced grain totals (what is actually submitted).
const pre = `(() => { const v = __gb.viewer; v.draw(); const i = v.renderer.info; let inst = 0, instTris = 0, meshes = 0; for (const vp of v.active ?? []) vp.scene.traverse(o => { if (o.isInstancedMesh) { inst += o.count; instTris += o.count * (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } if (o.isMesh) meshes++; }); return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? null, meshes, instances: inst, instancedTris: Math.round(instTris), pixelRatio: v.renderer.getPixelRatio() }; })()`;
const plan = [];
for (const [sz, dim] of Object.entries(SIZES)) {
  for (const [arm, g] of Object.entries(ARMS)) {
    const s = JSON.parse(JSON.stringify(base)); const t = s.tanks[0];
    t.tank = { ...t.tank, ...dim }; t.fish = []; t.items = [];
    if (!g) t.substrate = { ...t.substrate, show: false };
    else t.substrate = { show: true, type: 'custom', custom: { grains: [{ grain: g.grain, color: '#8a7650', share: 100, ...(g.size ? { size: g.size } : {}) }], mix: 0 }, fl: 38.1, fr: 38.1, bl: 38.1, br: 38.1 };
    s.name = `p5-${sz}-${arm}`; writeFileSync(`${OUT}/scenes/${sz}-${arm}.json`, JSON.stringify(s));
    plan.push({ id: `${sz}-${arm}`, dist: 'dist-perf2', scene: `${OUT}/scenes/${sz}-${arm}.json`, q: '?x=1', mode: 'orbit', adaptive: false, pre });
  }
  plan.push({ id: `${sz}-aa`, dist: 'dist-perf2', scene: `${OUT}/scenes/${sz}-none.json`, q: '?x=2', mode: 'orbit', adaptive: false, pre });
}
writeFileSync(`${OUT}/plan.json`, JSON.stringify(plan, null, 1));
console.log(plan.length, 'plan entries,', Object.keys(SIZES).length * Object.keys(ARMS).length, 'scenes');
