// "My tanks": named scenes saved in this browser, each with a small preview picture (Nathan 2026-10-12).
// Separate from the autosave slot (store.ts STORAGE_KEY): the index holds names + pictures, each scene its own key,
// so listing the tanks never parses every scene. Browser-only, so the UI keeps Download for anything worth keeping.
import type { Scene } from './types';
import { SceneError, parseScene } from './validate';

export const LIB_KEY = 'tanklook.library';
const sceneKey = (id: string) => `tanklook.lib.${id}`;

export interface LibEntry { id: string; name: string; saved: number; thumb: string; tanks: number }

type St = Storage | undefined;
const ls = (): St => { try { return globalThis.localStorage; } catch { return undefined; } };

const isEntry = (e: unknown): e is LibEntry => {
  const x = e as LibEntry;
  return !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.saved === 'number' && typeof x.thumb === 'string';
};

const PAYLOAD_PREFIX = 'tanklook.lib.';
/** The index as stored (no repair, no write): what a save merges into. */
function readIndex(st: St): LibEntry[] {
  try {
    const a: unknown = JSON.parse(st?.getItem(LIB_KEY) ?? '[]');
    return Array.isArray(a) ? a.filter(isEntry) : [];
  } catch { return []; }
}
const badOrphans = new Set<string>();   // `id:length` of payloads that did not parse, so a listing does not re-parse them every time

/** Orphan repair (R340): a payload `tanklook.lib.<id>` that parses as a scene but has no index entry (a concurrent save once dropped it)
 *  gets an entry again, with the scene's own name and the time it was found. Writes the index once, never touches or deletes a payload;
 *  a deleted tank has no payload (deleteFromLib removes it), so it is not brought back. Storage without key enumeration is skipped. */
function repairOrphans(st: St, list: LibEntry[]): LibEntry[] {
  try {
    if (!st || typeof st.length !== 'number' || typeof st.key !== 'function') return list;
    const known = new Set(list.map(x => x.id)), found: LibEntry[] = [], have = new Set<string>();
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i);
      if (!k || !k.startsWith(PAYLOAD_PREFIX)) continue;
      const id = k.slice(PAYLOAD_PREFIX.length), txt = st.getItem(k);
      if (id) have.add(id);
      if (!id || known.has(id) || txt == null || badOrphans.has(`${id}:${txt.length}`)) continue;
      try {
        const { scene } = parseScene(txt);
        found.push({ id, name: scene.name || 'Recovered tank', saved: Date.now(), thumb: '', tanks: scene.tanks.length });
      } catch { badOrphans.add(`${id}:${txt.length}`); }
    }
    const live = list.filter(x => have.has(x.id));   // QA-007: an entry whose payload is gone (a delete that could not update the index) is not offered
    if (!found.length) return live;
    const merged = [...found, ...readIndex(st).filter(x => !found.some(f => f.id === x.id))];
    try { st.setItem(LIB_KEY, JSON.stringify(merged)); } catch { /* storage full: still list them this time */ }
    return merged.filter(x => have.has(x.id) || found.some(f => f.id === x.id));
  } catch { return list; }
}

/** Saved tanks, newest first (payload-backed tanks missing from the index are put back, see repairOrphans). */
export function listLib(st: St = ls()): LibEntry[] {
  try { return repairOrphans(st, readIndex(st)).sort((p, q) => q.saved - p.saved); } catch { return []; }
}

const MERGE_TRIES = 3;
/** Put `e` at the top of the index as it is NOW (re-read, so another tab's entry survives), then read it back; a tab that wrote
 *  in between could have replaced the index, so merge again (up to MERGE_TRIES). False when the entry never stuck. */
function mergeIntoIndex(st: Storage, e: LibEntry): boolean {
  for (let i = 0; i < MERGE_TRIES; i++) {
    st.setItem(LIB_KEY, JSON.stringify([e, ...readIndex(st).filter(x => x.id !== e.id)]));
    if (readIndex(st).some(x => x.id === e.id && x.saved === e.saved)) return true;
  }
  return false;
}

/** Save under `id` (replacing it) or as a new entry. Throws a readable error when storage is full or blocked. */
export function saveToLib(scene: Scene, thumb: string, id?: string, st: St = ls()): LibEntry {
  if (!st) throw new Error('This browser is blocking site storage, so tanks can’t be saved here. Use Download to keep a file.');
  const e: LibEntry = { id: id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: scene.name, saved: Date.now(), thumb, tanks: scene.tanks.length };
  const prev = st.getItem(sceneKey(e.id)), prevEntry = readIndex(st).find(x => x.id === e.id);
  let ok = false;
  try {
    st.setItem(sceneKey(e.id), JSON.stringify(scene));
    ok = mergeIntoIndex(st, e);
  } catch { /* handled below */ }
  if (!ok) {
    // put back only what is ours (this payload, this entry in the index as it is now), so another tab's work is never touched
    try {
      if (prev == null) st.removeItem(sceneKey(e.id)); else st.setItem(sceneKey(e.id), prev);
      const rest = readIndex(st).filter(x => x.id !== e.id), idx = prevEntry ? [prevEntry, ...rest] : rest;
      if (idx.length || st.getItem(LIB_KEY) != null) st.setItem(LIB_KEY, JSON.stringify(idx));
    } catch { /* nothing more to do */ }
    throw new Error('This browser’s storage is full. Delete some saved tanks, or use Download to keep this one as a file.');
  }
  return e;
}

/** Open a saved tank (older saves are upgraded exactly like old files). */
export function loadFromLib(id: string, st: St = ls()) {
  const txt = st?.getItem(sceneKey(id));
  if (!txt) throw new SceneError('That saved tank is no longer in this browser.');
  return parseScene(txt);
}

/** What a delete really did (QA-007): 'deleted' = payload and index entry both gone; 'failed' = the payload is still stored (nothing was
 *  changed, the tank is still saved); 'partial' = the payload is gone but the index entry could not be removed (listLib hides such an
 *  entry, so it is never offered as openable); 'missing' = there was nothing to delete. */
export type LibDelete = 'deleted' | 'failed' | 'partial' | 'missing';
const INDEX_TRIES = 2;
export function deleteFromLib(id: string, st: St = ls()): LibDelete {
  if (!st) return 'failed';
  const key = sceneKey(id);
  let had: boolean;
  try {
    had = st.getItem(key) != null;
    if (had) { try { st.removeItem(key); } catch { /* checked below: it may or may not have gone */ } if (st.getItem(key) != null) return 'failed'; }
  } catch { return 'failed'; }
  let listed = false;
  try { listed = readIndex(st).some(x => x.id === id); } catch { /* treat as unlisted */ }
  if (!listed) return had ? 'deleted' : 'missing';
  // payload first, then the entry (re-read each try so another tab's entries survive); verify the entry is really gone
  for (let i = 0; i < INDEX_TRIES; i++) {
    try {
      st.setItem(LIB_KEY, JSON.stringify(readIndex(st).filter(x => x.id !== id)));
      if (!readIndex(st).some(x => x.id === id)) return 'deleted';
    } catch { /* try again, then report partial */ }
  }
  return 'partial';
}

/** The stored JSON of a saved tank (what Save wrote), or null: lets New tell a tank that is already saved from one that would be lost. */
export function libText(id: string, st: St = ls()): string | null {
  try { return st?.getItem(sceneKey(id)) ?? null; } catch { return null; }
}
