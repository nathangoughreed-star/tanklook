// New starts new (lane NW1, Nathan 2026-11-02): New / Guided / Sandbox begin from an empty tank and an empty brief, so Guided opens at World
// and not past it because the last tank's animals are still loaded. When the current tank has something to lose and is not saved, a warning
// offers Save / Start new / Cancel first. The pure part is testable.
import type { Scene, TankSetup } from '../scene/types';
import { hasState } from '../scene/brief';
import { emptyScene } from '../scene/defaults';
import { freshScene } from '../scene/freshScene';
import { applyKind, tankKind, type SetupKind } from '../scene/pickerKind';
import { parseScene } from '../scene/validate';
import { Store } from '../scene/store';

/** The tank as a fresh one of the same water type looks, for each way the app starts one (New = freshScene, a first visit or a test = emptyScene), as built and as
 *  read back by the loader (an autosave that was never touched has been through parseScene). Keyed by water type; built once. */
const baselines = new Map<SetupKind, string[]>();
/** The design: Store.designKey (no camera, viewer, brief or locks) of the tank, no project name (it is on the scene), plus the parts of `render` that are the person's
 *  choices rather than viewer preferences (background, pictures, glass, brace). `layout.kind` is the water type, which picks the baseline, so it is left out here
 *  (a fresh tank may or may not have set it). */
function designOf(t: TankSetup): string {
  const { bg, bgColor, bgSides, bgArc, bgImages, glass, glassType, brace } = t.render;
  return Store.designKey({ tanks: [{ ...t, layout: { ...t.layout, kind: undefined } }], active: 0 } as Scene) + JSON.stringify([bg, bgColor, bgSides, bgArc, bgImages, glass, glassType, brace]);
}
function baselineKeys(kind: SetupKind): string[] {
  let keys = baselines.get(kind);
  if (!keys) {
    keys = [];
    for (const make of [freshScene, emptyScene]) {
      const s = make(); applyKind(s.tanks[0], kind);
      keys.push(designOf(s.tanks[0]));
      try { keys.push(designOf(parseScene(JSON.parse(JSON.stringify(s))).scene.tanks[0])); } catch { /* the raw key still counts */ }
    }
    baselines.set(kind, keys);
  }
  return keys;
}

/** True when a tank holds anything a new start would throw away: animals, pieces, a brief (vision, owned gear, limits, picks), a pinned kit, a second tank, a resized tank,
 *  or any other design choice (B-8, 2026-12-05): the design (`Store.designKey`, which leaves out the camera, the viewer and the project name) differs from a fresh
 *  tank of the same water type, so painted scatter and plant-brush patches, sculpted terrain, substrate, gear, lighting, water and background pictures all count. */
export function hasWork(scene: Scene): boolean {
  const bare = emptyScene().tanks[0];
  return scene.tanks.length > 1 || scene.tanks.some(t =>
    t.fish.length > 0 || t.items.length > 0 || (!!t.brief && hasState(t.brief)) || !!t.product ||
    t.tank.L !== bare.tank.L || t.tank.H !== bare.tank.H || t.tank.D !== bare.tank.D ||
    !baselineKeys(tankKind(t)).includes(designOf(t)));
}
/** Whether to warn: something to lose, and not already saved as it stands (`savedText` = the stored JSON of the tank this one came from). */
export function atStake(scene: Scene, savedText?: string | null): boolean {
  return hasWork(scene) && !sameAsSaved(scene, savedText);
}
/** Is the scene exactly what Save wrote? After a reload the resumed scene went through the parser, which can order keys differently from the text Save stored, so a
 *  plain string compare called an untouched project "unsaved" (QA6 / DQA-02: File > New asked "Replace your project?" right after Save + reload). The saved text is
 *  therefore also compared in the parser's own form; a real edit still differs in both. */
export function sameAsSaved(scene: Scene, savedText?: string | null): boolean {
  if (!savedText) return false;
  const now = JSON.stringify(scene);
  if (now === savedText) return true;
  try { return now === JSON.stringify(parseScene(savedText).scene); } catch { return false; }
}

/** The warning (index.html #newDlg). `save` tries to save and says whether it did; resolves true to go ahead, false when cancelled. */
export function confirmNew(save: () => boolean): Promise<boolean> {
  const dlg = document.getElementById('newDlg') as HTMLDialogElement;
  return new Promise(done => {
    const end = (ok: boolean) => { dlg.oncancel = dlg.onclose = null; if (dlg.open) dlg.close(); done(ok); };
    document.getElementById('newSave')!.onclick = () => { if (save()) end(true); };
    document.getElementById('newGo')!.onclick = () => end(true);
    document.getElementById('newCancel')!.onclick = () => end(false);
    dlg.oncancel = () => end(false); dlg.onclose = () => end(false);
    dlg.showModal();
  });
}
