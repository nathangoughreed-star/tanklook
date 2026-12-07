// GitHub inbox: open issues of the public repo (flagged when no R-row in research/requests.md carries gh#N), the designated
// review PR (title '[ChatGPT review]'), and the latest comments on every listed item with full timestamp, id, link and excerpt.
// A comment is 'new' unless its id appears in research/requests.md (the coordinator records acknowledged ids in the R-row).
// Read-only: no scheduler, no wake, no credentials, never starts work.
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
// R333 research answers: an issue titled "RR-XX-n: ..." maps to its request id (research/programs/research-backlog.md),
// not to an R-row; the backlog row's status says whether it is integrated.
const rrTitle = (t) => (/^(RR-[A-Z]+-[0-9]+)(?![0-9])/.exec(t) || [])[1];
const backlog = (() => { try { return readFileSync('research/programs/research-backlog.md', 'utf8').split('\n'); } catch { return []; } })();
const rrStatus = (id) => { const l = backlog.find(x => x.startsWith(`| ${id} |`)); if (!l) return 'not in backlog'; const c = l.split('|').map(x => x.trim()); return /integrated|answered/.test(c[7] || '') ? 'integrated' : 'AWAITING INTEGRATION'; };
let res;
try { res = await fetch(`https://api.github.com/repos/${REPO}/issues?state=open&per_page=100`, { headers: { 'User-Agent': 'tanklook-inbox', Accept: 'application/vnd.github+json' } }); }
catch (e) { console.log('inbox: GitHub unreachable (' + e.message + '); try again later'); process.exit(0); }
if (!res.ok) {
  const reset = res.headers.get('x-ratelimit-reset');
  console.log(`inbox: GitHub API ${res.status}${res.status === 403 || res.status === 429 ? ' (rate limited' + (reset ? ', resets ' + new Date(reset * 1000).toISOString() : '') + ')' : ''}; no result`);
  process.exit(0);
}
const all = await res.json();
const items = all.filter(i => !i.pull_request || /^\[ChatGPT review\]$/.test(i.title));
const issues = items.filter(i => !i.pull_request);
const unmapped = items.filter(i => !mapped.has(i.number) && !rrTitle(i.title));
const reqText = readFileSync('research/requests.md', 'utf8');
console.log(`inbox: ${issues.length} open issue(s), ${items.length - issues.length} review PR(s), ${unmapped.length} with no R-number (showing up to 100 open items)`);
const H = { 'User-Agent': 'tanklook-inbox', Accept: 'application/vnd.github+json' };
for (const i of items) {
  const kind = i.pull_request ? 'PR' : 'gh';
  console.log(`  ${kind}#${i.number} ${mapped.has(i.number) ? mapped.get(i.number) : rrTitle(i.title.trim()) ? rrTitle(i.title) + ' [' + rrStatus(rrTitle(i.title)) + ']' : 'NO R-NUMBER'}  ${i.title.slice(0, 80)}  (${i.user.login}, updated ${i.updated_at})`);
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/issues/${i.number}/comments?per_page=100`, { headers: H });
    if (!r.ok) { console.log(`      comments: API ${r.status}`); continue; }
    const cs = await r.json();
    const fresh = cs.filter(c => !reqText.includes(String(c.id)));
    console.log(`      comments: ${cs.length}, new (id not in requests.md): ${fresh.length}${cs.length >= 100 ? ' (first 100 only)' : ''}`);
    for (const c of fresh.slice(-3)) console.log(`      NEW ${c.created_at} id ${c.id} ${c.user.login}${c.performed_via_github_app ? ' via ' + c.performed_via_github_app.slug : ''}: ${c.body.replace(/\s+/g, ' ').slice(0, 160)}  ${c.html_url}`);
  } catch (e) { console.log('      comments: unreachable (' + e.message + ')'); }
}
