// Generates research/chatgpt/STATUS.md for ChatGPT (it can read pushed files only). Git + deploy are authoritative;
// lanes.json is hand-edited coordinator text and is labelled unverified. Run in the coordinator's `check`, then ship the file.
//   node scripts/status.mjs            (writes research/chatgpt/STATUS.md; prints a one-line conclusion)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// `node scripts/status.mjs --json [--offline]`: print the read-only snapshot used by the local Control Center and exit (writes nothing)
if (process.argv.includes('--json')) {
  const { buildSnapshot } = await import('./ledger-snapshot.mjs');
  process.stdout.write(JSON.stringify(await buildSnapshot({ offline: process.argv.includes('--offline') })));
  process.exit(0);
}

const git = a => { try { return execSync('git ' + a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
git('fetch -q origin main');
git('fetch -q --prune origin "+refs/heads/ready/*:refs/remotes/origin/ready/*" "+refs/heads/failed/*:refs/remotes/origin/failed/*"');
const mainSha = git('rev-parse origin/main'), mainN = Number(git('rev-list --count origin/main'));
let live = null;
try { const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) live = await r.json(); } catch { /* offline */ }
const anc = (a, b) => git(`merge-base --is-ancestor ${a} ${b} && echo y`) === 'y';
const has = sha => git(`cat-file -t ${sha}`) === 'commit';
const cell = s => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const cut = (s, n) => { s = cell(s); return s.length > n ? s.slice(0, n - 1) + '...' : s; };

// merge queue
const refs = name => (git(`for-each-ref --format="%(refname:short)|%(objectname:short)|%(committerdate:short)|%(subject)" refs/remotes/origin/${name}/`) || '')
  .split('\n').filter(Boolean).map(l => { const [ref, sha, date, ...s] = l.replace(/^"|"$/g, '').split('|'); return { ref: ref.replace('origin/', ''), sha, date, subject: s.join('|') }; });
const ready = refs('ready'), failed = refs('failed');
const failedOpen = failed.filter(f => !anc(f.sha, 'origin/main'));
const branchOf = sha => [...ready.map(r => ['queued', r]), ...failed.map(r => ['failed', r])].find(([, r]) => r.sha.startsWith(sha.slice(0, 7)) || sha.startsWith(r.sha));

let lanes = { updated: 'never', lanes: [] };
if (existsSync('research/chatgpt/lanes.json')) lanes = JSON.parse(readFileSync('research/chatgpt/lanes.json', 'utf8'));
const activeLane = chat => lanes.lanes.some(l => l.status && !/^merged|^idle|^done/i.test(l.status) && new RegExp('\\b' + l.id + '\\b', 'i').test(chat || ''));
// requests: open rows only (before "## Closed")
const lines = readFileSync('research/requests.md', 'utf8').split('\n');
const closedAt = lines.findIndex(l => /^## Closed/.test(l));
const open = lines.slice(0, closedAt < 0 ? undefined : closedAt).filter(l => /^\|\s*R[\w-]+\s*\|/.test(l));
const rowsOut = [], liveIds = [], implIds = [];
const stageCount = {};
for (const l of open) {
  const c = l.split('|').map(s => s.trim());
  const [, id, , ask, chat, shaCol, merged, liveCol, next] = c;
  const gh = (l.match(/gh#(\d+)/) || [])[0] || '';
  const shas = [...(shaCol || '').matchAll(/\b[0-9a-f]{7,40}\b/g)].map(m => m[0]).filter(has);
  const sha = shas[shas.length - 1];
  let stage, where = '';
  const text = `${ask} ${merged} ${liveCol} ${next}`;
  const held = /\b(held|hold|paused|shelved|waits on nathan|waiting on nathan)\b/i.test(text);
  if (sha && live && anc(sha, live.sha)) stage = 'live';
  else if (sha && anc(sha, 'origin/main')) stage = 'merged';
  else if (sha && branchOf(sha)) { const [st, r] = branchOf(sha); stage = st; where = r.ref; }
  else if (held) stage = 'held';
  else if (sha) stage = 'verifying';
  else if (chat && chat !== '-') stage = activeLane(chat) ? 'implementing' : 'unverified (no sha; lane not in lanes.json)';
  else stage = /approved|yes/i.test(text) ? 'approved' : 'proposed';
  if (held && !['live', 'merged', 'held'].includes(stage)) where += (where ? '; ' : '') + 'held';
  stageCount[stage] = (stageCount[stage] || 0) + 1;
  if (stage === 'live') liveIds.push(id);
  else if (stage === 'implementing' || stage.startsWith('unverified')) implIds.push(`${id} ${cut(ask, 45)} (${cut(chat, 14)})`);
  else rowsOut.push(`| ${id} ${gh} | ${cut(ask, 70)} | ${cut(chat, 24)} | ${stage} | ${sha ? sha.slice(0, 8) : '-'}${where ? ' ' + cut(where, 40) : ''} | ${cut(next, 90)} |`);
}

// waiting on Nathan: the W-table plus open rows that say so
const waiting = lines.filter(l => /^\|\s*W\d+/.test(l)).map(l => { const c = l.split('|').map(s => s.trim()); return `- ${c[1]}: ${cut(c[2], 160)} (recommendation: ${cut(c[4], 100)})`; });
const waitRows = open.filter(l => /waits on nathan|waiting on nathan|ask nathan/i.test(l)).map(l => '- ' + cell(l.split('|')[1]) + ': ' + cut(l.split('|')[3], 120));

// coordinator-reported lanes
const laneRows = lanes.lanes.map(x => `| ${x.id} | ${cut(x.title, 60)} | ${cut(x.owner || '', 30)} | ${cut(x.state || 'not reported', 20)} | ${cut(x.verified || '-', 24)} | ${cut(x.status, 40)} | ${cut(x.unpushed || '-', 110)} |`);
const q = r => `  - ${r.ref} @ ${r.sha} (${r.date}): ${cut(r.subject, 80)}`;

const md = `# STATUS (generated; do not edit by hand)
Generated ${new Date().toISOString()} by \`node scripts/status.mjs\`. Source revision: origin/main ${mainSha.slice(0, 8)} (Build ${mainN}). Live: ${live ? `build ${live.n} (${live.sha}, ${live.date})${mainN - Number(live.n) > 0 ? `, ${mainN - Number(live.n)} commit(s) behind main` : ', = main'}` : 'unknown (version.json unreachable)'}.
Git and the deployed version.json are authoritative. Only pushed branches and commits are visible here. Rules: \`research/workflow.md\`.

## Merge queue (from GitHub)
- ready/ (waiting to land): ${ready.length}${ready.length ? '\n' + ready.map(q).join('\n') : ''}
- failed/ not on main: ${failedOpen.length} of ${failed.length} failed/ entries (the rest are already on main). Newest 12 (reason: the entry's CI run or \`scripts/queue-wait.sh\`; commit subject shown):
${failedOpen.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12).map(q).join('\n') || '  - none'}

## Open requests (research/requests.md; stage computed from git + deploy)
Stage counts: ${Object.entries(stageCount).map(([k, v]) => `${k} ${v}`).join(', ')}. Benchmark/review status: see Next step and the lane's research/chatgpt writeup.
| ID | Ask | Lane | Stage | SHA / branch | Next step |
|---|---|---|---|---|---|
${rowsOut.join('\n')}

## Decisions needing Nathan
${[...waiting, ...waitRows].join('\n') || '- none recorded'}
(Authorizations: \`research/decisions.md\`. A recommendation is not an authorization.)

## COORDINATOR-REPORTED, NOT VERIFIED (hand-edited research/chatgpt/lanes.json, last updated ${lanes.updated})
Unpushed local work and lane ownership as the coordinator last wrote them. Nothing here is checked against git.
| Lane | Title | Owner chat | Status | Unpushed local work |
|---|---|---|---|---|
${laneRows.join('\n') || '| - | none | | | |'}
`;
writeFileSync('research/chatgpt/STATUS.md', md);
console.log(`STATUS.md: Build ${mainN}, live ${live ? live.n : '?'}, ${open.length} open rows (${Object.entries(stageCount).map(([k, v]) => k + ' ' + v).join(', ')}), ready ${ready.length}, failed-not-on-main ${failedOpen.length}, lanes ${lanes.lanes.length}`);
