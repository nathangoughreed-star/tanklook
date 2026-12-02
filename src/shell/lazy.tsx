// A component whose module is fetched the first time it is drawn (lane SZ1, 2026-12-02: first-tank size budget). The shell's
// rarely-opened screens (Maker, Print, Settings, Preferences, the two workspaces) stay out of the cold-load chunk; until the
// chunk arrives the slot draws nothing. After the first load the component is cached, so reopening is instant.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export function lazyC<P, M>(load: () => Promise<M>, pick: (m: M) => ComponentType<P>): ComponentType<P> {
  let got: ComponentType<P> | undefined, loading: Promise<void> | undefined;
  const fetchIt = () => (loading ??= load().then(m => { got = pick(m); }));
  return function Lazy(props: P) {
    const [, tick] = useState(0);
    useEffect(() => { if (!got) void fetchIt().then(() => tick(n => n + 1)); }, []);
    const C = got;
    return C ? <C {...(props as any)} /> : null;
  };
}
