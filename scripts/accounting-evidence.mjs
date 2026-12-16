// Gathers the EVIDENCE that account() (scripts/ledger-lib.mjs) is judged on: the only I/O in R391 accounting. Read-only; writes nothing.
//   gatherAccounting({ read(path) -> text|null, git(args[], stdinText?) -> text|null, now: ISO, upstream: 'origin/main', live: {sha}|null, sinceDays })
// returns { commitments: [{ commitment, evidence }], meta: { sourceTime, sourceRevision, readErrors }, universe, audit }. The same object is printed by
// `node scripts/status.mjs --json` (key accounting.commitments), so another reader can replay account() on exactly these arguments.
// A failed read is NEVER an empty result (R391 R5): git() returning null (not '') and read() returning null add a readErrors entry with a source name
// (git, git:rev-list, git:log, git:for-each-ref, git:cat-file, git:diff-tree, git:patch-id, git:cherry, requests.md, current.json, lanes.json, decisions.md, ...)
// and the facts that depended on it are marked unknown, not negative.
import { parseRequests, parseDecisions, parseCurrent, classifyCurrent, validateEntry, idConflicts, shasIn, splitCells, cell, rowDate, account, projectAccounting, ACCOUNTING_LIMITS } from './ledger-lib.mjs';

const RID = /\bR\d{1,3}\b/g;
const isCode = f => !(f.startsWith('research/') || f.startsWith('prompts/') || f.endsWith('.md')); // the one test for "this commit changed code"
const AUDIT = /^research\/audits\/request-audit-(\d{4}-\d{2}-\d{2})[^/]*\.md$/;
const clipText = (s, n) => { s = cell(s); return s.length > n ? s.slice(0, n - 3) + '...' : s; };
const ACTIONABLE = /\b(authori[sz]e[ds]?|approve[ds]?|proceed|go ahead|implement|build|start|do it|yes|confirm(?:ed)?)\b/i; // an owner decision that asks for work
const NOT_OPEN = /\bin force\b|\bparked\b|\bdeferred\b|defaults unchanged|\bunconfirmed\b|\brelayed\b/i; // already applied, parked, or not his word yet
const POLICY = /\b(standing|policy|principle|pacing|preference)\b/i; // a rule of the trade, not a piece of work

export function gatherAccounting({ read, git, now, upstream = 'origin/main', live = null, sinceDays = 14, head = 'HEAD' }) {
  const readErrors = [];
  const gerr = (source, problem) => { if (!readErrors.some(e => e.source === source)) readErrors.push({ source, problem, lastGoodAt: null }); };
  const nowMs = Date.parse(now);
  const text = (p, source) => { const t = read(p); if (t == null) gerr(source, `${p} could not be read`); return t; };
  const reqText = text('research/requests.md', 'requests.md'), curText = text('research/chatgpt/current.json', 'current.json'), laneText = text('research/chatgpt/lanes.json', 'lanes.json'), decText = text('research/decisions.md', 'decisions.md');
  let cur = { entries: {}, unreadable: [], objectives: [] };
  if (curText != null) { try { const j = JSON.parse(curText); cur = { ...parseCurrent(j), objectives: Array.isArray(j.objectives) ? j.objectives : [] }; } catch (e) { gerr('current.json', 'not valid JSON: ' + e.message); } }
  const { requests, waiting } = reqText != null ? parseRequests(reqText) : { requests: [], waiting: [] };
  const upstreamRevision = git(['rev-parse', upstream]);
  const gitOk = upstreamRevision != null;
  // the records are the CHECKOUT's files: report its HEAD as the revision, and say when a file differs from HEAD (uncommitted edit)
  const sourceRevision = git(['rev-parse', head]) || null;
  for (const p of ['research/requests.md', 'research/chatgpt/current.json', 'research/chatgpt/lanes.json']) {
    const mine = read(p), committed = git(['show', `${head}:${p}`]);
    if (mine != null && committed && mine.replace(/\r\n/g, '\n').trim() !== committed.replace(/\r\n/g, '\n').trim()) gerr('working-tree', `${p} differs from ${head} (an edit not yet committed is read; remote readers cannot see it)`);
  }
  if (!gitOk) gerr('git', `cannot resolve ${upstream}; no git fact is used`);
  if (!live) gerr('live', 'deployed version unknown; live status is not concluded');
  // git reads: null = the command failed (never "empty"); '' = it ran and printed nothing
  const G = (a, source, input) => { const o = git(a, input); if (o == null) gerr(source, `git ${a[0]} failed or could not run`); return o; };
  const L = (a, source, input) => { const o = G(a, source, input); return o == null ? null : o.split('\n').filter(Boolean); };

  // git facts, per id: code commits naming it (recent), and failed/ commits whose content is not on the upstream
  const sinceIso = new Date(nowMs - sinceDays * 86400000).toISOString();
  const upList = gitOk ? L(['rev-list', upstream], 'git:rev-list') : null; // every commit on the upstream, one call
  const mainKnown = gitOk && upList != null; // when false, "on main" is unknown: no contradiction is built from it
  const onUp = new Set(upList || []);
  const upArr = [...onUp];
  const commitsBy = new Map();
  if (gitOk) for (const c of (G(['log', '--all', `--since=${sinceIso}`, `--until=${now}`, '--format=@@%H|%aI|%s', '--name-only'], 'git:log') || '').split('@@').slice(1)) {
    const [h, ...fs] = c.trim().split('\n'); const [sha, at, ...sub] = h.split('|'); const subject = sub.join('|');
    const work = fs.filter(Boolean).some(isCode);
    for (const r of new Set(subject.match(RID) || [])) (commitsBy.get(r) || commitsBy.set(r, []).get(r)).push({ sha, at, subject, work, onMain: onUp.has(sha) });
  }
  // which row shas exist: one cat-file --batch-check for all of them
  const rowShas = [...new Set(requests.flatMap(r => shasIn([r.shaCol, r.merged, r.liveCol].join(' '))))];
  const known = new Set(); // (full oids)
  if (gitOk && rowShas.length) for (const l of (G(['cat-file', '--batch-check'], 'git:cat-file', rowShas.join('\n') + '\n') || '').split('\n')) { const m = /^(\S+) commit /.exec(l); if (m) known.add(m[1]); }
  const knownArr = () => [...known], has = s => gitOk && (known.has(s) || knownArr().some(k => k.startsWith(s)) || (!rowShas.includes(s) && git(['cat-file', '-t', s]) === 'commit'));
  const mainBySubject = new Map(); // subject -> commits on the upstream (since 11-01): the only place a copy of a failed commit's patch is looked for
  if (gitOk) for (const l of (L(['log', upstream, '--format=%H|%s', '--since=2026-11-01'], 'git:log') || [])) { const i = l.indexOf('|'); (mainBySubject.get(l.slice(i + 1)) || mainBySubject.set(l.slice(i + 1), []).get(l.slice(i + 1))).push(l.slice(0, i)); }
  const mainSubjects = { has: x => mainBySubject.has(x) };
  const readyTips = gitOk ? (L(['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/ready/'], 'git:for-each-ref') || []) : [];
  const inReady = new Set(); // commits a queued entry carries that the upstream does not: one rev-list per ready tip
  for (const t of readyTips) for (const c of (L(['rev-list', t, `^${upstream}`], 'git:rev-list') || [])) inReady.add(c);
  const failedRaw = [], audit = []; // audit: every (ref, commit, landed) the fast method decided, for comparison with `git cherry`
  // Failed branches in a FIXED number of git calls (a call costs about half a second on the shared PC; one per ref took 50 s):
  // one log gives the whole graph, dates and files of everything failed/ holds that the upstream lacks; the refs' reach is walked here;
  // one diff-tree + one patch-id decide "content already on main" (what `git cherry` did per ref), against upstream commits with the same subject.
  const failedList = gitOk ? L(['for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/remotes/origin/failed/'], 'git:for-each-ref') : null;
  const failedTips = (failedList || []).map(l => l.split(' '));
  let failedUnknown = !gitOk || failedList == null; // can the stranded-submission list be trusted at all?
  const graph = new Map();
  if (failedTips.length) {
    const gl = G(['log', '--format=@@%H|%P|%aI|%s', '--name-only', `^${upstream}`, ...failedTips.map(t => t[1])], 'git:log');
    if (gl == null) failedUnknown = true;
    for (const c of (gl || '').split('@@').slice(1)) {
      const [h, ...fs] = c.split('\n'); const [sha, par, at, ...sub] = h.split('|');
      graph.set(sha, { sha, parents: par.split(' ').filter(Boolean), at, subject: sub.join('|'), files: fs.map(x => x.trim()).filter(Boolean), work: fs.map(x => x.trim()).filter(Boolean).some(isCode) });
    }
  }
  const cand = [...graph.values()].filter(c => Date.parse(c.at) <= nowMs && c.parents.length < 2 && !/^(queue failed|Merge )/.test(c.subject));
  // row shas the queue rewrote on landing: not an ancestor of the upstream, but their CONTENT may be (same patch id). Title alone proves nothing.
  const fullOf = s2 => [...known].find(k => k.startsWith(s2)) || null;
  const extra = [];
  const unlanded = [...known].filter(k => !onUp.has(k));
  if (gitOk && unlanded.length) for (const c of (G(['log', '--no-walk=unsorted', '--format=@@%H|%aI|%P', '--name-only', ...unlanded], 'git:log') || '').split('@@').slice(1)) { const [h, ...fs] = c.split('\n'); const [sha, at, par] = h.split('|'); if ((par || '').split(' ').filter(Boolean).length < 2) extra.push({ sha, at, files: fs.map(x => x.trim()).filter(Boolean) }); } // a merge has no patch to compare
  // a copy of a patch on the upstream has the same file set: index upstream commits (since the oldest candidate) by file set, then patch-id only the matches
  const key = fs => [...fs].sort().join('\n');
  const twins = new Map();
  let twinsOk = true;
  if (cand.length || extra.length) {
    const since = new Date(Math.min(...[...cand, ...extra].map(c => Date.parse(c.at))) - 86400000).toISOString();
    const tl = G(['log', upstream, '--no-merges', `--since=${since}`, '--format=@@%H', '--name-only'], 'git:log');
    if (tl == null) twinsOk = false;
    for (const c of (tl || '').split('@@').slice(1)) { const [h, ...fs] = c.split('\n'); const f = fs.map(x => x.trim()).filter(Boolean); if (f.length) (twins.get(key(f)) || twins.set(key(f), []).get(key(f))).push(h.trim()); }
  }
  const pid = new Map(); // sha -> patch id
  const ids = [...new Set([...cand, ...extra].filter(c => c.files.length && twins.has(key(c.files))).flatMap(c => [c.sha, ...twins.get(key(c.files))]))];
  if (ids.length) {
    const patches = G(['diff-tree', '--stdin', '-p', '-r'], 'git:diff-tree', ids.join('\n') + '\n');
    if (patches != null) for (const l of (G(['patch-id'], 'git:patch-id', patches + '\n') || '').split('\n')) { const [id, sha] = l.split(' '); if (sha) pid.set(sha, id); }
    const missing = ids.filter(x => !pid.has(x));
    if (pid.size === 0) gerr('git:patch-id', 'patch ids could not be computed; rewritten shas are not matched by content');
    else if (missing.length) gerr('git:patch-id', `patch ids were computed for ${pid.size} of ${ids.length} commits; the rest are unknown, not "different"`);
  }
  const twinMain = new Map(); // row sha -> the commit on the upstream with the same patch (a rewritten sha that did land)
  for (const x of extra) { const mine = pid.get(x.sha); const t = mine && (twins.get(key(x.files)) || []).find(m => m !== x.sha && pid.get(m) === mine); if (t) twinMain.set(x.sha, t); }
  // safety: if the patch ids could not be computed (a git helper that ignores stdin), do not guess "not landed": ask `git cherry` per ref instead
  const cherryLanded = new Set(), cherryAsked = new Set();
  if (ids.length && pid.size === 0) for (const [ref] of failedTips) { const cl = L(['cherry', '-v', upstream, ref], 'git:cherry'); if (cl) for (const l of cl) { const [sign, sha] = l.split(' '); cherryAsked.add(sha); if (sign === '-') cherryLanded.add(sha); } }
  // content on main: 'landed' | 'not' | 'unknown' (an unreadable comparison is unknown, never "not landed")
  const cmp = c => {
    if (cherryLanded.has(c.sha)) return 'landed';
    if (cherryAsked.has(c.sha)) return 'not';
    if (!twinsOk) return 'unknown';
    const tw = twins.get(key(c.files)) || [];
    if (!c.files.length || !tw.length) return 'not';
    const mine = pid.get(c.sha); if (!mine) return 'unknown';
    if (tw.some(m => pid.get(m) === mine)) return 'landed';
    return tw.every(m => pid.has(m)) ? 'not' : 'unknown';
  };
  if (!failedUnknown) for (const [ref, tip] of failedTips) {
    const seen = new Set(), stack = [tip];
    while (stack.length) { const x = stack.pop(); if (seen.has(x) || !graph.has(x)) continue; seen.add(x); stack.push(...graph.get(x).parents); }
    for (const c of [...cand].reverse()) if (seen.has(c.sha)) { const k = cmp(c); audit.push({ ref: ref.replace('origin/', ''), sha: c.sha, landed: k === 'landed', ...(k === 'unknown' ? { unknown: true } : {}) }); if (k !== 'landed') failedRaw.push({ ref: ref.replace('origin/', ''), sha: c.sha, subject: c.subject, at: c.at, work: c.work, unknown: k === 'unknown' }); }
  }
  const failedBy = new Map();
  for (const f of failedRaw) for (const r of new Set(f.subject.match(RID) || [])) (failedBy.get(r) || failedBy.set(r, []).get(r)).push({ ref: f.ref, sha: f.sha, at: f.at || null, work: f.work, subject: f.subject, content: inReady.has(f.sha) ? 'in-ready' : f.unknown ? 'unknown' : 'not-on-main', titleOnMain: mainSubjects.has(f.subject) });
  const conflicts = idConflicts(requests);
  const isOnMain = s => { if (!mainKnown) return false; const f = fullOf(s) || s; return onUp.has(f) || upArr.some(c => c.startsWith(s)) || twinMain.has(f); };
  const liveList = live?.sha && has(live.sha) ? L(['rev-list', live.sha], 'git:rev-list') : null;
  const liveArr = liveList, liveSet = liveArr ? new Set(liveArr) : null;
  const isLive = s => { if (!liveSet) return false; const f = fullOf(s) || s; return liveSet.has(f) || liveArr.some(c => c.startsWith(s)) || (twinMain.has(f) && liveSet.has(twinMain.get(f))); };
  let lanes = [];
  if (laneText != null) { try { const j = JSON.parse(laneText); if (!Array.isArray(j.lanes)) throw new Error('no "lanes" array'); lanes = j.lanes.map(l => l.id); } catch (e) { gerr('lanes.json', 'not usable: ' + e.message); } }
  const laneOf = r => { const w = String(r?.chat || '').match(/\b[A-Z]{1,3}\d{1,3}\b/g) || []; return w.find(x => lanes.includes(x)) || w[0] || null; };

  const objectives = cur.objectives.filter(o => o && o.id);
  const standingFor = (id, e) => { const o = objectives.find(o => e?.objective === o.id && new RegExp('\\b' + id + '\\b').test(String(o.criteria || ''))); return o ? { id: o.id, state: o.state } : null; };

  // one commitment per RECORD (a reused id is two), plus entries that have no row (orphans, W ids included)
  const base = k => k.replace(/#\d+$/, '');
  const recs = requests.map(r => ({ commitment: { id: r.id, key: r.key, ...(laneOf(r) ? { lane: laneOf(r) } : {}) }, row: r, entry: cur.entries[r.key] || null }));
  const haveRow = new Set(requests.map(r => r.key)), waitIds = new Set(waiting.map(w => w.id));
  for (const [k, e] of Object.entries(cur.entries)) if (!haveRow.has(k) && !waitIds.has(k)) recs.push({ commitment: { id: base(k), key: k }, row: null, entry: e, orphan: true });
  for (const w of waiting) recs.push({ commitment: { id: w.id, key: w.id }, row: { kind: 'waiting', key: w.id, ...w }, entry: cur.entries[w.id] || null });
  for (const u of cur.unreadable) { const at = recs.find(x => x.commitment.key === u.id); if (at) at.entry = { __unreadable: u.problem }; else recs.push({ commitment: { id: base(u.id), key: u.id }, row: null, entry: { __unreadable: u.problem }, orphan: true }); }
  const open = e => !e || !['finished', 'abandoned', 'superseded'].includes(e.state);
  const laneCount = new Map(); for (const x of recs) { const l = x.commitment.lane; if (l && x.row?.kind !== 'waiting' && open(x.entry)) laneCount.set(l, (laneCount.get(l) || 0) + 1); }
  const knownIds = new Set([...recs.map(x => x.commitment.id)]);

  // decisions.md: every decision that names an id is attached to it (an owner decision basis for a hold or a cancellation)
  const decRows = decText != null ? parseDecisions(decText) : null;
  if (decRows && !decRows.length) gerr('decisions.md', 'no decision rows could be parsed from research/decisions.md');
  const decBy = new Map();
  for (const d of decRows || []) for (const r of new Set([d.words, d.scope, d.source].join(' ').match(/\bR\d+\b/g) || [])) (decBy.get(r) || decBy.set(r, []).get(r)).push({ date: d.date, status: d.status });

  const namesMemo = new Map();
  const namesId = (sha, id) => { const k = sha + ' ' + id; if (!namesMemo.has(k)) namesMemo.set(k, ((G(['log', '-1', '--format=%s', sha], 'git:log') || '').match(RID) || []).includes(id)); return namesMemo.get(k); };
  const codeCommit = sha => { const o = G(['diff-tree', '--no-commit-id', '--name-only', '-r', sha], 'git:diff-tree'); return o != null && o.split('\n').filter(Boolean).some(isCode); }; // a docs-only (or unreadable) commit carries no delivery
  const auditMemo = new Map();
  const readAudit = p => { if (!auditMemo.has(p)) { const t = read(p); if (t == null) gerr('audit', `${p} (cited in current.json) could not be read`); auditMemo.set(p, t); } return auditMemo.get(p); };
  /** A recorded NEGATIVE check naming THIS id: a request-audit table row, dated by the file name, whose class says authorized-never-started or started-and-stalled. */
  const negativeCheck = (id, entry) => {
    if (conflicts.has(id)) return null;
    for (const p of Array.isArray(entry.evidence) ? entry.evidence.map(String) : []) {
      const m = AUDIT.exec(p); if (!m) continue;
      const t = readAudit(p); if (t == null) continue;
      const line = t.split('\n').find(l => l.startsWith('|') && splitCells(l)[0] === id); if (!line) continue;
      const c = splitCells(line);
      if (/^F[12]\b/.test(c[4] || '') || /never started|not started|never merged|unmerged|not on main/i.test(line)) return { id, path: p, date: m[1], scope: `audit row ${id}, class ${c[4] || '?'}: ${clipText(c[3] || '', 60)}` };
    }
    return null;
  };

  const commitments = recs.map(({ commitment, row, entry, orphan }) => {
    const ev = { now };
    if (row) ev.row = row;
    if (entry) ev.entry = entry.__unreadable ? { __unreadable: entry.__unreadable } : entry;
    if (orphan) ev.orphan = true;
    const cf = conflicts.get(commitment.id); if (cf) ev.conflict = [...new Set(cf)];
    const cm = commitsBy.get(commitment.id); if (cm) ev.commits = cm;
    const fl = failedBy.get(commitment.id); if (fl) ev.failed = fl;
    const so = standingFor(commitment.id, entry); if (so) ev.standing = so;
    const dc = decBy.get(commitment.id); if (dc) ev.decisions = dc;
    if (commitment.lane && laneCount.has(commitment.lane)) ev.laneShare = { lane: commitment.lane, count: laneCount.get(commitment.lane) };
    const valid = entry && !entry.__unreadable && !validateEntry(entry).length;
    if (valid) {
      const nc = negativeCheck(commitment.id, entry); if (nc) ev.negativeCheck = nc;
      if (['finished', 'superseded', 'abandoned'].includes(entry.state)) {
        const closure = {};
        if (entry.state === 'finished') {
          // a sha that only names a BUILD ("live build f2035c71") is always on main and proves nothing, so it is never counted
          const evShas = shasIn(JSON.stringify(entry.evidence || []).replace(/\bbuilds?\s+[0-9a-f]{7,40}\b/gi, '')).filter(has);
          if (evShas.length) closure.evidenceShas = evShas.map(x => ({ sha: x, onMain: isOnMain(x), namesId: namesId(x, commitment.id) }));
        } else {
          const note = [entry.note, entry.action, entry.reason].filter(Boolean).join(' ');
          const succ = [...new Set(note.match(/\bR\d+\b/g) || [])].filter(x => x !== commitment.id);
          if (succ.length) closure.successors = Object.fromEntries(succ.map(x => [x, { exists: knownIds.has(x), ambiguous: conflicts.has(x) }]));
        }
        if (Object.keys(closure).length) ev.closure = closure;
      }
    }
    if (row && valid) {
      const shas = shasIn([row.shaCol, row.merged, row.liveCol].join(' ')).filter(has);
      const closureShas = (ev.closure?.evidenceShas || []);
      if (shas.length) ev.shas = shas.map(s => ({ sha: s, onMain: isOnMain(s), onLive: live ? isLive(s) : null }));
      let d = [];
      if (shas.length && mainKnown) {
        d = classifyCurrent(row, entry, { has, isOnMain, isLive, liveKnown: !!live, now: nowMs }).discrepancies;
        if (entry.stage === 'live' && !shas.some(isOnMain)) d.push('current.json says live; none of the shas in the ledger row is on main, by ancestry or by content (same patch)'); // true in both modes: "live" implies "on main"
      }
      // The entry's own evidence may name the commit that really carried the work (the row keeps an old branch sha). It clears ONLY the old-reference
      // contradiction, and only when that commit is on main, names THIS id and changed code (not docs only), and no failed submission for this id is still
      // open. A live contradiction is cleared only if that same commit is in the observed live build. Nothing else is ever cleared by a subject mention.
      const sameIdOpen = (failedBy.get(commitment.id) || []).some(f => f.content === 'not-on-main' || f.content === 'unknown');
      const carriers = closureShas.filter(x => x.onMain && x.namesId).map(x => x.sha).filter(x => !sameIdOpen && codeCommit(x));
      if (d.length && carriers.length) {
        const isLiveD = x => /ancestor of the live build/.test(x);
        const liveCarrier = carriers.find(x => isLive(x));
        const left = d.filter(x => isLiveD(x) ? !liveCarrier : false);
        if (left.length < d.length) ev.carriedBy = (liveCarrier && d.some(isLiveD) ? liveCarrier : carriers[0]);
        d = left;
      }
      if (entry.state === 'finished' && mainKnown) for (const x of closureShas) if (!x.onMain && x.namesId) d.push(`the entry's evidence cites ${String(x.sha).slice(0, 8)}, which names ${commitment.id} but is not on main`);
      if (d.length) ev.discrepancies = [...new Set(d)];
      if (!live && entry.stage === 'live' && shas.length) ev.liveUnknown = true;
    } else if (valid && entry.state === 'finished' && mainKnown) {
      const d = (ev.closure?.evidenceShas || []).filter(x => !x.onMain && x.namesId).map(x => `the entry's evidence cites ${String(x.sha).slice(0, 8)}, which names ${commitment.id} but is not on main`);
      if (d.length) ev.discrepancies = d;
    }
    return { commitment, evidence: ev };
  });

  // ---- the universe: commitments no row or entry carries (R391 R1) -----------------------------------------------------------------
  // Mapped = the record exists. Decisions and failed submissions that map to nothing become checks; policy notes and non-actionable answers
  // are counted, not listed. A source that could not be read is a disclosed unknown item, never "no missing commitments".
  const startMs = Date.parse(ACCOUNTING_LIMITS.start + 'T00:00:00Z');
  const universe = { decisionsRead: decText != null, failedListRead: !failedUnknown, decisions: { total: decRows ? decRows.length : null, sinceStart: 0, mapped: 0, unlinked: 0, notActionable: 0 }, submissions: { unmapped: 0 } };
  const add = (key, row, source) => commitments.push({ commitment: { id: key, key }, evidence: { now, row: { kind: row.kind, key, record: row.record, reason: row.reason, at: row.at || null } } });
  if (decText == null) add('UNIVERSE-decisions.md', { kind: 'universe', record: 'research/decisions.md', reason: 'research/decisions.md could not be read: whether an authorized decision has no commitment row is unknown (not "no missing commitments")' });
  else if (decRows && !decRows.length) add('UNIVERSE-decisions.md', { kind: 'universe', record: 'research/decisions.md', reason: 'research/decisions.md has no parsable decision rows: whether an authorized decision has no commitment row is unknown' });
  else {
    decRows.forEach((d, i) => {
      const dm = rowDate(d.date, nowMs);
      if (!(dm >= startMs)) return; // older decisions are reconciled gradually, not one by one
      universe.decisions.sinceStart++;
      const t = [d.words, d.scope, d.source].join(' '), ids = [...new Set(t.match(RID) || [])];
      if (ids.some(x => knownIds.has(x))) { universe.decisions.mapped++; return; }
      const actionable = ACTIONABLE.test(d.words) && !NOT_OPEN.test(d.status) && !POLICY.test([d.scope, d.words].join(' '));
      if (!actionable) { universe.decisions.notActionable++; return; }
      universe.decisions.unlinked++;
      add(`DEC-${d.date}-${i + 1}`, { kind: 'decision', record: `research/decisions.md ${d.date}`, at: Number.isFinite(dm) ? new Date(dm).toISOString() : null, reason: ids.length ? `decision ${d.date} names ${ids.join(', ')}, which has no row in requests.md and no current.json entry: ${clipText(d.scope, 90)}` : `decision ${d.date} authorizes work but names no request id, so no row carries it: ${clipText(d.scope, 90)}` });
    });
  }
  if (failedUnknown) add('UNIVERSE-failed-submissions', { kind: 'universe', record: 'git refs failed/*', reason: `the failed submissions could not be listed (${readErrors.filter(e => /^git/.test(e.source)).map(e => e.source).join(', ') || 'git'}): whether work is stranded with no commitment row is unknown` });
  else {
    const rowText = requests.map(r => [r.shaCol, r.merged, r.liveCol, r.next, r.ask].join(' ')).join(' ') + ' ' + JSON.stringify(cur.entries);
    const knownSha = new Set(shasIn(rowText)), seenSha = new Set();
    for (const f of failedRaw) {
      if (seenSha.has(f.sha)) continue; seenSha.add(f.sha);
      if (inReady.has(f.sha) || f.work === false) continue; // queued continues by itself; a records-only commit is not built work
      const ids = [...new Set(f.subject.match(RID) || [])];
      if (ids.some(x => knownIds.has(x)) || [...knownSha].some(k => f.sha.startsWith(k))) continue;
      universe.submissions.unmapped++;
      add(`FAILED-${f.sha.slice(0, 8)}`, { kind: 'submission', record: `git ${f.ref} ${f.sha.slice(0, 8)}`, at: f.at || null, reason: `failed code submission ${f.ref} (${clipText(f.subject, 80)}) ${ids.length ? 'names ' + ids.join(', ') + ', which has no row in requests.md and no current.json entry' : 'names no request id'}; its content is not on main${f.unknown ? ' (the comparison with main was unreadable: unknown)' : ''}` });
    }
  }
  if (readErrors.length) for (const c of commitments) c.evidence.readErrors = readErrors.map(({ source, problem }) => ({ source, problem }));
  return { commitments, meta: { sourceTime: now, sourceRevision, upstreamRevision: upstreamRevision || null, readErrors }, universe, audit };
}

/** Run account() over gathered commitments and project. */
export function runAccounting(g) {
  const items = g.commitments.map(c => account(c.commitment, c.evidence));
  return { ...projectAccounting(items, g.meta), commitments: g.commitments };
}
