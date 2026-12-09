// DQA runner (lane QA3, gh#10): node scripts/dqa-run.mjs <case> [--url http://127.0.0.1:5731/] [--mode local-production|deployed]
//   cases: 01A 01B 01C 01D | 02A..02H (see dqa-cases-*.mjs).  Serves dist/ itself when --url is not given (port 5731).
// Run it low priority, one at a time:  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/dqa-run.mjs 01A
// Evidence: research/qa/DQA-0N/<case>/<mode>/ (result.json = the evidence contract record; shots, exported designs, storage dumps).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './dqa-lib.mjs';
import { SHA, quietConsole } from './dqa-flow.mjs';

const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const which = a.find(x => !x.startsWith('--') && /^0[1-5][A-H]$/.test(x)) ?? a[0];
const URL_ = arg('url', 'http://127.0.0.1:5731/'), MODE = arg('mode', URL_.includes('127.0.0.1') ? 'local-production' : 'deployed');
const batch = which.startsWith('05') ? 'QA-005-006-retest' : 'DQA-0' + which[1];
export const OUT = join('research/qa', batch, which, MODE + (arg('tag', '') ? '-' + arg('tag', '') : '')); mkdirSync(OUT, { recursive: true });

const srv = URL_.includes('127.0.0.1') ? await serve('dist', 5731) : null;
const ctx = { url: URL_, mode: MODE, out: OUT, sha: SHA(), id: which, batch, args: a, arg, results: [], t0: Date.now() };
const mod = await import(which === '01A' ? './dqa-cases-01.mjs' : `./dqa-case-${which}.mjs`);
let code = 0;
try { await mod['run' + which](ctx); }
catch (e) { console.error('CASE ERROR', e); ctx.results.push({ step: 'harness error', verdict: 'BLOCKED', note: String(e.message).slice(0, 400) }); code = 1; }
finally {
  writeFileSync(join(OUT, 'results-summary.json'), JSON.stringify({ id: which, batch, mode: MODE, url: URL_, sha: ctx.sha, results: ctx.results, secs: Math.round((Date.now() - ctx.t0) / 1000) }, null, 1));
  console.log(`\n== ${which} (${MODE}) ==`); for (const r of ctx.results) console.log(`${r.verdict.padEnd(8)} ${r.step}${r.note ? ' :: ' + r.note : ''}`);
  srv?.close(); process.exit(code);
}
