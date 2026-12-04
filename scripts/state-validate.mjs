// Lightweight integrity check for the operational-state files (used by the queue smoke check and by hand): node scripts/state-validate.mjs
import { readFileSync, existsSync } from 'node:fs';
import { validateCurrent, validateLanes } from './state-lib.mjs';
const errs = [];
for (const [p, fn] of [['research/chatgpt/current.json', validateCurrent], ['research/chatgpt/lanes.json', validateLanes]]) {
  if (!existsSync(p)) continue;
  try { errs.push(...fn(JSON.parse(readFileSync(p, 'utf8')))); } catch (e) { errs.push(`${p}: not valid JSON (${e.message})`); }
}
if (errs.length) { for (const e of errs) console.error('state-validate: ' + e); process.exit(1); }
console.log('state-validate: ok');
