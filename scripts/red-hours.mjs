// The overhaul's one metric (Fable review 2026-11-30): hours per week that tanklook.com was stale, i.e. main had a
// newer commit than the last successful deploy. Reads the public GitHub Actions history (no token; one or two API
// calls). Target: under 2 hours a week (it was 16 h on 2026-11-27 alone, plus Nov 28 23:45 onward).
//   node scripts/red-hours.mjs [days=7]
const days = Number(process.argv[2] || 7);
const repo = 'nathangoughreed-star/tanklook';
const since = Date.now() - days * 864e5;
const runs = [];
for (let page = 1; page <= 5; page++) {
  const r = await fetch(`https://api.github.com/repos/${repo}/actions/runs?branch=main&per_page=100&page=${page}`, { headers: { 'User-Agent': 'glassbox-red-hours' } });
  if (!r.ok) { console.log(`GitHub API ${r.status}; try again later`); process.exit(1); }
  const j = await r.json();
  runs.push(...j.workflow_runs);
  if (j.workflow_runs.length < 100 || new Date(j.workflow_runs.at(-1).created_at) < since) break;
}
// Queue runs are on ready/* branches; their deploy job publishes main. Count a successful run of either workflow
// that deployed (deploy.yml on main, or queue.yml) as a "site updated" moment.
const q = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/queue.yml/runs?per_page=100&status=success`, { headers: { 'User-Agent': 'glassbox-red-hours' } }).then(r => r.ok ? r.json() : { workflow_runs: [] });
const deploys = [...runs.filter(r => r.conclusion === 'success'), ...q.workflow_runs]
  .map(r => new Date(r.updated_at).getTime()).sort((a, b) => a - b);
const pushes = runs.map(r => new Date(r.created_at).getTime()).sort((a, b) => a - b);
// Stale time: from each push until the next deploy that finished after it.
let stale = 0, cursor = since;
for (const p of pushes) {
  if (p < cursor) continue;
  const d = deploys.find(t => t >= p) ?? Date.now();
  stale += d - Math.max(p, cursor);
  cursor = d;
}
const h = stale / 36e5;
console.log(`last ${days} days: site stale ${h.toFixed(1)} h (${(h / days * 7).toFixed(1)} h/week); target < 2 h/week`);
