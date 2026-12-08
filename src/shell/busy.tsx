// LI1 (R339): one shared "this is taking a moment" indicator, so nothing that takes time looks like a hung screen. The same hand-drawn wave as
// the BuildingBar (loading.tsx). Rules: nothing for the first BUSY_DELAY_MS (the delay is CSS, so it also counts down while the main thread is
// stuck in a long synchronous task); then the wave and a label; after LONG_WAIT_MS one line saying it is still working. A failed load says so
// and offers Retry (LoadFailed). runBusy() wraps an action: it announces it, yields one frame so the indicator is painted BEFORE the work
// starts, and clears it when the work ends (<BusyBar/> in loading.tsx draws it).
import { useEffect, useState } from 'preact/hooks';

export const BUSY_DELAY_MS = 300, LONG_WAIT_MS = 3000;
export const LONG_LINE = 'Still working. This is taking longer than usual.';

const Wave = () => <svg class="loadwave" viewBox="0 0 120 14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 8c8-7 14 7 22 0s14 7 22 0 14 7 22 0 14 7 22 0 14 7 22 0" /></svg>;

/** The indicator. `floating` pins it to the top of the window (for a screen that is not in the page yet, such as the Maker). */
export function Busy({ label, hint, floating }: { label: string; hint?: string; floating?: boolean }) {
  const [long, setLong] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLong(true), LONG_WAIT_MS); return () => clearTimeout(t); }, []);
  return (
    <div class={floating ? 'gbwait gbwaitfloat glass' : 'gbwait'} role="status" aria-live="polite" aria-busy="true" data-busy={label}>
      <Wave /><span class="loadtxt">{label}</span>
      {long ? <span class="loadtip">{hint ?? LONG_LINE}</span> : null}
    </div>
  );
}

/** A load that failed: says so, with a Retry (never a blank panel). */
export function LoadFailed({ what, onRetry, floating, reload }: { what: string; onRetry: () => void; floating?: boolean; reload?: boolean }) {
  return (
    <div class={floating ? 'gbwait gbwaitfail gbwaitfloat glass' : 'gbwait gbwaitfail'} role="alert" data-loadfailed={what}>
      <span class="loadtxt">Could not load {what}. Check your connection, then try again.</span>
      <span class="gbwaitacts">
        <button type="button" class="btn sm" onClick={onRetry}>Retry</button>
        {reload ? <button type="button" class="btn sm ghost" onClick={() => location.reload()}>Reload the page</button> : null}
      </span>
    </div>
  );
}

/* ---- the imperative side: announce a wait, <BusyBar/> draws it ---- */
export type BusyDetail = { id: number; label: string; on: boolean };
let seq = 0;
export function busyBegin(label: string): () => void {
  const id = ++seq; let done = false;
  dispatchEvent(new CustomEvent<BusyDetail>('app:busy', { detail: { id, label, on: true } }));
  return () => { if (done) return; done = true; dispatchEvent(new CustomEvent<BusyDetail>('app:busy', { detail: { id, label, on: false } })); };
}
/** One painted frame (rAF, then a task), with a fallback timer: a hidden tab never runs rAF. */
export const nextFrame = () => new Promise<void>(res => {
  let fired = false; const go = () => { if (!fired) { fired = true; res(); } };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(go, 0));
  setTimeout(go, 80);
});
/** Run `fn` with the wait announced. The indicator is queued, a frame is yielded so it can paint, then `fn` runs. */
export async function runBusy<T>(label: string, fn: () => T | Promise<T>): Promise<T> {
  const end = busyBegin(label);
  try { await nextFrame(); return await fn(); } finally { end(); }
}
