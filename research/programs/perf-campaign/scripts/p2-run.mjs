// P1 quiet baseline orchestrator (perf-campaign). Pre-declared in research/programs/perf-campaign/PROTOCOL.md.
//   node research/programs/perf-campaign/scripts/p1-run.mjs [--rounds 6] [--out research/programs/perf-campaign/data/p1] [--warmup]
// One job at a time. Each run = fresh headless Edge via scripts/vf-shots.mjs --blocks --raw through scripts/lowprio.ps1 (heavy lock), with the
// ambient sampler running from 20 s before the job. Resumable: a run whose meta.json says ok is skipped. A failed run is kept (meta.ok=false) and retried once.
import { spawnSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startAmbient, summarize } from './ambient.mjs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const PAIRS = +opt('pairs', 24), SMOKE = argv.includes('--smoke'), ROUNDS = SMOKE ? 0 : +opt('rounds', 6), OUT = opt('out', 'research/programs/perf-campaign/data/p2/warm'), SEED = 20261217, PRE_MS = 20_000;
const SCENES = { fig1: 'research/visual/er1/scenes/fig1.json', 'betta-bowl': 'src/examples/betta-bowl.json', 'photo-60t': 'research/visual/vf0/scenes/photo-60t.json' };
const SETS = 'A@default;AA@default;B@+roomshader;C@+roomstd;Abev@+roombevel;Bbev@+roomshader,roombevel;Cbev@+roomstd,roombevel', CANDS = ['AA','B','C','Abev','Bbev','Cbev'];
const EXTRA = +opt('extrafig1', 0);
const sh = c => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(SEED);
const plan = []; // round-major, scene order shuffled per round (seeded)
for (let r = 1; r <= ROUNDS; r++) { const s = Object.keys(SCENES); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } for (const sc of s) plan.push({ scene: sc, round: r }); }
for (let k = 0; k < EXTRA; k++) plan.push({ scene: 'fig1', round: 7 + k });
if (SMOKE) plan.push({ scene: 'fig1', round: 99 }); // P0 smoke: same pipeline, fewer pairs, output kept apart (data/p0), never analyzed
if (argv.includes('--warmup')) plan.unshift({ scene: 'fig1', round: 0 }); // thermal stabilization run: discarded, never analyzed
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'plan.json'), JSON.stringify({ seed: SEED, rounds: ROUNDS, plan }, null, 1));
const cleanCheck = () => sh('git status --porcelain').split('\n').filter(l => l && !/research\/programs\/perf-campaign\//.test(l) && !/node_modules/.test(l));
const stamp = () => new Date().toISOString();
for (const { scene, round } of plan) {
  const id = round === 0 ? 'warmup' : `${scene}-r${round}`, dir = join(OUT, id), metaF = join(dir, 'meta.json');
  const okMeta = f => existsSync(f) && JSON.parse(readFileSync(f, 'utf8')).ok;
  if (okMeta(metaF) || okMeta(join(dir + '-retry', 'meta.json'))) { console.log('skip', id); continue; }
  for (let attempt = 1; attempt <= 2; attempt++) {
    const adir = attempt === 1 ? dir : dir + '-retry'; rmSync(adir, { recursive: true, force: true }); mkdirSync(adir, { recursive: true });
    const dirtyLines = cleanCheck(), sha = sh('git rev-parse HEAD');
    const meta = { id, scene, round, attempt, sha, dirtyLines, power: sh('powercfg /getactivescheme'), start: stamp(), argvScene: SCENES[scene] };
    if (dirtyLines.length) { meta.ok = false; meta.fail = 'dirty tree'; writeFileSync(join(adir, 'meta.json'), JSON.stringify(meta, null, 1)); console.error('DIRTY TREE', dirtyLines); process.exit(2); }
    const csv = join(adir, 'ambient.csv'), amb = startAmbient(csv);
    await sleep(PRE_MS); const splitMs = Date.now();
    const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/lowprio.ps1', 'node', 'scripts/vf-shots.mjs', '--scenes', SCENES[scene], '--fx', SETS, '--no-shots', '--blocks', '--raw', '--pairs', String(PAIRS), '--block', '10', '--size', '1187x870', '--require-gpu', 'Arc', '--dir', adir];
    console.log(stamp(), 'run', id, 'attempt', attempt);
    const r = spawnSync('powershell', args, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 26 });
    await amb.stop(); meta.end = stamp(); meta.exit = r.status; writeFileSync(join(adir, 'log.txt'), (r.stdout ?? '') + '\n--stderr--\n' + (r.stderr ?? ''));
    meta.ambient = summarize(csv, splitMs);
    try { // harness checks: any failure fails the run, no silent fallback
      const j = JSON.parse(readFileSync(join(adir, 'vf-shots.json'), 'utf8')), row = Object.values(j.scenes)[0], ab = row?.ab ?? {}, why = [];
      if (r.status !== 0) why.push(`exit ${r.status}`);
      if (!/Arc/i.test(j.gpu ?? '')) why.push(`gpu ${j.gpu}`);
      if (j.dirty) why.push('src dirty'); if (j.commit !== sha.slice(0, j.commit.length)) why.push('sha mismatch');
      if (!j.readiness || j.readiness.failed) why.push('readiness failed');
      const miss = CANDS.filter(k => !ab[k]); if (miss.length) why.push('missing arms ' + miss);
      else {
        for (const k of CANDS) { const q = ab[k].A.queries, qb = ab[k].B.queries; if (q.valid < 0.95 * ab[k].rounds * ab[k].block || qb.valid < 0.95 * ab[k].rounds * ab[k].block) why.push(`${k} timer queries valid ${q.valid}/${qb.valid}`); if (!ab[k].timer) why.push('no timer ext'); if (!ab[k].rawGpuB || ab[k].rawGpuB.length < 0.9 * ab[k].rounds * ab[k].block) why.push(k + ' raw frames missing'); }
        if (ab.AA.A.calls !== ab.AA.B.calls || ab.AA.A.triangles !== ab.AA.B.triangles) why.push('A/A arms differ in calls/tris (negative control failed)');
        meta.activation = Object.fromEntries(CANDS.map(k => [k, { callsA: ab[k].A.calls, callsB: ab[k].B.calls, trisA: ab[k].A.triangles, trisB: ab[k].B.triangles, differs: ab[k].A.calls !== ab[k].B.calls || ab[k].A.triangles !== ab[k].B.triangles }]));
      }
      meta.gpu = j.gpu; meta.env = j.env; meta.exe = j.exe; meta.size = j.size; meta.checks = why; meta.ok = why.length === 0;
    } catch (e) { meta.ok = false; meta.checks = ['no result: ' + e.message]; }
    writeFileSync(join(adir, 'meta.json'), JSON.stringify(meta, null, 1));
    console.log(stamp(), id, meta.ok ? 'OK' : 'FAILED ' + JSON.stringify(meta.checks));
    if (meta.ok) { if (adir !== dir) { /* retry succeeded: keep both dirs, original stays failed */ } break; }
    if (existsSync(join(adir, 'vf-shots.json')) === false && attempt === 2) break;
  }
}
console.log(stamp(), 'ALL DONE');
