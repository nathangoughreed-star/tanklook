// FM1 (R324) B-32: offline coverage replay. MEASURE ONLY (no rotation built).
//   node scripts/fm1-b32-replay.mjs run [--limit N] [--only text] [--rounds N]   replay the cells (test/fm1-b32-replay.test.ts) and write research/chatgpt/data/FM1-B32/sessions.json
//   node scripts/fm1-b32-replay.mjs analyze                                      read sessions.json, write summary.json and print the tables
// The generator's clock is not used (budgetMs is huge, so it stops on `coverage` or when sources run out): this diagnoses ranking and reach, not latency.
// Heavy: run it on an idle machine, through the machine-load rule (scripts/lowprio.ps1).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const DIR = 'research/chatgpt/data/FM1-B32', argv = process.argv.slice(2), mode = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };

if (mode === 'run') {
  const env = { ...process.env, FM1_B32: '1', FM1_B32_OUT: DIR, ...(opt('limit') ? { FM1_B32_LIMIT: opt('limit') } : {}), ...(opt('only') ? { FM1_B32_ONLY: opt('only') } : {}), ...(opt('rounds') ? { FM1_B32_ROUNDS: opt('rounds') } : {}) };
  const r = spawnSync('npx vitest run test/fm1-b32-replay.test.ts', { stdio: 'inherit', shell: true, env });
  process.exit(r.status ?? 1);
}

if (mode === 'analyze') {
  const raw = JSON.parse(fs.readFileSync(`${DIR}/sessions.json`, 'utf8')), cells = raw.cells.filter(c => c.rounds.some(r => r.ok));
  const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p, lo = Math.floor(i); return +(s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo)).toFixed(3); };
  const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : null;
  /** Looks DRAWN in a session, in order: the first pair's two, then each later round's challenger (the champion is carried, not drawn again). */
  const drawn = c => c.rounds.filter(r => r.ok).flatMap((r, i) => i === 0 ? [r.a, r.b] : [r.b]);
  const metricsOf = c => {
    const d = drawn(c), looks = d.map(x => x.look), five = looks.slice(0, 5), keys = d.map(x => `${x.look}@${x.gal}`);
    return {
      drawn: d.length, distinctLooks: new Set(looks).size, distinctCatalogue: new Set(d.filter(x => x.catalogue).map(x => x.look)).size,
      coverageAt5: five.length ? +(new Set(five).size / five.length).toFixed(3) : null, repetition: d.length ? +(1 - new Set(looks).size / d.length).toFixed(3) : null,
      sameLookOtherSize: d.length ? +((new Set(looks).size < new Set(keys).size ? new Set(keys).size - new Set(looks).size : 0) / d.length).toFixed(3) : null,
      nonCatalogueShare: d.length ? +(d.filter(x => !x.catalogue).length / d.length).toFixed(3) : null,
      pairDistances: c.rounds.filter(r => r.ok && r.pairDistance != null).map(r => r.pairDistance), strategies: c.rounds.filter(r => r.strategy).map(r => r.strategy),
      worlds: [...new Set(d.map(x => x.world))],
    };
  };
  const rows = cells.map(c => ({ ...c, m: metricsOf(c) }));
  const group = (keyOf) => { const g = new Map(); for (const r of rows) { const k = keyOf(r); g.set(k, [...(g.get(k) ?? []), r]); } return g; };
  const summarize = rs => {
    const dist = rs.flatMap(r => r.m.pairDistances);
    return { sessions: rs.length, rounds: rs.reduce((n, r) => n + r.rounds.filter(x => x.ok).length, 0), distanceQ1: q(dist, 0.25), distanceMedian: q(dist, 0.5), distanceQ3: q(dist, 0.75), distanceIQR: dist.length ? +(q(dist, 0.75) - q(dist, 0.25)).toFixed(3) : null, distanceShareOver90: dist.length ? +(dist.filter(x => x >= 0.9).length / dist.length).toFixed(3) : null,
      coverageAt5: mean(rs.map(r => r.m.coverageAt5).filter(x => x != null)), repetition: mean(rs.map(r => r.m.repetition).filter(x => x != null)), distinctLooksMean: mean(rs.map(r => r.m.distinctLooks)), distinctLooksMin: Math.min(...rs.map(r => r.m.distinctLooks)), distinctLooksMax: Math.max(...rs.map(r => r.m.distinctLooks)),
      sameLookOtherSize: mean(rs.map(r => r.m.sameLookOtherSize).filter(x => x != null)), nonCatalogueShare: mean(rs.map(r => r.m.nonCatalogueShare).filter(x => x != null)),
      sessionsWithSixPlusDistinct: +(rs.filter(r => r.m.distinctLooks >= 6).length / rs.length).toFixed(3) };
  };
  const out = { all: summarize(rows), byWorld: {}, byLock: {}, byState: {}, byBrief: {}, byStratum: {}, errors: raw.cells.filter(c => c.err).map(c => ({ cell: `${c.briefId}/${c.world}/${c.lock}/${c.state}`, err: c.err })), cellsRun: raw.cells.length, cellsWithRounds: cells.length };
  for (const [k, rs] of group(r => r.world)) out.byWorld[k] = summarize(rs);
  for (const [k, rs] of group(r => r.lock)) out.byLock[k] = summarize(rs);
  for (const [k, rs] of group(r => r.state)) out.byState[k] = summarize(rs);
  for (const [k, rs] of group(r => r.briefId)) out.byBrief[k] = summarize(rs);
  for (const [k, rs] of group(r => `${r.world}/${r.lock}/${r.state}`)) out.byStratum[k] = summarize(rs);
  fs.writeFileSync(`${DIR}/summary.json`, JSON.stringify(out, null, 1));
  const tab = (title, obj) => { console.log(`\n${title}\n| group | sessions | distance Q1 / median / Q3 (IQR) | share >= 0.9 | coverage@5 | repetition | distinct looks (mean, min-max) | same look other size | non-catalogue |\n|---|---|---|---|---|---|---|---|---|`); for (const [k, s] of Object.entries(obj)) console.log(`| ${k} | ${s.sessions} | ${s.distanceQ1} / ${s.distanceMedian} / ${s.distanceQ3} (${s.distanceIQR}) | ${s.distanceShareOver90} | ${s.coverageAt5} | ${s.repetition} | ${s.distinctLooksMean} (${s.distinctLooksMin}-${s.distinctLooksMax}) | ${s.sameLookOtherSize} | ${s.nonCatalogueShare} |`); };
  tab('ALL', { all: out.all }); tab('BY WORLD', out.byWorld); tab('BY LOCK', out.byLock); tab('BY PROJECT STATE', out.byState); tab('BY BRIEF', out.byBrief);
  console.log(`\ncells run ${out.cellsRun}, with at least one round ${out.cellsWithRounds}, errors ${out.errors.length}`);
  process.exit(0);
}
console.error('usage: node scripts/fm1-b32-replay.mjs run|analyze');
process.exit(6);
