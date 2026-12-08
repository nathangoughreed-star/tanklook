// MG2: mouth / jaw / gill-cover landmarks per species, kept apart from the generated anatomy json (brief: do not regenerate those before the schema survives gate 3).
// Three kinds, kept separate: MEASURED (read off the sheet by hand: mouth line, jaw hinge, gill cover edges), INFERRED (family rules from them), CONFIGURABLE (max gape, flare lift, softness).
// Coordinates are SHEET PIXELS of the species' side card (public/art/fish/<art>.webp, nose right); `pack` converts them to the unit body frame render/fish3d.ts builds (x = px / W - 0.5, y = (H / 2 - py) / W).
// Landmarks are independent of how they are drawn, so the render technique can change without re-marking.
export interface MouthFamily { gapeMaxDeg: number; slit: number; lift: number; } // configurable defaults by mouth family (they set defaults only, never mechanics)
export interface MouthAnatomy {
  art: string; W: number; H: number; family: 'terminal' | 'superior' | 'inferior';
  /** measured: the mouth line, from the lip front to the corner of the mouth (maxilla end) */ lipFront: [number, number]; corner: [number, number];
  /** inferred (below and behind the corner, under the front of the eye): the lower jaw's hinge */ hinge: [number, number];
  /** measured: the gill cover's rear edge and its front hinge, x at 4 heights from `gillY[0]` (top) to `gillY[1]` (bottom) */ gillY: [number, number]; gillRear: number[]; gillCurve?: [number, number][]; gillHinge: number[];
  /** MG6: false = gills-only whatever the length (Nathan 12-02: the betta jaw looked like the Alien's; mouth data kept) */ mouth?: boolean;
  /** AX1: 'breathe' = the anatomy is only registered on fish when the ?breathe flag is on (parity with today when off) */ gate?: 'breathe';
  /** configurable */ gapeMaxDeg?: number; slit?: number; lift?: number;
}
export const FAMILY: Record<MouthAnatomy['family'], MouthFamily> = { terminal: { gapeMaxDeg: 34, slit: 0.012, lift: 0.03 }, superior: { gapeMaxDeg: 40, slit: 0.01, lift: 0.025 }, inferior: { gapeMaxDeg: 26, slit: 0.01, lift: 0.025 } };

/** Oscar (Astronotus ocellatus), marked on oscarb.webp 2026-12-01 (see research/mg2-oscar-landmarks.png): a large terminal, slightly oblique mouth, thick lips, wide opercle. */
export const MOUTH: Record<string, MouthAnatomy> = {
  oscar: { art: 'oscarb', W: 1024, H: 578, family: 'terminal', lipFront: [1020, 299], corner: [941, 348], hinge: [925, 372],
    gillY: [239, 437], gillRear: [782, 763, 783, 838], gillHinge: [840, 862, 866, 895],
    // Nathan's own 19 clicks along the rear edge of the cover (public/gill-picker.html, 2026-12-02); `pack` resamples it at 16 heights, overriding gillRear
    gillCurve: [[782,239],[772,250],[762,258],[759,267],[757,280],[758,290],[758,299],[764,307],[768,321],[773,330],[775,345],[777,355],[783,373],[795,395],[800,404],[808,415],[816,421],[826,430],[838,437]], gapeMaxDeg: 34 },
  // MG5 gate 2 (2026-12-02), marked by eye on a 20 px grid over bettab.webp / neonb.webp (research/screens/MG5/g2/): betta = upturned superior mouth, big rounded cover; neon = tiny terminal mouth, narrow cover
  betta: { art: 'bettab', W: 1024, H: 528, family: 'superior', lipFront: [1022, 296], corner: [991, 312], hinge: [981, 321], mouth: false, gillY: [270, 370], gillRear: [852, 846, 861, 907], gillHinge: [914, 908, 923, 969], gapeMaxDeg: 30 },
  neon: { art: 'neonb', W: 1024, H: 438, family: 'terminal', lipFront: [1021, 232], corner: [997, 252], hinge: [988, 261], gillY: [213, 293], gillRear: [881, 852, 844, 861], gillHinge: [936, 907, 899, 916], gapeMaxDeg: 28 },
  // AX1 (R328) gills-only passes, 2026-12-06: gill cover edge and hinge read by eye on a 20 px grid over the head of each sheet (kribensisb, bronzecoryb, daniob), one per family (cichlid, callichthyid catfish,
  // cyprinid). mouth: false = no jaw or lip work whatever the length; lip / corner / hinge are placeholders for the schema only. gate: 'breathe' = registered only when ?breathe=1, so with the flag off these fish
  // draw exactly as before (no faint closed gill edge line). Method and checks: research/programs/articulation.md "Gill landmark passes".
  kribensis: { art: 'kribensisb', W: 1024, H: 420, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1022, 232], corner: [985, 252], hinge: [975, 262], gillY: [150, 310], gillRear: [808, 778, 790, 835], gillHinge: [845, 848, 855, 880], gapeMaxDeg: 30 },
  bronzecory: { art: 'bronzecoryb', W: 1024, H: 588, family: 'inferior', mouth: false, gate: 'breathe', lipFront: [1020, 355], corner: [985, 372], hinge: [975, 380], gillY: [255, 395], gillRear: [822, 808, 814, 842], gillHinge: [872, 878, 884, 905], gapeMaxDeg: 22 },
  danio: { art: 'daniob', W: 1024, H: 382, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1022, 185], corner: [990, 200], hinge: [982, 208], gillY: [125, 252], gillRear: [862, 838, 840, 880], gillHinge: [895, 893, 897, 905], gapeMaxDeg: 26 },
  // AX1 run 2b (2026-12-06): the remaining families, same method. Confidence: loach, gourami, killifish, tang, black skirt = seam clearly painted; guppy = faint seam (low); pea puffer = a small slit in front of the pectoral base, not a cover flap.
  guppy: { art: 'guppyb', W: 1024, H: 377, family: 'superior', mouth: false, gate: 'breathe', lipFront: [1022, 150], corner: [998, 165], hinge: [990, 172], gillY: [135, 255], gillRear: [838, 806, 806, 840], gillHinge: [885, 880, 885, 905], gapeMaxDeg: 28 },
  clownloach: { art: 'clownloachb', W: 1024, H: 502, family: 'inferior', mouth: false, gate: 'breathe', lipFront: [1020, 290], corner: [990, 305], hinge: [980, 312], gillY: [195, 325], gillRear: [822, 800, 797, 828], gillHinge: [850, 855, 858, 875], gapeMaxDeg: 22 },
  dwarfgourami: { art: 'dwarfgouramib', W: 1024, H: 552, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1022, 238], corner: [985, 255], hinge: [975, 265], gillY: [185, 375], gillRear: [812, 797, 797, 835], gillHinge: [885, 875, 872, 892], gapeMaxDeg: 26 },
  clownkilli: { art: 'clownkillib', W: 1024, H: 344, family: 'superior', mouth: false, gate: 'breathe', lipFront: [1022, 138], corner: [992, 152], hinge: [985, 160], gillY: [120, 238], gillRear: [830, 815, 818, 868], gillHinge: [880, 878, 882, 895], gapeMaxDeg: 30 },
  bluetang: { art: 'bluetangb', W: 1024, H: 511, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 290], corner: [995, 300], hinge: [985, 308], gillY: [205, 330], gillRear: [838, 818, 820, 870], gillHinge: [905, 900, 900, 915], gapeMaxDeg: 22 },
  peapuffer: { art: 'peapufferb', W: 1024, H: 438, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1018, 232], corner: [990, 235], hinge: [980, 240], gillY: [205, 300], gillRear: [722, 720, 724, 745], gillHinge: [760, 760, 765, 775], gapeMaxDeg: 20 },
  blackskirt: { art: 'blackskirtb', W: 1024, H: 725, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1022, 345], corner: [990, 365], hinge: [980, 375], gillY: [300, 465], gillRear: [850, 832, 826, 860], gillHinge: [900, 890, 892, 915], gapeMaxDeg: 28 },
  // AX2 (R328) gills-only passes, 2026-12-08, 8 more families, same method as above (20 px grid over the head, cover edge read by eye from the painted seam; sheets drawn from photos). Same rules: mouth false, gate 'breathe'.
  // LOW CONFIDENCE where the seam is faint (clownfish: no seam, the head bar's front edge stands in; royal gramma, coral beauty, blenny: faint). Not checked against separate photos of the open operculum (RR-AX-5). Strips research/screens/AX2/.
  ocellaris: { art: 'ocellarisb', W: 1024, H: 563, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 270], corner: [985, 295], hinge: [975, 305], gillY: [175, 365], gillRear: [868, 860, 862, 882], gillHinge: [905, 900, 900, 915], gapeMaxDeg: 25 },
  royalgramma: { art: 'royalgrammab', W: 1024, H: 414, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 205], corner: [985, 215], hinge: [975, 225], gillY: [160, 272], gillRear: [785, 779, 803, 857], gillHinge: [890, 885, 885, 895], gapeMaxDeg: 28 },
  coralbeauty: { art: 'coralbeautyb', W: 1024, H: 623, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 305], corner: [985, 320], hinge: [975, 330], gillY: [215, 415], gillRear: [832, 805, 812, 845], gillHinge: [900, 895, 895, 898], gapeMaxDeg: 22 },
  neonrainbow: { art: 'neonrainbowb', W: 1024, H: 446, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 205], corner: [990, 228], hinge: [980, 238], gillY: [170, 295], gillRear: [855, 835, 842, 888], gillHinge: [900, 892, 892, 900], gapeMaxDeg: 26 },
  hatchet: { art: 'hatchetb', W: 1024, H: 566, family: 'superior', mouth: false, gate: 'breathe', lipFront: [1020, 195], corner: [995, 215], hinge: [985, 230], gillY: [185, 310], gillRear: [848, 818, 828, 885], gillHinge: [905, 898, 898, 905], gapeMaxDeg: 30 },
  angel: { art: 'angelb', W: 1024, H: 1415, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 690], corner: [985, 705], hinge: [975, 715], gillY: [620, 848], gillRear: [816, 790, 803, 884], gillHinge: [895, 885, 890, 895], gapeMaxDeg: 26 },
  goldfish: { art: 'goldfishb', W: 1024, H: 723, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 390], corner: [990, 410], hinge: [980, 420], gillY: [300, 495], gillRear: [840, 806, 818, 880], gillHinge: [900, 892, 892, 900], gapeMaxDeg: 26 },
  // AX2 run 5 (2026-12-08): ten of the most commonly kept species that still lacked gill anatomy, same method and rules. Confidence per species is recorded in research/programs/articulation.md (visible seam = medium, faint or dark = low).
  platy: { art: 'platyb', W: 1024, H: 528, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1018, 245], corner: [985, 262], hinge: [975, 270], gillY: [214, 335], gillRear: [821, 815, 826, 885], gillHinge: [895, 888, 888, 900], gapeMaxDeg: 28 },
  molly: { art: 'mollyb', W: 1024, H: 517, family: 'superior', mouth: false, gate: 'breathe', lipFront: [1018, 235], corner: [988, 250], hinge: [978, 258], gillY: [191, 331], gillRear: [817, 804, 815, 858], gillHinge: [890, 880, 885, 895], gapeMaxDeg: 30 },
  cherrybarb: { art: 'cherrybarbb', W: 1024, H: 488, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1018, 262], corner: [990, 275], hinge: [980, 282], gillY: [200, 330], gillRear: [850, 838, 842, 880], gillHinge: [905, 898, 900, 908], gapeMaxDeg: 26 },
  tigerbarb: { art: 'tigerbarbb', W: 1024, H: 580, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 312], corner: [985, 335], hinge: [975, 345], gillY: [255, 400], gillRear: [822, 800, 820, 878], gillHinge: [875, 868, 872, 892], gapeMaxDeg: 26 },
  harlequin: { art: 'harlequinb', W: 1024, H: 493, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1018, 260], corner: [990, 278], hinge: [980, 288], gillY: [200, 335], gillRear: [840, 822, 833, 895], gillHinge: [900, 890, 890, 905], gapeMaxDeg: 26 },
  whitecloud: { art: 'whitecloudb', W: 1024, H: 361, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1018, 188], corner: [992, 195], hinge: [982, 200], gillY: [155, 250], gillRear: [876, 850, 846, 892], gillHinge: [912, 905, 905, 915], gapeMaxDeg: 26 },
  convict: { art: 'convictb', W: 1024, H: 605, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 300], corner: [985, 330], hinge: [975, 345], gillY: [235, 420], gillRear: [806, 784, 800, 878], gillHinge: [860, 850, 855, 880], gapeMaxDeg: 30 },
  yellowlab: { art: 'yellowlabb', W: 1024, H: 481, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 255], corner: [985, 275], hinge: [975, 288], gillY: [175, 330], gillRear: [800, 770, 785, 845], gillHinge: [850, 843, 845, 860], gapeMaxDeg: 30 },
  gourami: { art: 'gouramib', W: 1024, H: 522, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 255], corner: [995, 265], hinge: [985, 272], gillY: [205, 355], gillRear: [806, 787, 806, 878], gillHinge: [880, 868, 872, 885], gapeMaxDeg: 28 },
  tailspotblenny: { art: 'tailspotb', W: 1024, H: 358, family: 'terminal', mouth: false, gate: 'breathe', lipFront: [1020, 195], corner: [995, 205], hinge: [985, 215], gillY: [146, 245], gillRear: [850, 842, 862, 915], gillHinge: [915, 905, 905, 925], gapeMaxDeg: 26 },
};

/** MG6: the mouth cut, lips and jaw only exist on a fish this long (mm, species.json `tl`); a smaller fish keeps its gills (cover, throat, beard) and its mouth data, but is drawn gills-only. */
export const MOUTH_MIN_TL = 64;
export const mouthOnFor = (tl: number | undefined, a?: MouthAnatomy) => a?.mouth !== false && (tl ?? 0) >= MOUTH_MIN_TL;
export const MO_N = 16; // gill edge samples in the shader (mat4)
const lerpAt = (v: number[], t: number) => { const f = t * (v.length - 1), i = Math.min(Math.floor(f), v.length - 2); return v[i] + (v[i + 1] - v[i]) * (f - i); };
const curveX = (c: [number, number][], y: number) => { for (let i = 0; i < c.length - 1; i++) if ((c[i][1] - y) * (c[i + 1][1] - y) <= 0 && c[i][1] !== c[i + 1][1]) return c[i][0] + (c[i + 1][0] - c[i][0]) * (y - c[i][1]) / (c[i + 1][1] - c[i][1]); return y < c[0][1] ? c[0][0] : c[c.length - 1][0]; };

/** Packs one anatomy for the shader (render/mouth.ts): [0..3] uMoA, [4..7] uMoJ, [8..11] uMoY, [12..27] uMoR (16 rear-edge x), [28..43] uMoH (16 hinge x). */
export function pack(a: MouthAnatomy, withMouth = true): Float32Array {
  const f = FAMILY[a.family], X = (px: number) => px / a.W - 0.5, Y = (py: number) => (a.H / 2 - py) / a.W;
  const [fx, fy] = [X(a.lipFront[0]), Y(a.lipFront[1])], [cx, cy] = [X(a.corner[0]), Y(a.corner[1])], slope = (cy - fy) / (cx - fx);
  const slit = a.slit ?? f.slit, o = new Float32Array(13 + 2 * MO_N);
  o.set([fx, fy, 0.2 * slope, 0.8 * slope / (cx - fx)], 0); // a curved lip line: flat at the lip front, steepening to the corner (the end points are unchanged). MG5: 0.2/0.8 (was 0.5/0.5) lifts the middle ~4 sheet px onto the painted mouth line
  o.set([X(a.hinge[0]), Y(a.hinge[1]), (a.gapeMaxDeg ?? f.gapeMaxDeg) * Math.PI / 180, slit], 4);
  const [y0, y1] = a.gillY;
  o.set([Y(y0), Y(y1), a.lift ?? f.lift, slit], 8);
  for (let i = 0; i < MO_N; i++) {
    const t = i / (MO_N - 1);
    o[12 + i] = X(a.gillCurve ? curveX(a.gillCurve, y0 + (y1 - y0) * t) : lerpAt(a.gillRear, t));
    o[12 + MO_N + i] = X(lerpAt(a.gillHinge, t));
  }
  o[12 + 2 * MO_N] = withMouth ? 1 : 0; // [44] mouth on (0 = gills-only: no mouth cut, lip tint, jaw swing or protrusion)
  return o;
}
