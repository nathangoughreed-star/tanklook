// R239 FN1: review tank for the fin work, `?scene=fins1` (never saved; lazy, so nothing here is in the first-tank budget). A kribensis, an oscar, an angelfish, a neon school and a
// betta near the front glass. Fin steps flip live: keys 4 = dorsal fold: auto (species default) / forced erect / forced folded (R254); 1 = motion (step 1), 2 = thickness (step 2), 3 = ray lines (step 3), 0 = all old / all new; `&fins=NNN` sets the start (e.g.
// `&fins=000` = the old fins, `&fins=101` = motion + rays). A small label shows which are on.
import { bareSetup, defaultScene } from '../scene/defaults';
import { ensureUids } from '../scene/uid';
import { SWIM, FIN_FORCE } from '../render/swim';
import type { Fish, Scene } from '../scene/types';
import type { Viewer } from '../render/viewer';

const IN = 25.4;
export function fins1Scene(): Scene {
  const S = bareSetup();
  S.tank = { L: 36 * IN, H: 16 * IN, D: 16 * IN };
  S.customTank = { name: 'Fin review tank (36 x 16 x 16 in)' };
  S.render.bg = 'blue'; S.render.bgSides = ['back'];
  S.substrate = { ...S.substrate, show: true, type: 'aragonite', fl: 2 * IN, fr: 2 * IN, bl: 2 * IN, br: 2 * IN };
  S.camera = { ...S.camera, el: 4 };
  let fid = 1;
  const fish = (species: string, x: number, y: number, depth: number, extra: Partial<Fish> = {}): Fish => ({ id: fid++, species, x, y, depth, yaw: 0, pitch: 0, roll: 0, bend: 0, ...extra });
  S.fish = [
    fish('kribensis', 200, 90, 90), fish('oscar', 560, 190, 130), fish('angel', 760, 280, 110), fish('betta', 380, 300, 60),
    ...[[250, 250], [280, 280], [300, 240], [330, 270], [260, 310], [310, 220]].map(([x, y], i) => fish('neon', x, y, 90 + (i % 3) * 25)),
  ];
  ensureUids(S);
  return { ...defaultScene(), name: 'Fin review tank', tanks: [S] };
}

/** Starts the live A/B keys and the label; returns nothing to undo (the page is a review page). */
export function fins1Controls(v: Viewer, flags: string) {
  const on = [flags[0] !== '0', flags[1] !== '0', flags[2] !== '0'];
  const label = document.createElement('div');
  label.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:50;font:13px system-ui;background:rgba(0,0,0,.65);color:#fff;padding:6px 10px;border-radius:6px;pointer-events:none';
  document.body.append(label);
  let df = 0; // 0 auto, 1 erect, 2 folded
  const apply = () => {
    FIN_FORCE.dfold = df === 1 ? 0 : df === 2 ? 1 : undefined;
    SWIM.uFnMo.value = on[0] ? 1 : 0; SWIM.uFnRay.value = on[2] ? 1 : 0;
    for (const vp of (v as unknown as { vps: { scene?: { traverse(f: (o: { userData?: Record<string, unknown>; visible: boolean }) => void): void } }[] }).vps) vp.scene?.traverse(o => { if (o.userData?.finLayer) o.visible = on[1]; });
    label.textContent = `fins:  1 motion ${on[0] ? 'ON' : 'off'}   2 thickness ${on[1] ? 'ON' : 'off'}   3 rays ${on[2] ? 'ON' : 'off'}   (0 = all old / all new)   4 dorsal ${['auto', 'ERECT', 'FOLDED'][df]}`;
    (v as unknown as { dirty: boolean }).dirty = true;
  };
  addEventListener('keydown', e => {
    if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === '1' || e.key === '2' || e.key === '3') on[+e.key - 1] = !on[+e.key - 1];
    else if (e.key === '4') df = (df + 1) % 3;
    else if (e.key === '0') { const all = on.every(Boolean); on.fill(!all); } else return;
    apply();
  });
  setInterval(apply, 1500); // the tank rebuilds its fish now and then (a new layer mesh is visible again): re-apply
  apply();
}
