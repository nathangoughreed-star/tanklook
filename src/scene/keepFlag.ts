// R386: the `?keeptree` flag. OFF by default: with it off every lock, control and tool behaves exactly as before the Keep tree work. `?keeptree` in the address (or `__keepTree(true)` in the
// dev console, or setKeepTreeOn in tests) turns the new behavior on. Kept in its own tiny file so the store, the proposal checks and the shell can all read it without import cycles.
let override: boolean | null = null;
export const keepTreeOn = (): boolean => override ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('keeptree'));
export const setKeepTreeOn = (on: boolean | null) => { override = on; };
if (typeof window !== 'undefined') (window as unknown as { __keepTree?: (on: boolean | null) => void }).__keepTree = setKeepTreeOn;
