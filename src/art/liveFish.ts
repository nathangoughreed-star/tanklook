/**
 * Build-B fish art on demand (lane FD, 2026-11-25). Boot used to await all 221 images (6.1 MB) before the shell appeared; now the shell
 * and the viewer start at once and only the live species a scene holds are fetched, in parallel, with the viewer's first build held for
 * them (`Viewer.holdBuild`, with a timeout that falls back to the old model). The rest load on idle, and a fish added later loads when
 * it is added. goLive (species.ts) swaps a species' art once its images are in; a species whose images fail keeps its old look.
 */
import fishLive from '../data/fishLive.json';
import { getSpecies, goLive } from '../data/species';
import type { Store } from '../scene/store';
import type { Viewer } from '../render/viewer';

const LIVE = fishLive.live as Record<string, { look: string }>;
const swapped = new Set<string>();
const attempted = new Set<string>();   // species ensureLive has finished with, loaded or not (a failed load keeps the old look for good, so the card stops waiting)
const photofish = () => import('./photofish');

/** Loads the build-B art for the live species among `ids` (all of them if `ids` is undefined) and swaps them in. Resolves to the species ids that changed look. */
export async function ensureLive(ids?: Iterable<string>): Promise<string[]> {
  const want = [...new Set(ids ?? Object.keys(LIVE))].filter(id => LIVE[id] && !swapped.has(id));
  if (!want.length) return [];
  const arts = new Map(want.map(id => [id, getSpecies(LIVE[id].look)?.art ?? '']));
  let done = new Set<string>();
  try { done = await (await photofish()).loadPhotoFish(new Set(arts.values())); } finally { for (const id of want) attempted.add(id); }
  const changed: string[] = [];
  for (const id of want) if (done.has(arts.get(id)!) && goLive(id, LIVE[id].look)) { swapped.add(id); changed.push(id); }
  return changed;
}

/**
 * QA21 (R352): true while an approved build-B species still carries its OLD look (its build-B art has not loaded yet and has not failed). A picker card
 * keys its picture by the species' look, which goLive only changes once the art is in, so until then the card showed the old model's baked still and
 * swapped to the new one a moment later (Nathan's phone, 2026-12-11). Cards draw a neutral placeholder while this is true. Never true for a species that
 * is not in fishLive.json, or one that names itself as its look.
 */
export const livePending = (id: string): boolean => !!LIVE[id] && LIVE[id].look !== id && !swapped.has(id) && !attempted.has(id);

/**
 * QA21 block 2: what a picker card draws, read in ONE step from the species as it is now (readiness and look together). A card's own load can win the
 * race against the parent's bulk load and swap the species before the parent re-renders, so the look the parent passed down can be stale: the species'
 * current look decides. An explicit `art` override (a GloFish form row) keeps the look it was given and never waits.
 */
export function cardSnapshot(id: string, look: string, art?: string): { wait: boolean; look: string } {
  if (art) return { wait: false, look };
  return { wait: livePending(id), look: getSpecies(id)?.look ?? look };
}

/** `?photoart`: every build-B fish, approved or not, plus the orchid dottyback cutout. */
async function dogfood() {
  await import('./photoart').catch(e => console.warn(e));
  const done = await (await photofish()).loadPhotoFish();
  for (const [id, e] of Object.entries(LIVE)) if (done.has(getSpecies(e.look)?.art ?? '') && goLive(id, e.look)) swapped.add(id);
}

const speciesIn = (store: Store) => store.scene.tanks.flatMap(S => (S.fish ?? []).map(f => f.species));
const ADD_MS = 3000;    // a fish added from the picker: how long its edit waits for its art
const FIRST_MS = 4000;   // how long the first build waits for in-scene art before it draws the old model

/**
 * Wires the loader to a store and its viewer: holds the viewer's build for the species of the scene being opened (the first one, and each
 * opened file / example / share link), and a fish added later as it is added (the other live fish stay unloaded).
 * Call before the viewer's first frame.
 */
export function watchLiveArt(store: Store, viewer: Viewer) {
  const dog = new URLSearchParams(location.search).has('photoart');
  const hold = (ms: number) => {
    const need = speciesIn(store).filter(id => LIVE[id] && !swapped.has(id));
    if (!need.length) return;
    const p = ensureLive(need).catch(e => console.warn(e));
    viewer.holdBuild(p, ms);
  };
  if (dog) viewer.holdBuild(dogfood().catch(e => console.warn(e)), 20000); else hold(FIRST_MS);
  store.subscribe(kind => {
    if (kind === 'load') hold(FIRST_MS);
    else if (kind === 'scene') {   // a fish added from the picker whose art is not in yet: the edit waits for it
      const need = speciesIn(store).filter(id => LIVE[id] && !swapped.has(id));
      if (need.length) { const p = ensureLive(need).catch(e => console.warn(e)); viewer.holdBuild(p, ADD_MS); }   // no old-model flash: the edit shows once the art is in (or after ADD_MS, with the old model)
    }
  });
  // EV5 (R226): no idle load of the other live looks any more (it pulled ~600 fish images a visit). Only the species a scene holds
  // load (above), and a fish added later as it is added; the picker draws the rest from its baked stills.
}
