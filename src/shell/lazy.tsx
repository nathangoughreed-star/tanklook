// A component whose module is fetched the first time it is drawn (lane SZ1, 2026-12-02: first-tank size budget). The shell's
// rarely-opened screens (Maker, Print, Settings, Preferences, the two workspaces) stay out of the cold-load chunk. LI1 (R339): until the
// chunk arrives the slot draws the shared loading indicator (after a short delay, busy.tsx); if the fetch fails it says so with a Retry
// (the rejected promise is dropped so Retry really fetches again) instead of staying blank. After the first load the component is
// cached, so reopening is instant.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Busy, LoadFailed } from './busy';

/** `label` names the screen in the messages; `floating` is for screens drawn over everything (the indicator then sits at the top of the window). */
export function lazyC<P, M>(load: () => Promise<M>, pick: (m: M) => ComponentType<P>, label = 'this screen', floating = false): ComponentType<P> {
  let got: ComponentType<P> | undefined, loading: Promise<void> | undefined;
  const fetchIt = () => (loading ??= load().then(m => { got = pick(m); }, e => { loading = undefined; throw e; }));
  return function Lazy(props: P) {
    const [st, setSt] = useState({ failed: false, tries: 0 }), [, tick] = useState(0);
    const go = () => {
      if (got) return;
      setSt(s => ({ ...s, failed: false }));
      fetchIt().then(() => tick(n => n + 1), () => setSt(s => ({ failed: true, tries: s.tries + 1 })));
    };
    useEffect(go, []);   // eslint-disable-line react-hooks/exhaustive-deps
    const C = got;
    if (C) return <C {...(props as any)} />;
    // a browser may keep a failed module import for the page's life: after a second failed Retry the page itself has to reload
    return st.failed ? <LoadFailed what={label} floating={floating} onRetry={go} reload={st.tries > 1} /> : <Busy label={`Loading ${label}`} floating={floating} />;
  };
}
