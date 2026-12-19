// P3 orchestrator (perf-campaign). Pre-declared in research/programs/perf-campaign/PROTOCOL-P3.md.
//   node research/programs/perf-campaign/scripts/p3-run.mjs t1|t2|t5|t6|p5|r407s2 [--dist dist-perf2] [--reps N]
// Builds the po1-bench plan, checks the machine is quiet (30 s ambient), runs scripts/po1-bench.mjs through scripts/lowprio.ps1 with the ambient sampler on, records SHA / power / ambient in meta.json.
import { spawnSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startAmbient, summarize } from './ambient.mjs';
const argv = process.argv.slice(2), item = argv[0], opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const DIST = opt('dist', 'dist-perf2'), OUT = item === 'r407s2' ? 'research/programs/perf-campaign/data/r407/s2/' + (process.env.W2_GPU === 'nvidia' ? 'nv' : 'arc') : item === 'p5' ? 'research/programs/perf-campaign/data/p5/' + (process.env.W2_GPU === 'nvidia' ? 'nv' : 'arc') : `research/programs/perf-campaign/data/p3/${item}`;
const SCENES = { fig1: 'research/visual/er1/scenes/fig1.json', 'betta-bowl': 'src/examples/betta-bowl.json', 'photo-60t': 'research/visual/vf0/scenes/photo-60t.json', 'bench-stress': 'src/examples/bench-stress.json' };
const sh = c => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pre = {
  t1: on => `(() => { if (typeof window.__fishuSet !== 'function') throw new Error('no fishu hook'); window.__fishuSet(${on}); return 1; })()`,
  t2: bud => `(() => { if (__gb.viewer.govBudget !== ${bud}) throw new Error('govBudget ' + __gb.viewer.govBudget + ' != ${bud}'); return 1; })()`,
};
const plantTris = `(() => { let t = 0, m = 0; for (const vp of __gb.viewer.active ?? []) vp.scene.traverse(o => { const g = o.geometry; if (o.isMesh && g?.attributes?.aGrow) { m++; t += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return { plantMeshes: m, plantTris: Math.round(t) }; })()`;
const fishTris = `(() => { let t = 0; for (const vp of __gb.viewer.active ?? []) vp.scene.traverse(o => { if (o.isMesh && o.userData?.moA) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { fishTris: Math.round(t), draws: __gb.viewer.renderer.info.render.triangles }; })()`;
const plan = [];
for (const [s, f] of Object.entries(SCENES)) {
  const base = { dist: DIST, scene: f };
  if (item === 't1') for (const [k, q, on] of [['ctrl', '?x=1', false], ['var', '?po1=fishu', true], ['aa', '?x=2', false]]) plan.push({ ...base, id: `${s}-${k}`, q, mode: 'swim', adaptive: false, pre: pre.t1(on) });
  else if (item === 't2') for (const [k, q, b] of [['ctrl', '?x=1', 26], ['var', '?po1=gov20', 20], ['aa', '?x=2', 26]]) plan.push({ ...base, id: `${s}-${k}`, q, mode: 'orbit', adaptive: true, pre: pre.t2(b) });
  else if (item === 't5') for (const [k, q] of [['ctrl', '?pl1=all&pl1g=0&pl1d=1'], ['var', '?pl1=all&pl1g=0'], ['var2', '?pl1=all'], ['aa', '?pl1=all&pl1g=0&pl1d=1&x=2']]) plan.push({ ...base, id: `${s}-${k}`, q, mode: 'swim', adaptive: false, pre: plantTris });
  else if (item === 't6') { if (!/photo|bench/.test(s)) continue; for (const [k, q] of [['ctrl', '?breathe=1&finart=1&strike=1'], ['var', '?breathe=1&finart=1&strike=1&detail=1'], ['aa', '?breathe=1&finart=1&strike=1&x=2']]) plan.push({ ...base, id: `${s}-${k}`, q, mode: 'swim', adaptive: false, pre: fishTris }); }
  else if (item === 'p5') { if (s !== 'fig1') continue; plan.push(...JSON.parse(readFileSync('research/programs/perf-campaign/data/p5/plan.json', 'utf8'))); }
  else if (item === 'r407s2') { if (s !== 'fig1') continue; plan.push(...JSON.parse(readFileSync('research/programs/perf-campaign/data/r407/s2/plan.json', 'utf8'))); } // R407 S2: r407-s2-fixtures.mjs first
  else throw new Error('item t1|t2|t5|t6|p5|r407s2');
}
const REPS = +opt('reps', item === 't1' ? 6 : item === 'p5' || item === 'r407s2' ? 4 : 5);
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'plan.json'), JSON.stringify(plan, null, 1));
const dirty = sh('git status --porcelain').split('\n').filter(l => l && !/research\/programs\/perf-campaign\//.test(l) && !/node_modules/.test(l));
if (dirty.length) { console.error('DIRTY TREE', dirty); process.exit(2); }
const meta = { gpuMode: process.env.W2_GPU ?? 'arc', item, reps: REPS, sha: sh('git rev-parse HEAD'), dist: DIST, power: sh('powercfg /getactivescheme'), start: new Date().toISOString(), tries: [] };
const csv = join(OUT, 'ambient.csv'); let amb = startAmbient(csv); await sleep(30_000);
let split = Date.now(), pre30 = summarize(csv, split);
const igpu = o => Math.max(0, ...Object.values(o?.gpu3dByLuid ?? {}).map(x => x.mean));
meta.preAmbient = pre30.before;
if ((pre30.before?.cpuMean ?? 0) > 21 || igpu(pre30.before) > 5) {
  meta.tries.push({ at: new Date().toISOString(), notQuiet: pre30.before }); await amb.stop(); console.log('not quiet, waiting 5 min', JSON.stringify(pre30.before)); await sleep(300_000);
  amb = startAmbient(csv); await sleep(30_000); split = Date.now(); pre30 = summarize(csv, split); meta.preAmbient2 = pre30.before;
  if ((pre30.before?.cpuMean ?? 0) > 21 || igpu(pre30.before) > 5) { meta.ok = false; meta.fail = 'machine not quiet twice'; await amb.stop(); writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1)); console.log('NOT RUN: machine not quiet'); process.exit(3); }
}
const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/lowprio.ps1', 'node', 'scripts/po1-bench.mjs', '--plan', join(OUT, 'plan.json'), '--dir', join(OUT, 'runs'), '--reps', String(REPS), '--order', 'ABBA', '--dur', '10', '--warm', '6', '--gpu', '--seed', '20261216', ...(process.env.W2_GPU === 'nvidia' ? ['--force-nvidia'] : [])];
console.log(new Date().toISOString(), 'start', item, meta.sha.slice(0, 9), 'reps', REPS);
const r = spawnSync('powershell', args, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 });
await amb.stop(); meta.end = new Date().toISOString(); meta.exit = r.status; writeFileSync(join(OUT, 'log.txt'), (r.stdout ?? '') + '\n--stderr--\n' + (r.stderr ?? ''));
meta.ambient = summarize(csv, split); meta.ok = r.status === 0; writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
console.log(meta.end, item, 'done exit', r.status);
