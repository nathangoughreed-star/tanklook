// Gathers the EVIDENCE that account() (scripts/ledger-lib.mjs) is judged on: the only I/O in R391 accounting. Read-only; writes nothing.
//   gatherAccounting({ read(path) -> text|null, git(args[]) -> text|null, now: ISO, upstream: 'origin/main', live: {sha}|null, sinceDays })
// returns { commitments: [{ commitment, evidence }], meta: { sourceTime, sourceRevision, readErrors } }. The same object is printed by
// `node scripts/status.mjs --json` (key accounting.commitments), so another reader can replay account() on exactly these arguments.
import { parseRequests, parseCurrent, classifyCurrent, idConflicts, shasIn, account, projectAccounting, ACCOUNTING_LIMITS } from './ledger-lib.mjs';

const RID = /\bR\d{1,3}\b/g;

export function gatherAccounting({ read, git, now, upstream = 'origin/main', live = null, sinceDays = 14 }) {
  const readErrors = [];
  const nowMs = Date.parse(now);
  const text = (p, source) => { const t = read(p); if (t == null) readErrors.push({ source, problem: `${p} could not be read`, lastGoodAt: null }); return t; };
  const reqText = text('research/requests.md', 'requests.md'), curText = text('research/chatgpt/current.json', 'current.json'), laneText = read('research/chatgpt/lanes.json');
  let cur = { entries: {}, unreadable: [], objectives: [] };
  if (curText != null) { try { const j = JSON.parse(curText); cur = { ...parseCurrent(j), objectives: Array.isArray(j.objectives) ? j.objectives : [] }; } catch (e) { readErrors.push({ source: 'current.json', problem: 'not valid JSON: ' + e.message, lastGoodAt: null }); } }
  const { requests, waiting } = reqText != null ? parseRequests(reqText) : { requests: [], waiting: [] };
  const sourceRevision = git(['rev-parse', upstream]);
  const gitOk = sourceRevision != null;
  if (!gitOk) readErrors.push({ source: 'git', problem: `cannot resolve ${upstream}; no git fact is used`, lastGoodAt: null });
  if (!live) readErrors.push({ source: 'live', problem: 'deployed version unknown; live status is not concluded', lastGoodAt: null });
  const lines = a => (git(a) || '').split('\n').filter(Boolean);

  // git facts, per id: code commits naming it (recent), and failed/ commits whose content is not on the upstream
  const sinceIso = new Date(nowMs - sinceDays * 86400000).toISOString();
  const onUp = new Set(gitOk ? lines(['rev-list', upstream, `--since=${sinceIso}`]) : []);
  const commitsBy = new Map();
  if (gitOk) for (const c of (git(['log', '--all', `--since=${sinceIso}`, `--until=${now}`, '--format=@@%H|%aI|%s', '--name-only']) || '').split('@@').slice(1)) {
    const [h, ...fs] = c.trim().split('\n'); const [sha, at, ...sub] = h.split('|'); const subject = sub.join('|');
    const work = fs.filter(Boolean).some(f => !(f.startsWith('research/') || f.startsWith('prompts/') || f.endsWith('.md')));
    for (const r of new Set(subject.match(RID) || [])) (commitsBy.get(r) || commitsBy.set(r, []).get(r)).push({ sha, at, subject, work, onMain: onUp.has(sha) });
  }
  const mainSubjects = new Set(gitOk ? lines(['log', upstream, '--format=%s', '--since=2026-11-01']) : []);
  const readyTips = gitOk ? lines(['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/ready/']) : [];
  const failedBy = new Map();
  if (gitOk) for (const ref of lines(['for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/failed/'])) {
    for (const l of lines(['cherry', '-v', upstream, ref])) {
      const [sign, sha, ...sub] = l.split(' '); const subject = sub.join(' ');
      if (sign !== '+' || /^(queue failed|Merge )/.test(subject)) continue;
      const at = (git(['log', '-1', '--format=%aI', sha]) || '').trim() || null;
      const inReady = readyTips.some(t => git(['merge-base', '--is-ancestor', sha, t]) !== null);
      for (const r of new Set(subject.match(RID) || [])) (failedBy.get(r) || failedBy.set(r, []).get(r)).push({ ref: ref.replace('origin/', ''), sha, at, subject, content: inReady ? 'in-ready' : 'not-on-main', titleOnMain: mainSubjects.has(subject) });
    }
  }
  const conflicts = idConflicts(requests);
  const isOnMain = s => gitOk && git(['merge-base', '--is-ancestor', s, upstream]) !== null;
  const has = s => gitOk && git(['cat-file', '-t', s]) === 'commit';
  const isLive = s => !!live?.sha && has(live.sha) && git(['merge-base', '--is-ancestor', s, live.sha]) !== null;
  const lanes = (() => { try { return JSON.parse(laneText || '{}').lanes || []; } catch { return []; } })().map(l => l.id);
  const laneOf = r => { const w = String(r?.chat || '').match(/\b[A-Z]{1,3}\d{1,3}\b/g) || []; return w.find(x => lanes.includes(x)) || w[0] || null; };

  const objectives = cur.objectives.filter(o => o && o.id);
  const standingFor = (id, e) => { const o = objectives.find(o => e?.objective === o.id && new RegExp('\\b' + id + '\\b').test(String(o.criteria || ''))); return o ? { id: o.id, state: o.state } : null; };

  // one commitment per RECORD (a reused id is two), plus entries that have no row
  const recs = requests.map(r => ({ commitment: { id: r.id, key: r.key, ...(laneOf(r) ? { lane: laneOf(r) } : {}) }, row: r, entry: cur.entries[r.key] || null }));
  const haveRow = new Set(requests.map(r => r.key)), baseIds = new Set(requests.map(r => r.id));
  for (const [k, e] of Object.entries(cur.entries)) if (!haveRow.has(k) && !/^W/.test(k)) recs.push({ commitment: { id: k.replace(/#\d+$/, ''), key: k }, row: null, entry: e });
  for (const w of waiting) recs.push({ commitment: { id: w.id, key: w.id }, row: { kind: 'waiting', key: w.id, ...w }, entry: cur.entries[w.id] || null });
  for (const u of cur.unreadable) { const at = recs.find(x => x.commitment.key === u.id); if (at) at.entry = { __unreadable: u.problem }; else recs.push({ commitment: { id: u.id.replace(/#\d+$/, ''), key: u.id }, row: null, entry: { __unreadable: u.problem } }); }
  const open = e => !e || !['finished', 'abandoned', 'superseded'].includes(e.state);
  const laneCount = new Map(); for (const x of recs) { const l = x.commitment.lane; if (l && x.row?.kind !== 'waiting' && open(x.entry)) laneCount.set(l, (laneCount.get(l) || 0) + 1); }

  const commitments = recs.map(({ commitment, row, entry }) => {
    const ev = { now };
    if (row) ev.row = row;
    if (entry) ev.entry = entry.__unreadable ? { __unreadable: entry.__unreadable } : entry;
    const cf = conflicts.get(commitment.id); if (cf) ev.conflict = [...new Set(cf)];
    const cm = commitsBy.get(commitment.id); if (cm) ev.commits = cm;
    const fl = failedBy.get(commitment.id); if (fl) ev.failed = fl;
    const so = standingFor(commitment.id, entry); if (so) ev.standing = so;
    if (commitment.lane && laneCount.has(commitment.lane)) ev.laneShare = { lane: commitment.lane, count: laneCount.get(commitment.lane) };
    if (row && entry && !entry.__unreadable && ['merged', 'live'].includes(entry.stage)) {
      const shas = shasIn([row.shaCol, row.merged, row.liveCol].join(' ')).filter(has);
      if (shas.length) { ev.shas = shas.map(s => ({ sha: s, onMain: isOnMain(s), onLive: live ? isLive(s) : null })); const d = classifyCurrent(row, entry, { has, isOnMain, isLive, liveKnown: !!live, now: nowMs }).discrepancies; if (d.length) ev.discrepancies = d; }
    }
    if (readErrors.length) ev.readErrors = readErrors.map(({ source, problem }) => ({ source, problem }));
    return { commitment, evidence: ev };
  });
  return { commitments, meta: { sourceTime: now, sourceRevision: sourceRevision || null, readErrors } };
}

/** Run account() over gathered commitments and project. */
export function runAccounting(g) {
  const items = g.commitments.map(c => account(c.commitment, c.evidence));
  return { ...projectAccounting(items, g.meta), commitments: g.commitments };
}
