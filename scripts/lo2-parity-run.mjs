// AX1 run 4: runs the parity stills (A/A per tree + A/B) for planted and blackwater, then diffs them with PIL. node scripts/ax1-parity-run.mjs [baseDir]
import { execFileSync } from 'node:child_process';
const BASE = process.argv[2] ?? '../ax1-base', P = 'research/screens/LO2/parity';
const scenes = [['planted', 'src/examples/planted.json'], ['blackwater', 'src/examples/ss2-blackwater.json']];
let port = 5310;
for (const [n, f] of scenes) for (const [tree, root] of [['branch', '.'], ['base', BASE]]) for (const k of [1, 2]) {
  const out = `${P}/${n}-${tree}-${k}.png`;
  const r = execFileSync('node', ['scripts/ax1-parity-still.mjs', '--root', root, '--scene', f, '--out', out, '--port', String(port++)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
  console.log(r.split('\n').filter(l => l.startsWith('{')).join(''));
}
