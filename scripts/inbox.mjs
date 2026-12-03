// GitHub inbox: open issues of the public repo, flagged when no R-row in research/requests.md carries gh#N.
//   node scripts/inbox.mjs        (no auth; tolerates rate limits and being offline: says so and exits 0)
// Convention: the R-row's Ask column contains `gh#N`. See research/workflow.md.
import { readFileSync } from 'node:fs';

const REPO = 'nathangoughreed-star/tanklook';
const rows = readFileSync('research/requests.md', 'utf8').split('\n').filter(l => /^\|\s*R[\w-]+\s*\|/.test(l));
const mapped = new Map();
for (const l of rows) {
  const id = l.split('|')[1].trim();
  for (const m of l.matchAll(/gh#(\d+)/g)) mapped.set(Number(m[1]), id);
}
let res;
try { res = await fetch(`https://api.github.com/repos/${REPO}/issues?state=open&per_page=100`, { headers: { 'User-Agent': 'tanklook-inbox', Accept: 'application/vnd.github+json' } }); }
catch (e) { console.log('inbox: GitHub unreachable (' + e.message + '); try again later'); process.exit(0); }
if (!res.ok) {
  const reset = res.headers.get('x-ratelimit-reset');
  console.log(`inbox: GitHub API ${res.status}${res.status === 403 || res.status === 429 ? ' (rate limited' + (reset ? ', resets ' + new Date(reset * 1000).toISOString() : '') + ')' : ''}; no result`);
  process.exit(0);
}
const issues = (await res.json()).filter(i => !i.pull_request);
const unmapped = issues.filter(i => !mapped.has(i.number));
console.log(`inbox: ${issues.length} open issue(s), ${unmapped.length} with no R-number`);
for (const i of issues) console.log(`  gh#${i.number} ${mapped.has(i.number) ? mapped.get(i.number) : 'NO R-NUMBER'}  ${i.title.slice(0, 80)}  (${i.user.login}, updated ${i.updated_at.slice(0, 10)})`);
