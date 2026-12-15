// PURE logic for operational state (Nathan 2026-12-04): validating and patching research/chatgpt/current.json entries, the static
// lanes.json registry, and deriving a lane's EXECUTION STATE from observations. No git, no network, no fs: unit-tested.
import { validateEntry as validateRecord, NEXT, STATE_KEYS, STAGES } from './ledger-lib.mjs'; // ONE validator for saving and reading (R391)
export { NEXT };
export const STATE = STATE_KEYS; // everything a record may hold; hand-setting is limited by validatePatch
const HAND_STATES = ['executing', 'background', 'background-job', 'dependency', 'dependency-blocked', 'capacity', 'chatgpt-review', 'nathan-decision', 'ready', 'backlog', 'finished', 'unverified', 'superseded', 'abandoned'];
// stages a lane may state; queued/merged/live/closed are DERIVED from git by scripts/current-sync.mjs, never hand-set
export const HAND_STAGES = ['proposed', 'approved', 'implementing', 'verifying', 'held', 'superseded', 'abandoned'];
export const PATCH_FIELDS = ['next', 'action', 'state', 'stage', 'decision', 'blocker', 'question', 'recommendation', 'reason', 'tier', 'note'];
export const ALL_STAGES = STAGES;
export const RETIRED_LANE_KEYS = ['status', 'state', 'verified', 'unpushed']; // dynamic lane status is derived, never hand-kept

/** Problems with a patch, as strings ([] = fine). */
export function validatePatch(patch, { create = false } = {}) {
  const errs = [];
  for (const k of Object.keys(patch)) if (!PATCH_FIELDS.includes(k) && k !== 'evidenceAdd') errs.push(`field "${k}" cannot be set by state-set`);
  if (patch.next !== undefined && !NEXT.includes(patch.next)) errs.push(`next must be one of ${NEXT.join('|')}`);
  if (patch.state !== undefined && !HAND_STATES.includes(patch.state)) errs.push(`state must be one of ${HAND_STATES.join('|')}`);
  if (patch.stage !== undefined && !HAND_STAGES.includes(patch.stage)) errs.push(`stage "${patch.stage}" is derived from git (queued/merged/live/closed); you may set ${HAND_STAGES.join('|')}`);
  if (create) for (const k of ['stage', 'next', 'action', 'state']) if (patch[k] === undefined) errs.push(`creating an entry needs ${k}`);
  if (patch.state === 'nathan-decision' && patch.next !== undefined && patch.next !== 'nathan') errs.push('state nathan-decision needs next=nathan');
  return errs;
}

/** Apply a patch to ONE entry of a parsed current.json. Returns {cur, changed:[fields]}; throws on invalid input. Other entries are untouched. */
export function applyPatch(cur, id, patch, nowIso, { create = false } = {}) {
  const errs = validatePatch(patch, { create });
  if (errs.length) throw new Error(errs.join('; '));
  const out = JSON.parse(JSON.stringify(cur));
  let e = out.entries[id];
  if (!e && !create) throw new Error(`no entry ${id} (use --create to add one)`);
  if (e && create) throw new Error(`entry ${id} already exists`);
  if (!e) e = out.entries[id] = {};
  const changed = [];
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'evidenceAdd') {
      const have = new Set(e.evidence || []); const add = v.filter(x => !have.has(x));
      if (add.length) { e.evidence = [...(e.evidence || []), ...add]; changed.push('evidence'); }
      continue;
    }
    const val = v === 'none' && k === 'blocker' ? null : v;
    if (e[k] !== val) { e[k] = val; changed.push(k); }
  }
  if (e.state !== 'nathan-decision' && e.decision && patch.decision === undefined) { delete e.decision; changed.push('decision'); } // a resolved decision leaves nothing for the reader to reject
  e.verified = nowIso;
  const merged = validateEntry(id, e); if (merged.length) throw new Error('resulting record invalid: ' + merged.join('; '));
  return { cur: out, changed };
}

/** Problems of ONE merged entry, prefixed with its id: the same validator the readers use. An entry that could not be read back is not saved. */
export function validateEntry(id, e) { return validateRecord(e).map(p => `${id}: ${p}`); }

/** Structural problems of a whole current.json ([] = fine). Unknown legacy values are reported, not silently accepted. */
export function validateCurrent(cur) {
  const errs = [];
  if (!cur || typeof cur !== 'object' || typeof cur.entries !== 'object' || cur.entries === null) return ['current.json: entries object missing'];
  for (const [id, e] of Object.entries(cur.entries)) errs.push(...validateEntry(id, e));
  return errs;
}

/** lanes.json is a STATIC registry: identity and ownership only. */
export function validateLanes(l) {
  const errs = [];
  if (!l || !Array.isArray(l.lanes)) return ['lanes.json: lanes array missing'];
  const ids = new Set();
  for (const x of l.lanes) {
    if (!x.id || !x.title) errs.push(`lane ${x.id || '?'}: id and title required`);
    if (ids.has(x.id)) errs.push(`lane ${x.id}: duplicate id`); ids.add(x.id);
    for (const k of RETIRED_LANE_KEYS) if (k in x) errs.push(`lane ${x.id}: "${k}" is derived from observation and may not be hand-kept in lanes.json`);
  }
  return errs;
}

/** Execution state of one lane from OBSERVATIONS only. Never says "stalled": inactivity is not evidence of stuck work.
 *  obs: { session: {live, running, lastActivityAt}|null, watchers: [{alive, kind}], heavy: {alive}|null }
 *  Returns { state: 'executing'|'waiting'|'inactive'|'unknown', basis, why, wakes: boolean|null } */
export function executionState(obs = {}) {
  const w = (obs.watchers || []).filter(x => x.alive), s = obs.session || null;
  if (s?.running) return { state: 'executing', basis: 'session turn open', why: 'a turn is running now', wakes: null };
  if (obs.heavy?.alive) return { state: 'executing', basis: 'background job process', why: 'a heavy job holds the lock', wakes: null };
  if (w.length) return { state: 'waiting', basis: 'dependency watcher process', why: `watcher process alive (${w.map(x => x.kind).join(', ')}); whether its exit resumes the session is NOT verified (a detached watcher does not)`, wakes: null };
  if (s) return { state: 'inactive', basis: s.live ? 'session live, idle, no job or watcher observed' : 'session process not live, no job or watcher observed',
    why: 'nothing observed running and no automatic wake registered; this is inactivity, not a finding that work is stuck', wakes: false };
  return { state: 'unknown', basis: 'no session or job data', why: 'no observation available', wakes: null };
}

/** Missed transitions: reported state vs observed state. Returns a discrepancy text or null. */
export function discrepancy(label, reported, nextActor, obs) {
  const o = executionState(obs);
  const active = ['executing', 'background', 'background-job'].includes(reported);
  if (o.state === 'unknown') return null;
  if (active && o.state === 'inactive') return `${label}: reported ${reported} but nothing is observed running and no wake is registered (${o.basis}): a transition was missed or the work finished without updating its record`;
  if (['finished', 'backlog'].includes(reported) && o.state === 'executing') return `${label}: reported ${reported} but ${o.basis} shows work running`;
  if (['dependency', 'chatgpt-review', 'dependency-blocked'].includes(reported) && nextActor === 'claude' && o.state === 'inactive') return `${label}: reported ${reported} (the lane resumes itself) but no watcher is registered and the session is inactive: nothing will wake it`;
  return null;
}
