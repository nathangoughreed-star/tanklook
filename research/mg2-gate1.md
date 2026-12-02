# MG2 gate 1: oscar articulated mouth, jaw, gill cover (2026-12-01)

Review: `?scene=mouth1` (`&mouth=off` = layer off, `&mouthmode=breathe|strike|threat|mix|hold&g=&o=&p=&t=`; console `__mouthHold(g,o,protr,throat)`, `__mouthPhase(s)`). Stills/clip: `research/screens/MG2/` (oscar-sheet-*.png, oscar-mouth-clip.gif). Script `scripts/mg2-shots.mjs`.

## What exists
- `src/render/mouth.ts`: ONE generic shader function (jaw hinge rotation, protrusion, throat, gill-cover lift; mouth slit and gill slit discarded from the skin, lips tinted) + channels `gape, oper, protr, throat` read from `root.userData` in `hookCalm` (same style as flare/headWhip). 3 small hooks in swim.ts / lighting.ts.
- `src/data/mouthAnatomy.ts`: landmarks in sheet pixels (measured: lip line, gill edges; inferred: jaw hinge; configurable: max gape 34 deg, slit softness, lift), family defaults, `pack()`. Oscar marked on oscarb.webp. Separate from generated anatomy json.
- `src/render/mouthParts.ts`: two dark lining ellipsoids behind slit/gill (lazy). Review scene + controller lazy (`mouth1Scene.ts`).
- Breathing, strike, threat are channel mixes of the same anatomy.

## Verdict on the look (honest)
Works from side, 3/4, front: jaw drops, real aperture with dark interior, gill slit opens. Not shippable yet: slit edges are jagged (loft ring spacing), interior is flat black, gill slit is a straight-ish dark band, normals do not follow the jaw, below view framing not captured properly, no shadow-pass check. Closed (gape 0.001) shows hairline pink lips (not bit-identical to today).

## Open anomaly (needs an owner)
With all channels exactly 0 the oscar renders pink-washed in `mouth1` AND in `fins1` (identical with or without this layer; any gape/oper > 0.0005 renders normal grey/orange). Looks like a pre-existing art/material state difference; I could not find the cause. The controller floors gape at 0.001. Worth a look by whoever owns oscar art.

## Cost
- Size: first-tank TOTAL 1344 of 1350 KB (was 1339 per MG1; +5 KB, mostly GLSL; can be trimmed by lazy-loading the shader only for fish with anatomy, but swim shader is shared).
- Frame (16 oscars, alternating off/on, 3x60 pairs): GPU delta -0.03, +0.25, +0.11 ms on 9-10 ms frames (noise level); CPU +0.0 to 0.2 ms.

## Gate 2 go/no-go: GO, conditional
Shader approach holds on one fish; the generic function took only landmark changes. Before betta/neon: (1) smooth slit edges (finer head loft or mouth-region mesh, brief's fallback), (2) lining colour/shape, (3) resolve the K=0 pink anomaly, (4) agree channel names with FN1/BH2 (gape, oper, protr, throat, branchio).

## MG3 polish pass (2026-12-01, lane MG3 under C28)
Review: same `?scene=mouth1`; stills/clip `research/screens/MG3/`, script `scripts/mg3-shots.mjs` (copy of mg2-shots; `MG3_STATES` env overrides the states).
- **Jagged edges: fixed in the shader, no mesh fallback.** Cause: the lip cut sat inside the jaw-weight blend zone, so its edge was drawn through half-moved loft cells. The cut now grows with the gape to cover the whole blend zone (cut where the skin is rigid). Also a finer head loft for species with a mouth anatomy (`hasMouth` in fish3d: 56 rings, doubled stations ahead of u 0.7; oscar body 3650 verts) and a curved lip line (flat at the front, steeper to the corner; `pack` computes it from the same two measured points).
- **Lining**: mouth = dark red-brown inside, pink rim (vertex colours), grows with the gape (vertex stage) so it never pokes through the chin; gill chamber = red filament stripes (64x16 canvas). Both are collapsed to a point while their channel is under 0.04, so a closed fish draws exactly today's.
- **Gill slit**: narrow crescent (widest low on the cover, pointed at both ends), a little behind the rest edge.
- **Bug found (also the real cause of "closed is not today's")**: the lazily added lining meshes never got the viewer's `applyLighting` patch (no swim chunk, no uMoK), so they were drawn as plain dark blobs poking out under the chin at gape 0 (and the old fix, a gape floor of 0.001, kept the layer on). `addMouthParts` now calls `applyLighting`, and `progKey` has an `M` for them. The controller floor is gone.
- **Pink wash: could not reproduce at gape 0 any more** (side view at 0 vs layer off: pixel-identical; 3/4: 341 of ~270k pixels differ, edge pixels, max 69). The earlier wash was likely the same unpatched-lining state; keep an eye on fins1.
- **Reference photos: NOT met.** Two web searches returned no usable open-mouth / gill-cavity photo URLs for an oscar (only species pages). Colours are from general cichlid oral anatomy (pink-red mucosa, dark throat, bright red filaments), not from oscar photos. Needs Nathan's photos or a manual image search before gate 2 reuses them.
- **Cost**: first-tank TOTAL 1346 of 1350 KB (MG2 1344; +2 KB). Frame A/B (16 oscars, alternating, 3 x 60 pairs): GPU delta -0.16, +0.17, +0.18 ms on 4-9 ms frames, CPU +0.0 to 0.05 ms (noise). `research/screens/MG3/perf.json`.
- Still rough: a thin black sliver at the very front of the hole and dark corners (the outline hull shows through where the lining does not fill); gill slit reads as a thin red line from the side; lining shaded as a plain ellipsoid.
- Channels agreed by message with FN1 and BH2 (no objection received yet): gape, oper, protr, throat, branchio.
- **Reference photos (2026-12-01, Nathan)**: a Google Images search screenshot of oscars with open mouths, saved at `research/screens/MG3/ref/nathan-google-images-oscar-open-mouth.webp` (sources shown: Monster Fish Keepers "Oscar with Jaw Issues", British Columbia Aquarium Forums "mouth stuck open", Pinterest "Oscar fish have tiny teeth" and Akvaryum Gunlugu, Reddit "why my oscar swims", Facebook "keep his mouth open", iStock tiger oscar head; exact URLs were not captured). Read from it: the mouth opens as a wide round O seen from the front, the lining is pale pinkish-grey flesh with a pale floor/tongue and thick pale lips, dark only deep in the throat, tiny teeth. Lining colours retuned to that (was too dark red-brown).

## MG5 (2026-12-02): oscar mouth edges finished, registration, references
- **Painted mouth line**: the lip line (`pack`) now bows 0.2/0.8 (was 0.5/0.5), lifting its middle ~4 sheet px onto the painted line of oscarb.webp; closed 3/4 shows the pink line on the painted one, open shows no stray line above the rim.
- **Dotted closed lip line**: the shut-mouth `else discard` cut one-pixel holes (hull showing). Removed; the cut only exists once the hole is over 0.0006.
- **3/4 dark sliver**: the lining ellipsoid is longer and taller at the front (rx 0.071, centre 10 px forward, 1.15 up / 1.2 down). A tiny black speck remains at 100 % gape, lower front.
- **Gill cover edge** is shading only (slit shape unchanged): flap side catches light with a thin dark edge, flank side falls into shadow; no pink stripe. Closed = clean.
- **Registration**: render/build.ts gives any fish whose art has an entry in `mouthAnatomy.ts` `root.userData.moA` plus the lazy lining meshes. Pose fields (set on the root): `gape`, `oper`, `protr`, `throat` (0..1; `branchio` joins at gate 2).
- **Capture flake**: mg3-shots.mjs draws a throwaway warm-up view first; scripts/mg3-retry.sh now checks every still (mg3-checkframes.py). 0 retries in the final run.
- **Cost**: first-tank 1236 of 1350 KB; frame A/B (16 oscars, 3 x 60 pairs): GPU delta +0.15 / -0.16 / 0.00 ms (noise), CPU +0.15 to 0.2 ms. `research/screens/MG5/perf.json`.
- **Reference photos (honest)**: still no confirmed open-mouth oscar photo URL. Head and lip references to use: https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/oscar/ (USGS, Howard Jelks), https://www.usgs.gov/media/images/oscar-astronotus-ocellatusmayan-cichlids-mayaheros-urophthalmus, https://eol.org/media/29688238 (Astronotus ocellatus05), https://www.animaldiversity.org/collections/contributors/christopher_jameson/astronotus_ocellatus_1/ , https://www.fishbase.se/summary/SpeciesSummary.php?id=3612 (thick lips, orange opercle margin). Open-mouth look still rests on Nathan's screenshot (MG3 section).

## MG5 gate 2 (2026-12-02): betta and neon
- Landmarks marked by eye on a 20 px grid (research/screens/MG5/g2/*-grid.png) into `mouthAnatomy.ts` (`betta` on bettab.webp, superior mouth; `neon` on neonb.webp, terminal). Lining sizes now scale with each species' own mouth and cover (mouthParts.ts `km`, `kg`).
- New channel `branchio` (uniform `uMoB`): the throat membranes flare sideways and drop under the head (the betta's beard); review `?scene=mouth1&sp=betta` drives it from the throat channel.
- Review: `?scene=mouth1&mouthmode=hold&g=0.5&o=0.4&sp=betta|neon`. Stills `research/screens/MG5/g2/{betta,neon}-side.png` (gape 0/25/50/100 %, 2x2).
- Rough (first pass, not approved): neon lower lip shows a thin dark whisker at 50-100 % gape; the betta slit shows water through it at 25-50 % (lining small); betta and neon 3/4 views not framed (script framing is oscar-specific, use MG5_X and MG3_FULL=1).
- MG1 (breathing prototype, branch mg1-prototype-reference): verdict, see the MG5 report.

## Scope decision (Nathan, 2026-12-02)
Likely rollout: GILL work (cover lift, slit, branchio) for all fish; MOUTH work (jaw, lips, lining) only for larger fish, about 2.5 in and up. Consequences: the neon (1.5 in) keeps gill-only, so its mouth landmarks stay in the data but the jaw/lip cut should be gated off (e.g. a `mouth: false` flag or a length threshold in `build.ts` registration); betta (2.6 in) is borderline and stays mouth-on for now; the 2.5 in threshold needs a per-species length check against species.json `tl`. Not built yet: gate on `tl`, and a gills-only path (oper/throat/branchio without the mouth cut). Next gill-only target needs a sheet landmark pass per species (gillY, gillRear, gillHinge), no mouth landmarks.

## MG6 (2026-12-02): length gate, gills-only path
- `mouthAnatomy.ts`: `MOUTH_MIN_TL = 64` mm, `mouthOnFor(tl, anatomy)`; `pack(a, withMouth)` writes slot [44]; shader uniform `uMoM` zeroes gape/protr and the lip rim tint. Gills-only = cover lift, slit, throat, branchio stay; no mouth cut, jaw, lips, lining mesh. Registration in build.ts and the review scene use it. Neon (38 mm) is gills-only; oscar (300) mouth on.
- Betta (65 mm) forced gills-only with `mouth: false` (Nathan 12-02: the jaw looked like the Alien's; mouth data kept, nothing more to be done on it).
- Betta gill slit: second small chamber `:gill2` behind the slit's low end (kg < 0.9 only); water speck left at 50-100 %. Stills `research/screens/MG6/`. 3/4 camera does not turn the fish in the scripts (az ignored): not framed.
- Size 1240 of 1350 KB. Trap: vite's watcher in the worktree serves STALE files: kill the :5291 process and restart after edits (check with curl).
