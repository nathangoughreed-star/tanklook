// YourArium adapter side of the (separate, local) Control Center: builds ONE read-only JSON snapshot of the request ledger,
// decisions, lanes, queue and live version. Exposed as `node scripts/status.mjs --json` (prints JSON to stdout, writes nothing).
// Pure parse/classify logic lives in scripts/ledger-lib.mjs (tests: test/controlcenter.test.ts). No agents, no paid APIs.
import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRequests, parseDecisions, classify, checkLane, buildDecisions, evidenceLinks, BUCKET_LABEL, REPO } from './ledger-lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = a => { try { return execSync('git ' + a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };

export async function buildSnapshot({ offline = false } = {}) {
  const t0 = Date.now();
  const errors = [], sources = [];
  const src = (name, ok, note) => sources.push({ name, ok, note });
  if (!offline) {
    const f1 = git('fetch -q origin main');
    const f2 = git('fetch -q --prune origin "+refs/heads/ready/*:refs/remotes/origin/ready/*" "+refs/heads/failed/*:refs/remotes/origin/failed/*"');
    if (f1 === null || f2 === null) errors.push('git fetch failed (offline?): queue and main state may be stale');
  }
  const mainSha = git('rev-parse origin/main'), mainN = Number(git('rev-list --count origin/main')) || null;
  src('git origin/main', !!mainSha, mainSha ? `build ${mainN} (${mainSha.slice(0, 8)})${offline ? ', fetch skipped' : ''}` : 'unreadable');
  let live = null;
  if (!offline) {
    try { const r = await fetch('https://tanklook.com/version.json?t=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (r.ok) live = await r.json(); else errors.push('live version.json returned HTTP ' + r.status); }
    catch (e) { errors.push('live version.json unreachable: ' + (e.cause?.code || e.message)); }
  }
  src('tanklook.com/version.json', !!live, live ? `build ${live.n} (${live.sha})` : offline ? 'skipped (--offline)' : 'unreachable: live state UNKNOWN');

  const memo = new Map();
  const m = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  const has = sha => m('has' + sha, () => git(`cat-file -t ${sha}`) === 'commit');
  const anc = (a, b) => m(`anc${a}${b}`, () => git(`merge-base --is-ancestor ${a} ${b} && echo y`) === 'y');
  const isOnMain = sha => has(sha) && anc(sha, 'origin/main');
  const liveKnown = !!(live && live.sha && has(live.sha));
  const isLive = sha => liveKnown && has(sha) && anc(sha, live.sha);
  const refList = name => (git(`for-each-ref --format="%(refname:short)|%(objectname)|%(committerdate:short)|%(subject)" refs/remotes/origin/${name}/`) || '').split('\n').filter(Boolean).map(l => { const [ref, sha, date, ...s] = l.replace(/^"|"$/g, '').split('|'); return { ref: ref.replace('origin/', ''), sha, date, subject: s.join('|') }; });
  const ready = refList('ready'), failed = refList('failed');
  src('git ready/ + failed/ refs', true, `${ready.length} ready, ${failed.length} failed`);
  // a failed/ ref is "recovered" only when every non-merge commit on it has a patch-equivalent on main (git cherry); otherwise UNKNOWN
  const recovered = ref => m('rec' + ref, () => {
    const out = git(`cherry origin/main ${ref}`);
    if (out === null) return null;
    const ls = out.split('\n').filter(Boolean);
    return ls.length > 0 && ls.every(l => l.startsWith('-')) ? true : false;
  });
  const queue = sha => {
    const r = ready.find(x => x.sha.startsWith(sha.slice(0, 7)) || sha.startsWith(x.sha.slice(0, 7)));
    if (r) return { kind: 'ready', ref: r.ref };
    const f = failed.find(x => x.sha.startsWith(sha.slice(0, 7)) || sha.startsWith(x.sha.slice(0, 7)));
    return f ? { kind: 'failed', ref: f.ref, recovered: recovered(f.ref) } : null;
  };

  const read = (p, name) => { try { const t = readFileSync(join(ROOT, p), 'utf8'); src(name, true, p + ` (${statSync(join(ROOT, p)).mtime.toISOString().slice(0, 16)}Z file time)`); return t; } catch (e) { src(name, false, 'missing: ' + p); errors.push(`cannot read ${p}`); return ''; } };
  const reqMd = read('research/requests.md', 'research/requests.md');
  const decMd = read('research/decisions.md', 'research/decisions.md');
  let lanes = { updated: 'unknown', lanes: [] };
  try { lanes = JSON.parse(readFileSync(join(ROOT, 'research/chatgpt/lanes.json'), 'utf8')); src('research/chatgpt/lanes.json', true, 'updated ' + lanes.updated + ' (coordinator-reported)'); } catch { src('research/chatgpt/lanes.json', false, 'missing or invalid'); errors.push('lanes.json unreadable: lane state unknown'); }

  const parsed = parseRequests(reqMd);
  errors.push(...parsed.errors);
  const decisions = parseDecisions(decMd);
  const ctx = { has, isOnMain, isLive, queue, liveKnown, lanes: lanes.lanes };
  const requests = parsed.requests.map(r => {
    const c = classify(r, ctx);
    const dec = decisions.filter(d => new RegExp('\\b' + r.id + '\\b').test(d.words + ' ' + d.scope + ' ' + d.source));
    return {
      key: r.key, id: r.id, asked: r.asked, ask: r.ask, area: null, stage: c.stage, actor: c.actor, bucket: c.bucket, nextAction: c.nextAction, lane: r.chat && r.chat !== '-' ? r.chat : '',
      lastUpdate: null, sha: c.sha ? c.sha.slice(0, 8) : '', where: c.where, why: c.why, flags: c.flags, discrepancies: c.discrepancies,
      evidence: evidenceLinks([r.ask, r.shaCol, r.merged, r.liveCol, r.next].join(' '), c.shas),
      detail: { section: r.section, shape: r.shape, line: r.line, shaCol: r.shaCol, merged: r.merged, liveCol: r.liveCol, next: r.next, decisionHistory: dec.map(d => `${d.date}: ${d.words} (${d.status})`) },
    };
  });
  const counts = {}; for (const r of requests) counts[r.bucket] = (counts[r.bucket] || 0) + 1;
  const stages = {}; for (const r of requests) stages[r.stage] = (stages[r.stage] || 0) + 1;
  const reconciliation = requests.filter(r => r.discrepancies.length).map(r => ({ id: r.key, notes: r.discrepancies }));
  const decisionCards = buildDecisions(parsed.waiting, requests);
  const laneRows = lanes.lanes.map(l => checkLane(l, ctx));
  for (const l of laneRows) if (l.discrepancies.length) reconciliation.push({ id: 'lane ' + l.id, notes: l.discrepancies });
  const snapshot = {
    generatedAt: new Date().toISOString(), elapsedMs: Date.now() - t0, offline,
    main: { sha: mainSha ? mainSha.slice(0, 8) : null, build: mainN }, live: live ? { build: live.n, sha: live.sha, date: live.date } : null,
    queue: { ready: ready.map(r => ({ ref: r.ref, sha: r.sha.slice(0, 8), date: r.date, subject: r.subject })), failedNotOnMain: failed.filter(f => has(f.sha) && !anc(f.sha, 'origin/main')).length, failedTotal: failed.length },
    totals: { requests: requests.length, parsedRows: parsed.requests.length, waitingRows: parsed.waiting.length, decisionsLedgerRows: decisions.length },
    counts, stages, bucketLabels: BUCKET_LABEL, sources, errors, repo: REPO,
    usage: { known: false, note: 'Actual usage totals are not collected by any existing public tool; shown as unknown (no custom telemetry in V1).' },
    decisions: decisionCards, lanes: { updated: lanes.updated, note: lanes.note || '', rows: laneRows }, reconciliation, requests,
  };
  return snapshot;
}

