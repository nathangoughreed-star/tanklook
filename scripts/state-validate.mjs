// Lightweight integrity check for the operational-state files (used by the queue smoke check and by hand): node scripts/state-validate.mjs
import { readFileSync, existsSync } from 'node:fs';
import { validateCurrent, validateLanes, answeredButWaiting } from './state-lib.mjs';
const errs = [];
for (const [p, fn] of [['research/chatgpt/current.json', validateCurrent], ['research/chatgpt/lanes.json', validateLanes]]) {
  if (!existsSync(p)) continue;
  try { errs.push(...fn(JSON.parse(readFileSync(p, 'utf8')))); } catch (e) { errs.push(`${p}: not valid JSON (${e.message})`); }
}
// OR-55: a decisions.md row that names an item still waiting on Nathan (and not re-verified since) fails; see answeredButWaiting in state-lib.mjs. Read-only.
if (existsSync('research/decisions.md') && existsSync('research/chatgpt/current.json')) {
  try { errs.push(...answeredButWaiting(JSON.parse(readFileSync('research/chatgpt/current.json', 'utf8')), readFileSync('research/decisions.md', 'utf8'))); } catch { /* structural errors already reported above */ }
}
if (errs.length) { for (const e of errs) console.error('state-validate: ' + e); process.exit(1); }
console.log('state-validate: ok');
