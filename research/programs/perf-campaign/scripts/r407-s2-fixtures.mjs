// R407 S2 fixtures (harness-side; no app code, no default changed). Question: does the ground's GPU cost track grain INSTANCE count
// (vertex/submission-bound) or RESOLUTION (fill-bound), and what does the quality slider buy on a gravel tank?
// Reuses the committed P5 scenes (data/p5/scenes, `node scripts/p5-fixtures.mjs` regenerates them): 20-gal long and 60-gal, 5 mm gravel
// (the 3.05 M-triangle 20-gal case) plus the no-ground control. Axes per size:
//   quality level 0 (Full, ratio 1) and 3 (Lightest, ratio 0.35, plain film), set through the saved setting before load (`init`);
//   grain instance fraction 1 / 0.5 / 0.25, set after the build by lowering InstancedMesh.count on every grain mesh (userData.grains),
//   so the cap can go BELOW 30,000 without app code (?grainmax only raises it). Meshes with one instance (pane backings) are left alone.
//   Controls: none (no ground) at each level; aa = none at level 0 with ?x=2 (A/A).
// Activation checks recorded per run by `pre`: instances and instanced triangles after scaling (must fall ~linearly with the fraction),
// pixelRatio (must be 1 at level 0 and 0.35 at level 3); an arm that does not change them is reported inactive, never as zero cost.
// Writes data/r407/s2/plan.json for `node research/programs/perf-campaign/scripts/p3-run.mjs r407s2` (quiet window only).
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
const P5 = 'research/programs/perf-campaign/data/p5/scenes', OUT = 'research/programs/perf-campaign/data/r407/s2';
mkdirSync(OUT, { recursive: true });
const SIZES = ['g20L', 'g60'], LEVELS = [0, 3], FRACS = { f100: 1, f50: 0.5, f25: 0.25 };
const init = lv => `localStorage.setItem('tanklook.perf', JSON.stringify({ level: ${lv}, auto: false, lowered: null }))`;
// pre: scale the grain instances, draw once, then the P5 inventory (what is actually submitted) plus the level actually applied.
const pre = (frac, lv) => `(() => { const v = __gb.viewer; let scaled = 0;
  for (const vp of v.active ?? []) vp.scene.traverse(o => { if (o.isInstancedMesh && o.userData?.grains && o.count > 1) { o.userData.r407n ??= o.count; o.count = Math.max(1, Math.round(o.userData.r407n * ${frac})); scaled++; } });
  v.dirty = true; v.draw(); const i = v.renderer.info; let inst = 0, instTris = 0, grainInst = 0, meshes = 0;
  for (const vp of v.active ?? []) vp.scene.traverse(o => { if (o.isInstancedMesh) { const t = o.count * (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; inst += o.count; instTris += t; if (o.userData?.grains) grainInst += o.count; } if (o.isMesh) meshes++; });
  const pr = v.renderer.getPixelRatio(); if (Math.abs(pr - ${lv === 0 ? 1 : 0.35}) > 0.01) throw new Error('level not applied: pixelRatio ' + pr);
  return { frac: ${frac}, level: ${lv}, scaledMeshes: scaled, calls: i.render.calls, triangles: i.render.triangles, meshes, instances: inst, grainInstances: grainInst, instancedTris: Math.round(instTris), pixelRatio: pr, frostPlain: v.frostPlain }; })()`;
const plan = [];
for (const sz of SIZES) {
  for (const f of ['none', 'g5']) if (!existsSync(`${P5}/${sz}-${f}.json`)) throw new Error(`missing ${P5}/${sz}-${f}.json: run p5-fixtures.mjs`);
  for (const lv of LEVELS) {
    plan.push({ id: `${sz}-L${lv}-none`, dist: 'dist-perf2', scene: `${P5}/${sz}-none.json`, q: '?x=1', mode: 'orbit', adaptive: false, init: init(lv), pre: pre(1, lv) });
    for (const [k, frac] of Object.entries(FRACS)) plan.push({ id: `${sz}-L${lv}-${k}`, dist: 'dist-perf2', scene: `${P5}/${sz}-g5.json`, q: '?x=1', mode: 'orbit', adaptive: false, init: init(lv), pre: pre(frac, lv) });
  }
  plan.push({ id: `${sz}-aa`, dist: 'dist-perf2', scene: `${P5}/${sz}-none.json`, q: '?x=2', mode: 'orbit', adaptive: false, init: init(0), pre: pre(1, 0) });
}
writeFileSync(`${OUT}/plan.json`, JSON.stringify(plan, null, 1));
console.log(plan.length, 'plan entries ->', `${OUT}/plan.json`);
