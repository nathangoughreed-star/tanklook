// P2 cold-start orchestrator (PROTOCOL-P2.md item 3). node p2-cold.mjs [--rounds 6] [--out data/p2/cold]
import { spawnSync, execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { startAmbient, summarize } from './ambient.mjs';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const ROUNDS = opt('rounds', '6'), OUT = opt('out', 'research/programs/perf-campaign/data/p2/cold');
const sh = c => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
mkdirSync(OUT, { recursive: true });
const dirty = sh('git status --porcelain').split('\n').filter(l => l && !/perf-campaign\//.test(l) && !/node_modules|^\?\? dist/.test(l));
if (dirty.length) { console.error('DIRTY TREE', dirty); process.exit(2); }
const meta = { sha: sh('git rev-parse HEAD'), power: sh('powercfg /getactivescheme'), start: new Date().toISOString(), rounds: +ROUNDS };
const csv = join(OUT, 'ambient.csv'), amb = startAmbient(csv); await new Promise(r => setTimeout(r, 20000)); const split = Date.now();
const F = 'research/visual/er1/scenes/fig1.json', P = 'research/visual/vf0/scenes/photo-60t.json';
const args = `scripts/cold-ab.mjs --dirs "A=dist,A2=dist,B=dist?fx=roomshader,C=dist?fx=roomstd,Bbev=dist?fx=roomshader+roombevel" --views ${F},${P} --rounds ${ROUNDS} --warm 0 --probe "performance.getEntriesByType('resource').some(r=>/roomShader/.test(r.name))" --out ${join(OUT, 'cold-ab.json')}`;
const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'research/programs/perf-campaign/scripts/lowprio2.ps1', 'node', args], { encoding: 'utf8', maxBuffer: 1 << 26 });
await amb.stop(); meta.end = new Date().toISOString(); meta.exit = r.status; meta.ambient = summarize(csv, split);
writeFileSync(join(OUT, 'log.txt'), (r.stdout ?? '') + '\n--stderr--\n' + (r.stderr ?? ''));
// activation check: unmodified er2-e1-armcheck.mjs on a copy without the A2 negative-control loads; A2 must itself report probe=false
const j = JSON.parse(readFileSync(join(OUT, 'cold-ab.json'), 'utf8'));
const a2 = j.runs.filter(x => x.build === 'A2'); meta.a2ProbeAllFalse = a2.length > 0 && a2.every(x => x.probe === false);
writeFileSync(join(OUT, 'cold-ab.noA2.json'), JSON.stringify({ ...j, runs: j.runs.filter(x => x.build !== 'A2') }));
const ac = spawnSync('node', ['scripts/er2-e1-armcheck.mjs', join(OUT, 'cold-ab.noA2.json')], { encoding: 'utf8' });
meta.armcheck = { exit: ac.status, out: (ac.stdout ?? '') + (ac.stderr ?? '') }; meta.ok = r.status === 0 && ac.status === 0 && meta.a2ProbeAllFalse;
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1)); console.log('cold done ok=', meta.ok, meta.armcheck.out);
