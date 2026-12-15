// Gathers the EVIDENCE that account() (scripts/ledger-lib.mjs) is judged on: the only I/O in R391 accounting. Read-only; writes nothing.
//   gatherAccounting({ read(path) -> text|null, git(args[], stdinText?) -> text|null, now: ISO, upstream: 'origin/main', live: {sha}|null, sinceDays })
// returns { commitments: [{ commitment, evidence }], meta: { sourceTime, sourceRevision, readErrors } }. The same object is printed by
// `node scripts/status.mjs --json` (key accounting.commitments), so another reader can replay account() on exactly these arguments.
import { parseRequests, parseCurrent, classifyCurrent, idConflicts, shasIn, account, projectAccounting, ACCOUNTING_LIMITS } from './ledger-lib.mjs';

const RID = /\bR\d{1,3}\b/g;
const isCode = f => !(f.startsWith('research/') || f.startsWith('prompts/') || f.endsWith('.md')); // the one test for "this commit changed code"

export function gatherAccounting({ read, git, now, upstream = 'origin/main', live = null, sinceDays = 14, head = 'HEAD' }) {
  const readErrors = [];
  const nowMs = Date.parse(now);
  const text = (p, source) => { const t = read(p); if (t == null) readErrors.push({ source, problem: `${p} could not be read`, lastGoodAt: null }); return t; };
  const reqText = text('research/requests.md', 'requests.md'), curText = text('research/chatgpt/current.json', 'current.json'), laneText = read('research/chatgpt/lanes.json');
  let cur = { entries: {}, unreadable: [], objectives: [] };
  if (curText != null) { try { const j = JSON.parse(curText); cur = { ...parseCurrent(j), objectives: Array.isArray(j.objectives) ? j.objectives : [] }; } catch (e) { readErrors.push({ source: 'current.json', problem: 'not valid JSON: ' + e.message, lastGoodAt: null }); } }
  const { requests, waiting } = reqText != null ? parseRequests(reqText) : { requests: [], waiting: [] };
  const upstreamRevision = git(['rev-parse', upstream]);
  const gitOk = upstreamRevision != null;
  // the records are the CHECKOUT's files: report its HEAD as the revision, and say when a file differs from HEAD (uncommitted edit)
  const sourceRevision = git(['rev-parse', head]) || null;
  for (const p of ['research/requests.md', 'research/chatgpt/current.json', 'research/chatgpt/lanes.json']) {
    const mine = read(p), committed = git(['show', `${head}:${p}`]);
    if (mine != null && committed && mine.replace(/\r\n/g, '\n').trim() !== committed.replace(/\r\n/g, '\n').trim()) readErrors.push({ source: 'working-tree', problem: `${p} differs from ${head} (an edit not yet committed is read; remote readers cannot see it)`, lastGoodAt: null });
  }
  if (!gitOk) readErrors.push({ source: 'git', problem: `cannot resolve ${upstream}; no git fact is used`, lastGoodAt: null });
  if (!live) readErrors.push({ source: 'live', problem: 'deployed version unknown; live status is not concluded', lastGoodAt: null });
  const lines = a => (git(a) || '').split('\n').filter(Boolean);

  // git facts, per id: code commits naming it (recent), and failed/ commits whose content is not on the upstream
  const sinceIso = new Date(nowMs - sinceDays * 86400000).toISOString();
  const onUp = new Set(gitOk ? lines(['rev-list', upstream]) : []); // every commit on the upstream, one call (membership replaces a merge-base per sha)
  const upArr = [...onUp];
  const commitsBy = new Map();
  if (gitOk) for (const c of (git(['log', '--all', `--since=${sinceIso}`, `--until=${now}`, '--format=@@%H|%aI|%s', '--name-only']) || '').split('@@').slice(1)) {
    const [h, ...fs] = c.trim().split('\n'); const [sha, at, ...sub] = h.split('|'); const subject = sub.join('|');
    const work = fs.filter(Boolean).some(isCode);
    for (const r of new Set(subject.match(RID) || [])) (commitsBy.get(r) || commitsBy.set(r, []).get(r)).push({ sha, at, subject, work, onMain: onUp.has(sha) });
  }
  // which row shas exist: one cat-file --batch-check for all of them
  const rowShas = [...new Set(requests.flatMap(r => shasIn([r.shaCol, r.merged, r.liveCol].join(' '))))];
  const known = new Set(); // (full oids)
  if (gitOk && rowShas.length) for (const l of (git(['cat-file', '--batch-check'], rowShas.join('\n') + '\n') || '').split('\n')) { const m = /^(\S+) commit /.exec(l); if (m) known.add(m[1]); }
  const knownArr = () => [...known], has = s => gitOk && (known.has(s) || knownArr().some(k => k.startsWith(s)) || (!rowShas.includes(s) && git(['cat-file', '-t', s]) === 'commit'));
  const mainBySubject = new Map(); // subject -> commits on the upstream (since 11-01): the only place a copy of a failed commit's patch is looked for
  if (gitOk) for (const l of lines(['log', upstream, '--format=%H|%s', '--since=2026-11-01'])) { const i = l.indexOf('|'); (mainBySubject.get(l.slice(i + 1)) || mainBySubject.set(l.slice(i + 1), []).get(l.slice(i + 1))).push(l.slice(0, i)); }
  const mainSubjects = { has: x => mainBySubject.has(x) };
  const readyTips = gitOk ? lines(['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/ready/']) : [];
  const inReady = new Set(); // commits a queued entry carries that the upstream does not: one rev-list per ready tip
  for (const t of readyTips) for (const c of lines(['rev-list', t, `^${upstream}`])) inReady.add(c);
  const inReadyArr = [...inReady], failedRaw = [], audit = []; // audit: every (ref, commit, landed) the fast method decided, for comparison with `git cherry`
  // Failed branches in a FIXED number of git calls (a call costs about half a second on the shared PC; one per ref took 50 s):
  // one log gives the whole graph, dates and files of everything failed/ holds that the upstream lacks; the refs' reach is walked here;
  // one diff-tree + one patch-id decide "content already on main" (what `git cherry` did per ref), against upstream commits with the same subject.
  const failedTips = gitOk ? lines(['for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/remotes/origin/failed/']).map(l => l.split(' ')) : [];
  const graph = new Map();
  if (failedTips.length) for (const c of (git(['log', '--format=@@%H|%P|%aI|%s', '--name-only', `^${upstream}`, ...failedTips.map(t => t[1])]) || '').split('@@').slice(1)) {
    const [h, ...fs] = c.split('\n'); const [sha, par, at, ...sub] = h.split('|');
    graph.set(sha, { sha, parents: par.split(' ').filter(Boolean), at, subject: sub.join('|'), files: fs.map(x => x.trim()).filter(Boolean), work: fs.map(x => x.trim()).filter(Boolean).some(isCode) });
  }
  const cand = [...graph.values()].filter(c => Date.parse(c.at) <= nowMs && c.parents.length < 2 && !/^(queue failed|Merge )/.test(c.subject));
  // row shas the queue rewrote on landing: not an ancestor of the upstream, but their CONTENT may be (same patch id). Title alone proves nothing.
  const fullOf = s2 => [...known].find(k => k.startsWith(s2)) || null;
  const extra = [];
  const unlanded = [...known].filter(k => !onUp.has(k));
  if (gitOk && unlanded.length) for (const c of (git(['log', '--no-walk=unsorted', '--format=@@%H|%aI', '--name-only', ...unlanded]) || '').split('@@').slice(1)) { const [h, ...fs] = c.split('\n'); const [sha, at] = h.split('|'); extra.push({ sha, at, files: fs.map(x => x.trim()).filter(Boolean) }); }
  // a copy of a patch on the upstream has the same file set: index upstream commits (since the oldest candidate) by file set, then patch-id only the matches
  const key = fs => [...fs].sort().join('\n');
  const twins = new Map();
  if (cand.length || extra.length) {
    const since = new Date(Math.min(...[...cand, ...extra].map(c => Date.parse(c.at))) - 86400000).toISOString();
    for (const c of (git(['log', upstream, '--no-merges', `--since=${since}`, '--format=@@%H', '--name-only']) || '').split('@@').slice(1)) { const [h, ...fs] = c.split('\n'); const f = fs.map(x => x.trim()).filter(Boolean); if (f.length) (twins.get(key(f)) || twins.set(key(f), []).get(key(f))).push(h.trim()); }
  }
  const pid = new Map(); // sha -> patch id
  const ids = [...new Set([...cand, ...extra].filter(c => c.files.length && twins.has(key(c.files))).flatMap(c => [c.sha, ...twins.get(key(c.files))]))];
  if (ids.length) { const patches = git(['diff-tree', '--stdin', '-p', '-r'], ids.join('\n') + '\n'); if (patches != null) for (const l of (git(['patch-id'], patches + '\n') || '').split('\n')) { const [id, sha] = l.split(' '); if (sha) pid.set(sha, id); } }
  if (ids.length && pid.size === 0) readErrors.push({ source: 'patch-id', problem: 'patch ids could not be computed; rewritten shas are not matched by content', lastGoodAt: null });
  const twinMain = new Map(); // row sha -> the commit on the upstream with the same patch (a rewritten sha that did land)
  for (const x of extra) { const mine = pid.get(x.sha); const t = mine && (twins.get(key(x.files)) || []).find(m => m !== x.sha && pid.get(m) === mine); if (t) twinMain.set(x.sha, t); }
  // safety: if the patch ids could not be computed (a git helper that ignores stdin), do not guess "not landed": ask `git cherry` per ref instead
  const cherryLanded = new Set();
  if (ids.length && pid.size === 0) for (const [ref] of failedTips) for (const l of lines(['cherry', '-v', upstream, ref])) { const [sign, sha] = l.split(' '); if (sign === '-') cherryLanded.add(sha); }
  const landed = c => cherryLanded.has(c.sha) ? true : (() => { const mine = pid.get(c.sha); return !!mine && (twins.get(key(c.files)) || []).some(m => pid.get(m) === mine); })(); // content on main
  for (const [ref, tip] of failedTips) {
    const seen = new Set(), stack = [tip];
    while (stack.length) { const x = stack.pop(); if (seen.has(x) || !graph.has(x)) continue; seen.add(x); stack.push(...graph.get(x).parents); }
    for (const c of [...cand].reverse()) if (seen.has(c.sha)) { audit.push({ ref: ref.replace('origin/', ''), sha: c.sha, landed: landed(c) }); if (!landed(c)) failedRaw.push({ ref: ref.replace('origin/', ''), sha: c.sha, subject: c.subject, at: c.at, work: c.work }); }
  }
  const failedBy = new Map();
  for (const f of failedRaw) for (const r of new Set(f.subject.match(RID) || [])) (failedBy.get(r) || failedBy.set(r, []).get(r)).push({ ref: f.ref, sha: f.sha, at: f.at || null, work: f.work, subject: f.subject, content: inReady.has(f.sha) ? 'in-ready' : 'not-on-main', titleOnMain: mainSubjects.has(f.subject) });
  const conflicts = idConflicts(requests);
    const isOnMain = s => { if (!gitOk) return false; const f = fullOf(s) || s; return onUp.has(f) || upArr.some(c => c.startsWith(s)) || twinMain.has(f); };
  const liveArr = live?.sha && has(live.sha) ? lines(['rev-list', live.sha]) : null;
  const liveSet = liveArr ? new Set(liveArr) : null;
  const isLive = s => { if (!liveSet) return false; const f = fullOf(s) || s; return liveSet.has(f) || liveArr.some(c => c.startsWith(s)) || (twinMain.has(f) && liveSet.has(twinMain.get(f))); };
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

  const namesId = (sha, id) => ((git(['log', '-1', '--format=%s', sha]) || '').match(RID) || []).includes(id);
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
      if (shas.length) {
        ev.shas = shas.map(s => ({ sha: s, onMain: isOnMain(s), onLive: live ? isLive(s) : null }));
        const d = classifyCurrent(row, entry, { has, isOnMain, isLive, liveKnown: !!live, now: nowMs }).discrepancies;
        if (entry.stage === 'live' && !shas.some(isOnMain)) d.push('current.json says live; none of the shas in the ledger row is on main, by ancestry or by content (same patch)'); // true in both modes: "live" implies "on main"
        // Both conditions (on main, and its subject names THIS id): an unrelated sha in the evidence can never close anything.
        // the entry's own evidence may name the commit that really carried the work (the row keeps an old branch sha). A sha that only names a
        // BUILD ("live build f2035c71") is always on main and proves nothing, so it is never counted.
        const evShas = shasIn(JSON.stringify(entry.evidence || []).replace(/\bbuilds?\s+[0-9a-f]{7,40}\b/gi, '')).filter(x => has(x) && isOnMain(x) && namesId(x, commitment.id));
        if (d.length && evShas.length) { ev.carriedBy = evShas[0]; d.length = 0; }
        if (d.length) ev.discrepancies = [...new Set(d)];
        if (!live && entry.stage === 'live') ev.liveUnknown = true;
      }
    }
    if (readErrors.length) ev.readErrors = readErrors.map(({ source, problem }) => ({ source, problem }));
    return { commitment, evidence: ev };
  });
  return { commitments, meta: { sourceTime: now, sourceRevision, upstreamRevision: upstreamRevision || null, readErrors }, audit };
}

/** Run account() over gathered commitments and project. */
export function runAccounting(g) {
  const items = g.commitments.map(c => account(c.commitment, c.evidence));
  return { ...projectAccounting(items, g.meta), commitments: g.commitments };
}
