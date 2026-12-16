// Free-roam swimming (lane FX1, part 3): the contract between the three pieces, so they can be built apart.
//   swimField.ts (SW1)  builds a SwimField from a tank: glass, floor, water surface, hardscape, plants.
//   swimSim.ts   (SW2)  moves every fish (roam, school, graze) against a SwimField, in plain numbers; no three.js.
//   viewer / build (FX1) apply the sim's poses to the fish meshes each frame and own the Reset button.
// World units are the viewer's: millimetres, x along the tank, y up, z = -depth (z <= 0), as `m.position.set(x, y, -depth)`.

export type V3 = [number, number, number];

/** What a fish may not swim into. Built once per tank change (it may take tens of ms); every query after is cheap and allocation-free. */
export interface SwimField {
  /** Box the whole tank water volume lies in (x 0..L, y 0..waterTop, z -D..0). The glass shape (bowl, corner) is inside `clearance`, not here. */
  min: V3; max: V3;
  /** Water surface height (mm). */
  waterTop: number;
  /** Ground height at (x, z): the substrate or terrain surface (mm). */
  floorAt(x: number, z: number): number;
  /** R259: floorAt plus the sand's drawn skin (scene/sandSkin.ts): what lying animals rest on. Absent = floorAt. */
  floorSkin?(x: number, z: number): number;
  /**
   * Distance (mm) from p to the nearest thing solid: glass, water surface, ground, hardscape, plants. Negative inside a solid.
   * `grad` (optional, written in place) = the unit direction pointing away from it. Capped: anything beyond `cap` mm returns `cap`.
   */
  clearance(x: number, y: number, z: number, grad?: V3, cap?: number): number;
  /** FB3: what the solids are (one per placed item), so a fish can pick a rock, a host or a plant as its home; absent = unknown (the sim then picks any solid that is not the glass, floor or surface). x, z = centre; y0..y1 = bottom..top; r = bounding radius. */
  anchors?: { kind: string; variant: string; x: number; z: number; y0: number; y1: number; r: number }[];
  /** The water's velocity (mm/s) at a point, written into out (scene/flow.ts flowAt over the outlets' jets); absent = still water. */
  flow?(x: number, y: number, z: number, out: V3): number;
  /** GZ1: exact distance (mm) to the nearest placed rock / wood / cave (the real shapes, not the field's bounding boxes), the unit outward normal written into `out`; 48 or more = far (out untouched). Absent = unknown (a peck then uses the field). May appear after the sim was made (loaded lazily): read it at use. */
  hard?(x: number, y: number, z: number, out: V3): number;
}

/** What the sim needs to know about one animal. */
export interface SwimmerSpec {
  id: number;
  /** Total length (mm); the radius of its body for collision is about len * 0.12 (the sim chooses). */
  len: number;
  /** 'bottom' = a bottom dweller (grazes the substrate); otherwise swims in the water column. */
  zone: 'bottom' | 'water';
  /** Preferred band of the water column as fractions of the free water height above the ground (0 floor .. 1 surface). */
  band: [number, number];
  /** Cruise-speed multiplier (default 1); below 1 also means longer hovers and shorter, calmer trips (labyrinth fish, see swimPace.ts). */
  pace?: number;
  /** FB1: hovering habit (fishBehavior.ts HOVER): w = how much of its time, pec = how wide the pectorals fan, caudal = share of the tail beat kept while hovering. Absent = the old rest (no fanning). */
  hover?: { w: number; pec: number; caudal: number };
  /** FB1 part 2 (R106): burst-and-coast swimming (fishBehavior.ts STYLE): pulses per second, glide decay time constant (s), heading change per pulse (+- degrees). Absent = steady swimming. Water-column swimmers only. */
  style?: { rate: number; tau: number; turn: number; /** FB2: share of time in [pulse-glide, slow steady cruise, hover with fin sculling]; the fish (a school together) switches between them every 5-15 s. Absent = all pulse-glide. */ mix?: [number, number, number] };
  /** FB2: share of its time a bottom dweller sits still (resting, breathing) between short foraging trips, 0..1; absent = the old mix (about 70 %). Bottom dwellers only. */
  rest?: number;
  /** Resting pitch of a bottom dweller, degrees (negative = nose down); a quarter of it is kept while it moves along the floor. Absent = -20 (a cory propped
   *  on its fins). 0 = lies flat (bichir, 2026-11-24: a long fish at -20 lifts its tail inches off the floor). Bottom dwellers only (fishBehavior.ts REST_PITCH). */
  restPitch?: number;
  /** Body radius, mm (clearance from the floor, glass and decor; a bottom dweller rests at 1.3 x it above the floor). Absent = 0.12 x len, a typical
   *  fish. Given for the fish that lie flat (REST_PITCH) from the drawing's lowest point, so a slim body rests on the bed instead of above it. */
  rad?: number;
  /** FB1: digging / hiding habit (fishBehavior.ts DIG) already resolved for this tank: `k` = how well the bed suits it (0 = no dig, hides still), `dark` 0..1 = the tank is dark (more digging), `rest` = height of the body centre above the ground when it lies (mm). Bottom dwellers only. */
  dig?: { rate: number; depth: number; pitch: number; hold: [number, number]; hide: number; hideT: [number, number]; k: number; dark: number; rest: number };
  /** FB3 (R118): home, range, posture and small actions (fishBehavior.ts HABIT). The sim picks a home spot in the tank (the species' rock, cave, bolt-hole, burrow, host or a patch; see swimHome.ts) and keeps the fish within `leash` body lengths of it. Absent = roams as before. */
  habit?: { home: 'crevice' | 'bolt' | 'burrow' | 'host' | 'open'; post: 'mid' | 'perch' | 'hoverLow' | 'hug'; leash: number; gap: number; orient: number; hoverH: number; act: number; dart: number; peck: number; patrol: number; flick: number; hop: number; hold: [number, number] };
  /** BR: half the body's height (mm), as drawn (fins included). The surface clamp, the band and the goals use it, so no fin rises above the water line; absent = the body radius. */
  tall?: number;
  /** BR: species key (opaque: the sim only compares keys). With `foes` it says who this fish may rush. */
  kind?: string;
  /** R208 S4: 'f' = female (the scene's Fish.sex); absent = male. Owned homes (gudgeon, krib male) go to males. */
  sex?: 'f';
  /** BR: kinds this fish rushes now and then: built by foes.ts from the same pair rule the compatibility chips use, so a tank shows only the trouble its verdict flags. Absent / empty = peaceful. */
  foes?: string[];
  /** BR: a home keeper that rushes an intruder (a different kind, not much bigger) within about half its leash of home (care.temper >= 1 or care.guard). Needs `habit` with a short leash. */
  guard?: boolean;
  /** BR: a pair former (groups.ts PAIR_FORMERS) of which exactly two are in the tank: both carry the same key, share one home and stay within about 3 body lengths. */
  pair?: string;
  /** R145: air gulping (fishBehavior.ts GULP) resolved for this tank: trips to the surface per hour, `dart` = a quick near-vertical dash up and back (a bottom fish), else a slow rise from mid-water (a labyrinth fish). */
  gulp?: { perHour: number; dart: boolean };
  /** Same school / shoal = same key (species id + split index); undefined = loner. `tight` = a school (aligned), else a shoal (loose). */
  group?: { key: string; tight: boolean };
  /** Where it was placed: its Reset pose. yaw/pitch/roll in degrees as in the scene's Fish. */
  home: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number };
}

/** One animal's pose this frame, same conventions as the scene (position mm; yaw about y, pitch about z, roll about x, degrees; applied 'YXZ' order roll, yaw, pitch as the build does). */
export interface SwimPose { x: number; y: number; z: number; yaw: number; pitch: number; roll: number;
  /** FB1: pectoral fanning 0..1 (0 = folded, for swimming), tail-beat strength (1 = the usual beat, near 0 = still, above 1 = a wriggle) and how deep the body is sunk into the bed (mm, already taken off `y`). Absent = 0, 1, 0. */
  fan?: number; calm?: number; dig?: number;
  /** R208: body bend into a turn, fraction of body length at the tail tip (+ = tail toward the fish's +z, i.e. the outside of a left turn). Absent = 0 (straight). */
  bend?: number;
  /** R208 S3, eel-shaped swimmers (swim.ts): whole-body undulation strength 0..1, U / C curl and S shape (fractions of body length) and head dip (fraction of body length, head down). Absent = 0. */
  und?: number; curl?: number; ss?: number; dip?: number;
  /** R208: 1 = the paired fins stay folded against the body whatever the tail strength (a kuhli lying on the bed); absent = 0. */
  fold?: number;
  /** R208 S5: display state for the shader / art to pick up later: 0 none, 1 lateral display, 2 frontal, 3 cheek spines / shove, 4 courting colour-up, 5 quiver and arch. Absent = 0. A flag only: no colour states yet. */
  disp?: number;
  /** R208 S5: fin flare 0..1 (shader uFlare): the dorsal and anal fins snap up and out during a display. Absent = 0. */
  flare?: number;
  /** R254 (FN2): dorsal and anal fins 0 = erect .. 1 = folded flat along the body (shader uDFold), layered over the species rest default (fishBehavior.ts DORSAL_REST); absent = that default. Eased in roam.ts (fold 0.25 s, erect 0.4 s). A flare (display) overrides it. */
  dorsalFold?: number;
  /** R241 (FN1): propulsion 0..1 (shader uThrust): 0 = only the tail beats (gliding), 1 = the whole body (burst); absent = the usual reach. headWhip (rad) / headWhipHz: a head-weighted whip, the rest of the body still (kuhli sift). */
  /** R257 (FN1): scale of the fin flutter (median fins, pectorals; default 1) and of the pelvic streamers' flutter (default 1). */
  finAmp?: number; pelvicAmp?: number;
  thrust?: number; headWhip?: number; headWhipHz?: number;
  /** R244b (behavior, for FN1): fin calm 0..1: 1 = the fins are held still and relaxed (a hovering betta: only the pectoral pulses move), 0 = the normal flutter; eased by the sim to 1 in a hover and back to 0 while swimming and during a fin flick. Absent = 0. */
  finCalm?: number;
  /** LO1 for AX1 (`?finart=1`, tailSim): pectoral inputs from the presented motion. pecBrake 0..1 (slowing from motion), pecTurn -1..1 (signed yaw rate while slow, + = yaw increasing), pecRev 0..1 (back-paddling). Absent = 0. */
  pecBrake?: number; pecTurn?: number; pecRev?: number;
  /** R240: body contact with a perch / bed surface: 0..1 (ramps to 1 over ~0.3 s once the belly is down, 0 in flight), the unit world normal of the surface (out of it) and the gap in mm between the belly and the surface (~0 resting). Absent = in flight. */
  /** R262: 1 = resting ON the substrate / a surface (belly contact, not moving, not a swim leg): no hover pectoral scull, fan stays ~0; 0 = moving, hovering or in a swim leg. Absent = 0. */
  rest?: number;
  contact?: number; contactN?: [number, number, number]; contactBelow?: number;
  /** FB2: for a burst-and-coast species, which style it is in now: 0 pulse-glide, 1 slow steady cruise, 2 hover. Absent for every other fish. */
  sub?: number;
  /** FB2: gill / mouth breathing 0..1 of a bottom dweller sitting still (the shader swells the head); absent = 0. */
  breath?: number;
  /** The current (scene/flow.ts): how fast the tail beats against the usual (1; up to ~1.8 working hard against a strong flow). Absent = 1. */
  beat?: number }

/** BR2: what a fish is doing now, in the sim's own terms (read on demand by `SwimSim.act`; the label's words live in scene/actWords.ts). */
export const ACT = { swim: 0, rest: 1, hover: 2, shoal: 3, forage: 4, dig: 5, hidden: 6, home: 7, peck: 8, patrol: 9, gulp: 10, startled: 11, chase: 12, flee: 13, pair: 14 } as const;
export type Act = typeof ACT[keyof typeof ACT];

export interface SwimSim {
  /** BR2: what fish `id` is doing right now (an ACT code), worked out when asked, so nothing costs anything per frame; -1 if unknown. */
  act(id: number): number;
  /** BR2: for a chase, the id of the fish being rushed; for a flee, the id of the one it runs from; -1 otherwise. */
  actTarget(id: number): number;
  /** BR2: bottom-dweller foraging (a dip-and-peck at the bed) on or off; on by default. For tests that compare against the old motion. */
  setForaging?(on: boolean): void;
  /** BR: counts since the sim was made: rushes started, of them guard rushes, and alarms (random, clicks and chases). For tests and the debug page. */
  readonly events: { chases: number; guards: number; startles: number };
  /** BR: an alarm at a point (mm): animals within about `radius` bolt away, schools tighten and turn together, bottom fish freeze. A click on open water outside edit mode. */
  startle(x: number, y: number, z: number, radius?: number): void;
  /** BR: false = no random alarms and no rushes (edit mode with something selected or dragged); default true. */
  setEvents(on: boolean): void;
  /** BH4 lab: put fish `id` at (x, z) mm heading yawDeg at speedBL body lengths per second, freeze its wish-turns, and (with `dphi` degrees, + = yaw increasing) start one prescribed pulse turn now; `lab(id, null)` releases it. Flagged-pulse fish only. */
  lab?(id: number, o: { x?: number; z?: number; y?: number; yawDeg: number; speedBL: number; dphi?: number } | null): boolean;
  /** Advance by dt seconds (the caller clamps dt to about 0.1). Writes into the poses returned by `pose`. */
  step(dt: number): void;
  /** Current pose of fish `id` (a stable object, updated in place); null if unknown. */
  pose(id: number): SwimPose | null;
  /** Put these fish (all if omitted) back at their placed spots. */
  reset(ids?: number[]): void;
  /** R145: send fish `id` up for a breath of air now (dev page / tests); false if it has no GULP entry or cannot go just now. */
  gulp?(id: number): boolean;
}

/** BH4: the flagged pilot (behavior/pulseTurn.ts, lazy chunk): short curvature-pulse turns for a species, off unless a controller is passed to makeSwimSim. `dphi` is in the sim's yaw sign (degrees, + = yaw increasing). */
export interface PulseCtl {
  flag(kind: string | undefined): boolean;
  active(i: number): boolean;
  start(i: number, dphi: number, yaw: number, speed: number, force?: boolean): void;
  /** BH5: stop an active pulse at once (an obstacle or glass came within reach mid-pulse; the ordinary fast turn takes over) */
  /** `why` (debug only, never read by the sim): bit 1 = K >= 0.3 near something, 2 = ovOn, 4 = not free */
  cancel(i: number, why?: number): void;
  /** R279 1b (flag ?pulsecalm only): called once per step for every flagged fish so a cut-short pulse's drawn body can relax; absent = nothing */
  tick?(i: number, dt: number): void;
  /** how many pulses were cut short (dev counter) */
  cut?: number;
  step(i: number, dt: number): void;
  /** head yaw (rad, atan2(-hz, hx) convention) of the active pulse */
  yaw(i: number): number;
  /** unit direction of the centre's motion (x, z) of the active pulse */
  motion(i: number, out: [number, number]): void;
  /** writes the body deformation of fish i into its pose (curl, bend, yaw offset, calm) and clears it when no pulse runs */
  pose(i: number, P: SwimPose): void;
}
/** `shoal` (R322 B-35, school patch, scene/shoalPatch.ts) and `beatSpeed` (R322 B-34, Bainbridge tail beat, scene/beatSpeed.ts): flags, absent / false = the old behavior. */
/** `beatPolicy` (LO2, scene/beatPolicy.ts): active-gait tail-beat policy, absent = the old behavior. */
export interface SwimOpts { pulse?: PulseCtl; shoal?: boolean; beatSpeed?: boolean; beatPolicy?: { b: number; aPP: number | null } }
export type MakeSwimSim = (fish: SwimmerSpec[], field: SwimField, seed: number, opts?: SwimOpts) => SwimSim;
