// Two-slot browser lock for scripted headless Chrome/Edge (Nathan 2026-12-13: "yes, allow a second browser so lanes stop queueing").
// Slot 1 is the OLD single lock file (%TEMP%/gb-browser-c38.lock), so scripts that still wait on that file keep working: they just
// don't see slot 2. Slot 2 is %TEMP%/gb-browser-c38-2.lock. Acquire is atomic (open with 'wx'), unlike the old exists-then-write.
// Rules: never break a lock you did not take. Screenshot / functional work may use either slot. PERF, BENCHMARK and A/B timing runs
// must hold the heavy lock (%TEMP%/gb-heavy.lock, scripts/lowprio.ps1) and a heavy run takes the whole machine: slot 2 is not
// granted while gb-heavy.lock exists, and a perf run should call browserSlot(name, { exclusive: true }), which waits until BOTH slots
// are free and holds both. Stale locks (older than maxAgeMin, default 90, written by a script that died) are reported, not removed.
//   import { browserSlot } from './lib/browser-lock.mjs';
//   const release = await browserSlot('PL10');            // waits up to 20 min (opts.waitMin)
//   try { ...drive the browser... } finally { release(); }
import { existsSync, openSync, writeSync, closeSync, unlinkSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const T = process.env.TEMP ?? tmpdir();
const SLOT1 = join(T, 'gb-browser-c38.lock'), SLOT2 = join(T, 'gb-browser-c38-2.lock'), HEAVY = join(T, 'gb-heavy.lock');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function take(path, name) {
  try { const fd = openSync(path, 'wx'); writeSync(fd, String(name)); closeSync(fd); return true; }
  catch (e) { if (e.code === 'EEXIST') return false; throw e; }
}
const drop = path => { try { unlinkSync(path); } catch {} };

export function browserLockStatus() {
  const one = p => existsSync(p) ? { by: readFileSync(p, 'utf8').trim(), ageMin: Math.round((Date.now() - statSync(p).mtimeMs) / 60000) } : null;
  return { slot1: one(SLOT1), slot2: one(SLOT2), heavy: one(HEAVY) };
}

export async function browserSlot(name, { exclusive = false, waitMin = 20, pollS = 15 } = {}) {
  const until = Date.now() + waitMin * 60000;
  while (Date.now() < until) {
    if (exclusive) {
      if (take(SLOT1, name)) {
        if (take(SLOT2, name)) return () => { drop(SLOT2); drop(SLOT1); };
        drop(SLOT1);
      }
    } else {
      if (take(SLOT1, name)) return () => drop(SLOT1);
      if (!existsSync(HEAVY) && take(SLOT2, name)) return () => drop(SLOT2);
    }
    await sleep(pollS * 1000);
  }
  throw new Error(`browser lock not free after ${waitMin} min: ${JSON.stringify(browserLockStatus())}`);
}
