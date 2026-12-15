// ER1: runs scripts/vf-shots.mjs (or any script given first) inside the two-slot browser lock. Timing runs: pass --exclusive and call
// through scripts/lowprio.ps1 (heavy lock), e.g.  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/er1-run.mjs --exclusive scripts/vf-shots.mjs --pairs 40 ...
import { browserSlot } from './lib/browser-lock.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const a = process.argv.slice(2), exclusive = a[0] === '--exclusive'; if (exclusive) a.shift();
const script = a.shift();
const release = await browserSlot('ER1', { exclusive, waitMin: 60 });
process.on('exit', release);
process.argv = [process.argv[0], resolve(script), ...a];
await import(pathToFileURL(resolve(script)).href);
