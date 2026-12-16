// R393 (offline, Nathan 2026-12-16): saving the app on this device is the person's choice. On a first visit a small question appears ("Save for offline use" / "Not now");
// whichever they pick it is asked only once, and Settings > Offline use has the same button at any time. Saving sends public/sw.js the list of every fish picture and the
// worker downloads everything (app files, pictures, fish; scripts/offline-list-plugin.mjs says how many MB), reporting progress. Someone who saved is topped up quietly on later
// visits (only what is missing). Nothing downloads before the person says yes. Loaded lazily by src/main.ts; plain DOM, no UI framework.
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export interface OfflineState { phase: 'idle' | 'saving' | 'saved' | 'failed'; done: number; total: number; savedAt: string | null }

const CHOICE = 'tanklook.offline';        // 'yes' | 'no': the answer to the first-visit question
const SAVED_AT = 'tanklook.offlineSavedAt'; // ISO time of the last complete save
const ls = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** Ask the first-visit question only when the browser can save, nothing was answered yet and storage works (so the answer sticks). */
export const shouldAsk = (choice: string | null, canSave: boolean, storageWorks: boolean): boolean => canSave && storageWorks && choice === null;
export const choice = (st: Store | null = ls()): string | null => { try { return st?.getItem(CHOICE) ?? null; } catch { return null; } };

let state: OfflineState = { phase: 'idle', done: 0, total: 0, savedAt: (() => { try { return ls()?.getItem(SAVED_AT) ?? null; } catch { return null; } })() };
if (state.savedAt) state.phase = 'saved';
const subs = new Set<() => void>();
const set = (p: Partial<OfflineState>) => { state = { ...state, ...p }; subs.forEach(f => f()); };
export const getState = (): OfflineState => state;
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

let userStart = false, mbCache: number | null = null;
/** The download size in MB from offline-list.json (built from the real files); null when it cannot be read (offline). */
export async function sizeMb(): Promise<number | null> {
  if (mbCache !== null) return mbCache;
  try { const j = await (await fetch('./offline-list.json', { cache: 'no-cache' })).json(); mbCache = typeof j.mb === 'number' ? j.mb : null; } catch { /* offline */ }
  return mbCache;
}
/** Can this browser save the app (a service worker is controlling the page)? */
export const canSave = (): boolean => typeof caches !== 'undefined' && !!navigator.serviceWorker?.controller;

async function send() {
  const reg = await navigator.serviceWorker.ready;
  const { photoFishUrls } = await import('../art/photofish');
  reg.active?.postMessage({ type: 'precache', extra: photoFishUrls().map(u => new URL(u, location.href).href) });
}
/** The person chose to save (the question or Settings): remember it, download, show progress. */
export function saveNow() {
  try { ls()?.setItem(CHOICE, 'yes'); } catch { /* the save still runs this visit */ }
  userStart = true; set({ phase: 'saving', done: 0, total: 0 });
  void send().catch(() => set({ phase: 'failed' }));
}

function onMessage(e: MessageEvent) {
  const m = e.data;
  if (m?.type === 'offline-progress') { if (userStart || state.phase === 'saving') set({ phase: 'saving', done: m.done, total: m.total }); return; }
  if (m?.type !== 'offline-done') return;
  const mine = userStart; userStart = false;
  if (m.failed || m.bad) { if (mine) set({ phase: 'failed' }); else set({ phase: state.savedAt ? 'saved' : 'idle' }); return; }
  const at = new Date().toISOString();
  try { ls()?.setItem(SAVED_AT, at); } catch { /* not remembered */ }
  set({ phase: 'saved', savedAt: at });
  if (mine) bar('Saved for offline use. TankLook now opens and builds tanks with no connection.', []);
}

/** A small message at the bottom (the app's own toast look), gone after `ms`; buttons run their handler and close it. */
function bar(text: string, buttons: { label: string; primary?: boolean; run: () => void }[], ms = 15000): HTMLElement {
  const t = document.createElement('div'); t.className = 'toast fstatus'; t.setAttribute('role', 'status');
  const s = document.createElement('span'); s.textContent = text; t.append(s);
  const close = () => t.remove();
  for (const b of buttons) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn sm' + (b.primary ? ' primary' : ''); x.textContent = b.label; x.onclick = () => { close(); b.run(); }; t.append(x); }
  if (!buttons.length) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn icon ghost'; x.setAttribute('aria-label', 'Dismiss'); x.textContent = '×'; x.onclick = close; t.append(x); }
  if (ms) setTimeout(close, ms);
  const app = document.querySelector('.ui2app'); if (app) app.after(t); else document.body.append(t);
  return t;
}

/** The first-visit question. Answering or closing it counts as an answer; "Not now" is remembered, and Settings > Offline use stays available. */
async function ask() {
  const mb = await sizeMb(); if (mb === null) return;
  let answered = false;
  const no = () => { if (answered) return; answered = true; try { ls()?.setItem(CHOICE, 'no'); } catch { /* asked again next visit */ } };
  const t = bar(`Will you use TankLook without internet? Save it to this device now (one-time download of about ${mb} MB; Wi-Fi is best). You can also do this later in Settings > Offline use.`, [
    { label: `Save for offline use`, primary: true, run: () => { answered = true; saveNow(); } },
    { label: 'Not now', run: no },
  ], 0);
  t.classList.add('offlineask');
}

/** Called by src/main.ts once the service worker is running. */
export function initOffline() {
  navigator.serviceWorker.addEventListener('message', onMessage);
  const c = choice();
  if (c === 'yes') setTimeout(() => { void send().catch(() => {}); }, 12000);   // top up quietly: only what is missing downloads
  else if (c === null) setTimeout(() => { if (shouldAsk(choice(), canSave(), ls() !== null)) void ask(); }, 8000);
}
