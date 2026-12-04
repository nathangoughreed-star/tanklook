// PURE decision logic for scripts/current-sync.mjs (no git, no network, no fs) so it can be unit-tested with synthetic fixtures.
export const STAGE = ['proposed', 'approved', 'implementing', 'verifying', 'queued', 'merged', 'live', 'closed'];
export const LIMITS = { activeReportedHours: 2, dependencyHours: 12 };
export const TRUSTED_REVIEW_APPS = ['chatgpt-codex-connector'];
export const REVIEW_PR_COMMENTS = 3; // the designated review PR (#3): the only place a completed review is read from

/** Completed independent review for one report, or why not. Never trusts an arbitrary marker comment.
 *  comments: [{id, created, issue, app, markers:[{report, revision, implementation}]}] from the designated PR only.
 *  ctx: {report, currentRevisionBlob(rev)->blob|null, currentBlob, implShas:[...], sources:{github:'ok'|'failed'}} */
export function reviewVerdict(comments, ctx) {
  const related = ctx.related || (() => false); // related(a, b): one commit is an ancestor of the other (queue-merge sha vs the code commit a review cites)
  if (ctx.sources?.github !== 'ok') return { status: 'unknown', why: 'GitHub review data unavailable (not evidence of no review)' };
  let outdated = null;
  for (const c of comments) {
    if (c.issue !== REVIEW_PR_COMMENTS) continue;
    if (!TRUSTED_REVIEW_APPS.includes(c.app)) continue;
    for (const m of c.markers) {
      if (m.report !== ctx.report) continue;
      const same = ctx.currentBlob && ctx.currentRevisionBlob(m.revision) === ctx.currentBlob;
      const implOk = !ctx.implShas.length || ctx.implShas.some(s => m.implementation && (m.implementation.startsWith(s) || s.startsWith(m.implementation) || related(m.implementation, s)));
      if (same && implOk) return { status: 'complete', id: c.id, created: c.created };
      outdated = outdated || { status: 'outdated', id: c.id, created: c.created, why: same ? 'implementation SHA differs' : 'reviewed an earlier report revision' };
    }
  }
  return outdated || { status: 'none' };
}

/** Does this landed request still owe validation or dogfooding? Then deployment must not mark it finished. */
export function validationOutstanding(id, e, dogfoodIds = []) {
  return dogfoodIds.includes(id) || /dogfood|validat|verify on live|production-equivalent/i.test(`${e.action || ''} ${e.note || ''}`);
}

/** Lifecycle update when git proves a stage advance. Returns {patch, flag}. Never auto-finishes while validation is outstanding. */
export function lifecycle(id, e, target, { dogfoodIds = [] } = {}) {
  if (e.next !== 'system') return { patch: {}, flag: e.next === 'claude' && /verify on live/i.test(e.action || '') ? `${id}: landed (${target}); verify-on-live still pending` : null };
  if (target === 'merged') return { patch: { state: 'dependency', blocker: 'awaiting deploy to live', action: 'deploy lands the merged build' }, flag: null };
  if (validationOutstanding(id, e, dogfoodIds)) return { patch: { blocker: null }, flag: `${id}: LIVE but validation/dogfooding is outstanding; not marked finished (assign an owner or fold into the dogfood task)` };
  return { patch: { next: 'none', action: 'none', state: 'finished', blocker: null }, flag: null };
}

/** AGE NOTE for HAND-KEPT reported facts (secondary: staleness is detected through discrepancies and missed transitions, see state-lib). An old record is NOT evidence of stalled work: the flag asks for observed activity. */
export function freshnessFlag(label, state, verifiedAt, nowMs, kind = 'entry') {
  const age = verifiedAt ? (nowMs - Date.parse(verifiedAt)) / 3.6e6 : Infinity;
  const active = ['executing', 'background', 'background-job', 'dependency-blocked'].includes(state);
  if (active && age > LIMITS.activeReportedHours) return { kind: 'age-note', text: `${label}: reported ${state}; the record is ${age === Infinity ? 'undated' : age.toFixed(1) + ' h'} old (limit ${LIMITS.activeReportedHours} h). Reported state only: check observed activity before concluding anything (old record != stalled)` };
  if (kind === 'entry' && state === 'dependency' && age > LIMITS.dependencyHours) return { kind: 'age-note', text: `${label}: dependency not re-verified for ${Math.round(age)} h (limit ${LIMITS.dependencyHours} h)` };
  return null;
}

/** Queue branches usable for lifecycle advancement: drop failed/ entries that were superseded, and drop ready/ duplicates contained in a newer entry. */
export function usableBranches(names, { failedNames, supersededFailed, readyContainedInOther }) {
  return names.filter(n => !(failedNames.includes(n) && supersededFailed(n)) && !readyContainedInOther(n));
}

/** Exact dependency match for a waiting review: the designated PR, a trusted app, THIS report path, a revision and implementation
 *  that START WITH the expected shas (no blob equivalence, no latest-wins). Returns the matching comment or null. */
export function exactReviewMatch(comments, { report, revision, implementation }, related = () => false) {
  for (const c of comments) {
    if (c.issue !== REVIEW_PR_COMMENTS || !TRUSTED_REVIEW_APPS.includes(c.app)) continue;
    for (const m of c.markers) {
      if (m.report === report && m.revision?.startsWith(revision) && (m.implementation?.startsWith(implementation) || (m.implementation && related(m.implementation, implementation)))) return { id: c.id, created: c.created };
    }
  }
  return null;
}

/** A ready/ entry is a superseded duplicate only while UNLANDED: a commit already on main that other, later ready/ branches merely contain
 *  (they merged main) is the real landing, never a duplicate. (R299 regression 2026-12-04: PO1's ready branch contained AI1's landed commits.) */
export function isDuplicateRequeue(sha, { onMain, containedInOtherReady }) {
  return !!sha && !onMain && containedInOtherReady;
}
