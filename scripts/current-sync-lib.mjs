// PURE decision logic for scripts/current-sync.mjs (no git, no network, no fs) so it can be unit-tested with synthetic fixtures.
export const STAGE = ['proposed', 'approved', 'implementing', 'verifying', 'queued', 'merged', 'live', 'closed'];
export const LIMITS = { activeReportedHours: 2, dependencyHours: 12 };
import { TRUSTED_APPS, REVIEW_PR, classifyLegacy, isTrusted } from './lib/exchange.mjs';
export { matchResponse, buildExchanges, commentFromGithub, parseBody } from './lib/exchange.mjs'; // the ONE shared parser (scripts/lib/exchange.mjs)
export const TRUSTED_REVIEW_APPS = TRUSTED_APPS;
export const REVIEW_PR_COMMENTS = REVIEW_PR; // the designated review PR (#3): the only place a completed review is read from

/** Completed independent review for one report, or why not. Never trusts an arbitrary marker comment.
 *  comments: [{id, created, issue, app, markers:[{report, revision, implementation}]}] from the designated PR only.
 *  ctx: {report, currentRevisionBlob(rev)->blob|null, currentBlob, implShas:[...], sources:{github:'ok'|'failed'}, legacyPackets?}
 *  With ctx.legacyPackets (review-submit.sh packet evidence) a legacy marker counts only when `historical-identified`; an `ambiguous` one is
 *  recorded (status 'ambiguous') and never counts as a review (Nathan amendment 1). Without it the old behaviour is kept (unit-test fixtures). */
export function reviewVerdict(comments, ctx) {
  const related = ctx.related || (() => false); // related(a, b): one commit is an ancestor of the other (queue-merge sha vs the code commit a review cites)
  if (ctx.sources?.github !== 'ok') return { status: 'unknown', why: 'GitHub review data unavailable (not evidence of no review)' };
  let outdated = null, ambiguous = null;
  for (const c of comments) {
    if (c.issue !== REVIEW_PR_COMMENTS) continue;
    if (!isTrusted(c)) continue; // channel + app + AUTHOR (owner login)
    for (const m of c.markers) {
      if (m.report !== ctx.report) continue;
      if (ctx.legacyPackets && classifyLegacy(m, ctx.legacyPackets).class === 'ambiguous') { ambiguous = ambiguous || { status: 'ambiguous', id: c.id, created: c.created, why: 'legacy marker not tied to a result request by packet evidence; counts for nothing' }; continue; }
      const same = ctx.currentBlob && ctx.currentRevisionBlob(m.revision) === ctx.currentBlob;
      const implOk = !ctx.implShas.length || ctx.implShas.some(s => m.implementation && (m.implementation.startsWith(s) || s.startsWith(m.implementation) || related(m.implementation, s)));
      if (same && implOk) return { status: 'complete', id: c.id, created: c.created };
      outdated = outdated || { status: 'outdated', id: c.id, created: c.created, why: same ? 'implementation SHA differs' : 'reviewed an earlier report revision' };
    }
  }
  return outdated || ambiguous || { status: 'none' };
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
    if (!isTrusted(c)) continue; // channel + app + AUTHOR (owner login)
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

/** The commit a queue entry name carries (SWP audit 2026-12-17, F1). scripts/queue.sh names an entry <branch>-$(git rev-parse --short HEAD); the abbreviation is
 *  7 or more hex digits and GROWS with the repository, so no fixed length may be assumed. Returns the trailing 7-40 hex digits, or null. The caller must still prove
 *  the candidate with `git cat-file -t` (an ambiguous or non-commit prefix is an error there, so it is rejected, never guessed). */
export function suffixSha(name) { return (String(name || '').match(/-([0-9a-f]{7,40})$/) || [])[1] || null; }

/** Honest source status for a fetch (F3): `ok` only when the fetch itself succeeded; an old remote-tracking ref that merely EXISTS is `cached`, never fresh. */
export function fetchStatus({ fetched, haveRef }) { return fetched ? (haveRef ? 'ok' : 'failed') : haveRef ? 'cached' : 'failed'; }

/** Names an entry's text points at (`ready/<name>` or `failed/<name>`): a name ends where the token ends. A trailing dot is sentence punctuation, not part of the name. (review 2026-12-17, F1) */
export function queueNamesIn(text) {
  return [...new Set([...String(text || '').matchAll(/(?:ready|failed)\/([\w.-]+)/g)].map(m => m[1].replace(/\.+$/, '')).filter(Boolean))];
}

/** Bind each REQUIRED queue entry name to the commit its suffix names (review 2026-12-17, F1). cat-file only proves a prefix is some commit; the entry is proved by
 *  (a) a ready/ or failed/ ref of exactly that name whose tip is, or contains, that commit, or (b) main's own merge record for exactly that name ("merge ready/<name>")
 *  that contains it. An entry that cannot be bound is UNVERIFIED, and one unverified required entry means NO stage may be derived from the rest.
 *  io = { canon(sha)->full id|null (ambiguous or unknown => null), tipOf(name)->full id|null, isAnc(a, b)->bool, mergeOf(name)->full id|null }.
 *  Returns { shas: [full ids] (only when every entry is bound), unverified: [{ name, why }] }. */
export function bindQueueEntries(names, io) {
  const bound = [], unverified = [];
  for (const name of names) {
    const raw = suffixSha(name), c = raw ? io.canon(raw) : null;
    if (!raw) { unverified.push({ name, why: 'the name carries no 7-40 digit commit suffix' }); continue; }
    if (!c) { unverified.push({ name, why: 'the suffix is not one unambiguous commit' }); continue; }
    const tip = io.tipOf(name), merge = io.mergeOf(name);
    if (tip && (tip === c || io.isAnc(c, tip))) { bound.push(c); continue; }
    if (merge && io.isAnc(c, merge)) { bound.push(c); continue; }
    unverified.push({ name, why: tip || merge ? 'the entry on record does not contain that commit' : 'no queue ref and no merge record of this name' });
  }
  return unverified.length ? { shas: [], unverified } : { shas: [...new Set(bound)], unverified };
}
