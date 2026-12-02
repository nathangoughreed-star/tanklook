// MG2: mouth / jaw / gill-cover landmarks per species, kept apart from the generated anatomy json (brief: do not regenerate those before the schema survives gate 3).
// Three kinds, kept separate: MEASURED (read off the sheet by hand: mouth line, jaw hinge, gill cover edges), INFERRED (family rules from them), CONFIGURABLE (max gape, flare lift, softness).
// Coordinates are SHEET PIXELS of the species' side card (public/art/fish/<art>.webp, nose right); `pack` converts them to the unit body frame render/fish3d.ts builds (x = px / W - 0.5, y = (H / 2 - py) / W).
// Landmarks are independent of how they are drawn, so the render technique can change without re-marking.
export interface MouthFamily { gapeMaxDeg: number; slit: number; lift: number; } // configurable defaults by mouth family (they set defaults only, never mechanics)
export interface MouthAnatomy {
  art: string; W: number; H: number; family: 'terminal' | 'superior' | 'inferior';
  /** measured: the mouth line, from the lip front to the corner of the mouth (maxilla end) */ lipFront: [number, number]; corner: [number, number];
  /** inferred (below and behind the corner, under the front of the eye): the lower jaw's hinge */ hinge: [number, number];
  /** measured: the gill cover's rear edge and its front hinge, x at 4 heights from `gillY[0]` (top) to `gillY[1]` (bottom) */ gillY: [number, number]; gillRear: number[]; gillHinge: number[];
  /** configurable */ gapeMaxDeg?: number; slit?: number; lift?: number;
}
export const FAMILY: Record<MouthAnatomy['family'], MouthFamily> = { terminal: { gapeMaxDeg: 34, slit: 0.012, lift: 0.03 }, superior: { gapeMaxDeg: 40, slit: 0.01, lift: 0.025 }, inferior: { gapeMaxDeg: 26, slit: 0.01, lift: 0.025 } };

/** Oscar (Astronotus ocellatus), marked on oscarb.webp 2026-12-01 (see research/mg2-oscar-landmarks.png): a large terminal, slightly oblique mouth, thick lips, wide opercle. */
export const MOUTH: Record<string, MouthAnatomy> = {
  oscar: { art: 'oscarb', W: 1024, H: 578, family: 'terminal', lipFront: [1020, 299], corner: [941, 348], hinge: [925, 372],
    gillY: [225, 430], gillRear: [800, 760, 786, 838], gillHinge: [840, 862, 866, 868], gapeMaxDeg: 34 },
};

/** Packs one anatomy for the shader (render/mouth.ts uniforms uMoA, uMoJ, uMoR, uMoH, uMoY): 20 floats. */
export function pack(a: MouthAnatomy): Float32Array {
  const f = FAMILY[a.family], X = (px: number) => px / a.W - 0.5, Y = (py: number) => (a.H / 2 - py) / a.W;
  const [fx, fy] = [X(a.lipFront[0]), Y(a.lipFront[1])], [cx, cy] = [X(a.corner[0]), Y(a.corner[1])], slope = (cy - fy) / (cx - fx);
  const slit = a.slit ?? f.slit, o = new Float32Array(20);
  o.set([fx, fy, 0.5 * slope, 0.5 * slope / (cx - fx)], 0); // a curved lip line: flat at the lip front, steepening to the corner (the end points are unchanged)
  o.set([X(a.hinge[0]), Y(a.hinge[1]), (a.gapeMaxDeg ?? f.gapeMaxDeg) * Math.PI / 180, slit], 4);
  o.set(a.gillRear.map(X), 8); o.set(a.gillHinge.map(X), 12);
  o.set([Y(a.gillY[0]), Y(a.gillY[1]), a.lift ?? f.lift, slit], 16);
  return o;
}
