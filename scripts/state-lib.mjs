// PURE logic for operational state (Nathan 2026-12-04): validating and patching research/chatgpt/current.json entries, the static
// lanes.json registry, and deriving a lane's EXECUTION STATE from observations. No git, no network, no fs: unit-tested.
import { validateEntry as validateRecord, NEXT, STATE_KEYS, STAGES } from './ledger-lib.mjs'; // ONE validator for saving and reading (R391)
export { NEXT };
export const STATE = STATE_KEYS; // everything a record may hold; hand-setting is limited by validatePatch
const HAND_STATES = ['executing', 'background', 'background-job', 'dependency', 'dependency-blocked', 'capacity', 'chatgpt-review', 'nathan-decision', 'ready', 'backlog', 'finished', 'unverified', 'superseded', 'abandoned'];
// stages a lane may state; queued/merged/live/closed are DERIVED from git by scripts/current-sync.mjs, never hand-set
export const HAND_STAGES = ['proposed', 'approved', 'implementing', 'verifying', 'held', 'superseded', 'abandoned'];
export const PATCH_FIELDS = ['next', 'action', 'state', 'stage', 'decision', 'blocker', 'question', 'recommendation', 'reason', 'tier', 'note', 'waitsFor', 'stoppedBecause', 'priority'];
// QA-38 2.1: checkable waits. waitsFor = list (AND) of landed:<ref>|item:<id>|after:<UTC time>|ticket:<id>|capacity:lanes[:<project>]|capacity:allowance; priority = number (1 = first)
const WAIT_RE = /^(landed:\S+|item:R?\d+|after:\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z|ticket:\S+|capacity:lanes(:\w+)?|capacity:allowance)$/;
const STOP_REF = /(D-\d{10,}-\w+|OR-\d+|owner-requirements\.md:\d+)/;
export function validateWaits(e) {
  const p = [];
  if (e.waitsFor !== undefined && e.waitsFor !== null) {
    if (!Array.isArray(e.waitsFor) || !e.waitsFor.length) p.push('waitsFor must be a non-empty array of strings');
    else for (const w of e.waitsFor) if (typeof w !== 'string' || !WAIT_RE.test(w)) p.push(`waitsFor "${w}" is not landed:|item:|after:<UTC>|ticket:|capacity:lanes|capacity:allowance`);
  }
  if (e.priority !== undefined && e.priority !== null && !(typeof e.priority === 'number' && Number.isFinite(e.priority))) p.push('priority must be a number');
  if (e.stoppedBecause !== undefined && e.stoppedBecause !== null) {
    const okWait = Array.isArray(e.waitsFor) && e.waitsFor.length && !validateWaits({ waitsFor: e.waitsFor }).length;
    if (typeof e.stoppedBecause !== 'string' || !e.stoppedBecause.trim()) p.push('stoppedBecause must be text');
    else if (!okWait && !STOP_REF.test(e.stoppedBecause)) p.push('stoppedBecause is prose only: it needs a checkable waitsFor or a decision ref (D-<id>, OR-<n>, owner-requirements.md:<line>)');
  }
  return p;
}
/** QA-38 8.1: top-level concurrency {limit, override:{limit, until, reason, source}}; a limit without a recorded source is refused. */
export function validateConcurrency(c) {
  if (c === undefined) return [];
  const p = [];
  if (!c || typeof c !== 'object' || !Number.isInteger(c.limit) || c.limit < 1) return ['concurrency.limit must be a positive integer'];
  if (!c.source || typeof c.source !== 'string') p.push('concurrency.source (the recorded decision) is required');
  if (c.override !== undefined) { const o = c.override; if (!o || !Number.isInteger(o.limit) || o.limit < 1 || !/^\d{4}-\d\d-\d\dT/.test(o.until || '') || !o.reason || !o.source) p.push('concurrency.override needs limit, until (UTC), reason, source'); }
  return p;
}
export function applyTop(cur, concurrency, nowIso) {
  const errs = validateConcurrency(concurrency); if (errs.length) throw new Error(errs.join('; '));
  const out = JSON.parse(JSON.stringify(cur)); out.concurrency = concurrency; return { cur: out, changed: ['concurrency'] };
}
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
  { const w = { ...patch }; for (const k of ['waitsFor', 'stoppedBecause', 'priority']) if (w[k] === 'none') delete w[k]; errs.push(...validateWaits(w)); }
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
    const val = v === 'none' && ['blocker', 'waitsFor', 'stoppedBecause', 'priority'].includes(k) ? null : v;
    if (e[k] !== val) { e[k] = val; changed.push(k); }
  }
  if (e.state !== 'nathan-decision' && e.decision && patch.decision === undefined) { delete e.decision; changed.push('decision'); } // a resolved decision leaves nothing for the reader to reject
  e.verified = nowIso;
  const merged = validateEntry(id, e); if (merged.length) throw new Error('resulting record invalid: ' + merged.join('; '));
  return { cur: out, changed };
}

/** Problems of ONE merged entry, prefixed with its id: the same validator the readers use. An entry that could not be read back is not saved. */
export function validateEntry(id, e) { return [...validateRecord(e), ...validateWaits(e)].map(p => `${id}: ${p}`); }

/** Structural problems of a whole current.json ([] = fine). Unknown legacy values are reported, not silently accepted. */
export function validateCurrent(cur) {
  const errs = [];
  if (!cur || typeof cur !== 'object' || typeof cur.entries !== 'object' || cur.entries === null) return ['current.json: entries object missing'];
  for (const [id, e] of Object.entries(cur.entries)) errs.push(...validateEntry(id, e));
  errs.push(...validateObjectives(cur.objectives));
  errs.push(...validateConcurrency(cur.concurrency));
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

/**
 * OR-55 answered-but-still-waiting check (READ-ONLY: reports, never edits or closes anything).
 * A research/decisions.md row names R-items in its Scope / affected-items cells (every cell except Date and Nathan's words).
 * If such an item in current.json is still waiting on Nathan (state nathan-decision, or next nathan) and its `verified`
 * stamp is not LATER than the row was written, report it. The coordinator clears it by moving state on, or by restating the
 * still-open question and re-verifying (state-set.mjs stamps `verified`), which makes it pass.
 * Row time: a row carries only MM-DD (year = `year`, default 2026), in Nathan's local time (America/New_York). It counts as
 * written at the START of that local day (00:00 ET, 05:00Z in winter), or at the time in the date cell when given ("12-16 07:37", ET).
 * Why start-of-day: end-of-day would make every same-day re-verify impossible; start-of-day still flags everything verified
 * before that morning (the 12-16 case: verified 12-15 or 12-16T02:58Z, row dated 12-16). Known gap: an item verified later on
 * the SAME ET day as an answer recorded after it is not caught (stamp resolution is a day, not a minute); put a time in the date cell to close it.
 */
function etOffsetMinutes(y, m, d, hh = 0, mm = 0) { // ET offset (minutes behind UTC) for that wall-clock moment, via Intl
  const guess = Date.UTC(y, m - 1, d, hh + 5, mm);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(guess)).map(x => [x.type, +x.value]));
  return Math.round((guess - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)) / 60000) + 0;
}
export function rowWrittenAt(dateCell, year = 2026) {
  const m = /(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(dateCell || '');
  if (!m) return null;
  const [mo, d, hh, mi] = [+m[1], +m[2], +(m[3] ?? 0), +(m[4] ?? 0)];
  const off = etOffsetMinutes(year, mo, d, hh, mi); // minutes to ADD to a local wall time to get UTC
  return new Date(Date.UTC(year, mo - 1, d, hh, mi) + off * 60000);
}
export function answeredButWaiting(cur, decisionsMd, year = 2026) {
  const errs = [];
  const entries = (cur && cur.entries) || {};
  for (const line of String(decisionsMd || '').split(/\r?\n/)) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map(s => s.trim());
    const at = rowWrittenAt(cells[0], year);
    if (!at || cells.length < 3) continue;
    const ids = new Set(cells.slice(2).join(' | ').match(/\bR\d+\b/g) || []);
    for (const id of ids) {
      const e = entries[id];
      if (!e || !(e.state === 'nathan-decision' || e.next === 'nathan')) continue;
      const ver = Date.parse(e.verified || '');
      if (Number.isFinite(ver) && ver > at.getTime()) continue;
      errs.push(`${id}: still waiting on Nathan (state ${e.state}, next ${e.next}, verified ${e.verified || 'never'}) but decisions.md row "${cells[0]}" (written ${at.toISOString()}) names it: "${(cells[1] || '').slice(0, 70)}". Move its state on, or restate the open question and re-verify (node scripts/state-set.mjs ${id} ...)`);
    }
  }
  return errs;
}

/** Objective identity (SWP audit 2026-12-17, F2): an id names ONE objective. An `objectives` array with a repeated or missing id is reported, never repaired by deleting one. */
export function validateObjectives(list) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) return ['objectives: must be an array'];
  const errs = [], seen = new Map();
  list.forEach((o, i) => {
    const id = o && typeof o.id === 'string' ? o.id.trim() : '';
    if (!id) { errs.push(`objectives[${i}]: id missing`); return; }
    if (seen.has(id)) errs.push(`objectives[${i}]: id ${id} is already used by objectives[${seen.get(id)}] (one id names one objective; merge the records, do not delete the objective)`); else seen.set(id, i);
  });
  return errs;
}
