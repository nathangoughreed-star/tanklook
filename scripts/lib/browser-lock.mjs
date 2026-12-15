// Browser lock for scripted headless Chrome/Edge on the shared PC. Nathan 2026-12-15 ("Yes, loosen it"): the fixed two slots became "as many as
// free memory allows, at most MAX"; timing runs still get the machine alone; a lock whose program is gone is cleared automatically.
// (History: one at a time until 2026-12-13, then two slots. The limit exists because stacked 3D renders starved the merge jobs on 2026-11-02.)
//   ordinary (pictures, clicks, reading a page): browserSlot('PL10')           slot 1 always; slots 2+ only while enough memory is free and no heavy job runs
//   PERF, BENCHMARK, A/B timing:                 browserSlot('ER1', { exclusive: true }), run through scripts/lowprio.ps1 (the heavy lock): holds every slot
// Slot 1 is the OLD single lock file (%TEMP%/gb-browser-c38.lock), so scripts that wait on that file themselves still work.
// Never delete a lock by hand: this file clears dead ones. Dead = its process is gone, or (old locks that name no process) older than LEGACY_MAX_H hours.
//   import { browserSlot } from './lib/browser-lock.mjs';
//   const release = await browserSlot('PL10');            // waits up to 20 min (opts.waitMin)
//   try { ...drive the browser... } finally { release(); }
import { openSync, writeSync, closeSync, unlinkSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { freemem, tmpdir } from 'node:os';

export const MAX = 4, LEGACY_MAX_H = 12;
const GB = 2 ** 30, KEEP_FREE = 4 * GB, PER_BROWSER = 2 * GB /* measured 2026-12-15: 1.4 GB peak with a 60 gal tank open */, WARMUP_MS = 60000;
const T = process.env.GB_LOCK_DIR ?? process.env.TEMP ?? tmpdir();   // GB_LOCK_DIR: the test's own folder
const SLOTS = Array.from({ length: MAX }, (_, i) => join(T, `gb-browser-c38${i ? '-' + (i + 1) : ''}.lock`)), HEAVY = join(T, 'gb-heavy.lock'), REAP = join(T, 'gb-browser-reap.lock');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const drop = path => { try { unlinkSync(path); } catch {} };
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

function look(path) {
  try {
    const text = readFileSync(path, 'utf8').trim(), ms = Date.now() - statSync(path).mtimeMs;
    const pid = +(/\bpid=(\d+)/.exec(text)?.[1] ?? (path === HEAVY ? /^(\d+)\b/.exec(text)?.[1] : 0) ?? 0);
    return { text, ms, pid, dead: pid ? !alive(pid) : ms > LEGACY_MAX_H * 3600e3 };
  } catch { return null; }   // no such lock, or it went away while being read
}
const create = (path, text) => {
  try { const fd = openSync(path, 'wx'); writeSync(fd, text); closeSync(fd); return true; }
  catch (e) { if (e.code === 'EEXIST' || e.code === 'EPERM' || e.code === 'EBUSY') return false; throw e; }   // EPERM / EBUSY: Windows, while another process is deleting it
};
/** Clears dead slot locks. One process at a time, and each lock is read again inside, so a lock someone has just taken is never removed. */
function reap() {
  if (!SLOTS.some(p => look(p)?.dead)) return;
  if (!create(REAP, `pid=${process.pid}`)) { if (look(REAP)?.dead) drop(REAP); return; }   // a reaper that died: cleared now, its work is done at the next look
  try { for (const p of SLOTS) { const l = look(p); if (l?.dead) { drop(p); console.error(`browser lock: cleared a dead lock (${l.text}, ${Math.round(l.ms / 60000)} min old)`); } } } finally { drop(REAP); }
}
/** Memory allows another browser: KEEP_FREE stays for everyone else, plus room for this one and for those still starting (their use does not show yet). */
export const memoryAllows = (free, starting) => free >= KEEP_FREE + PER_BROWSER * starting;

export function browserLockStatus() {
  const one = p => { const l = look(p); return l && { by: l.text, ageMin: Math.round(l.ms / 60000), dead: l.dead }; };
  return { ...Object.fromEntries(SLOTS.map((p, i) => ['slot' + (i + 1), one(p)])), heavy: one(HEAVY), freeGB: +(freemem() / GB).toFixed(1) };
}

export async function browserSlot(name, { exclusive = false, waitMin = 20, pollS = 15, free = freemem } = {}) {
  const until = Date.now() + waitMin * 60000, mine = `${name} pid=${process.pid} ${Math.random().toString(36).slice(2, 8)}`, held = [];
  const release = () => { for (const p of held.splice(0)) if (look(p)?.text === mine) drop(p); process.off('exit', release); };
  process.on('exit', release);   // process.exit() without a finally; a killed process is covered by its pid
  const take = p => create(p, mine) && !!held.push(p);
  for (;;) {
    reap();
    if (exclusive) {   // in order, keeping what it has: ordinary jobs finish and no new one gets in front; two timing runs queue at slot 1
      while (held.length < MAX && take(SLOTS[held.length])) { /* next slot */ }
      if (held.length === MAX) return release;
    } else {
      if (take(SLOTS[0])) return release;
      const heavy = look(HEAVY), starting = SLOTS.filter(p => (look(p)?.ms ?? Infinity) < WARMUP_MS).length;
      if ((!heavy || heavy.dead) && memoryAllows(free(), starting + 1)) for (const p of SLOTS.slice(1)) if (take(p)) return release;
    }
    if (Date.now() >= until) { release(); throw new Error(`browser lock not free after ${waitMin} min: ${JSON.stringify(browserLockStatus())}`); }
    await sleep(Math.min(pollS * 1000, Math.max(1, until - Date.now())));
  }
}
