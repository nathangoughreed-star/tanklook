# BH-S1: affordance map, what was built (R208, 2026-11-28)

Code: `src/behavior/` (`shapes.ts` exact local shapes, `affordance.ts` the map, `overlay.ts` the `?bh&places` dots, `params.ts`, `bh1Scene.ts` the review tank). Tests: `test/behaviorAffordance.test.ts`. Picture: `bh1/s1-places-overlay.jpg`.

Open it: `?scene=bh1&bh&places` (the review tank is never autosaved). `window.__bh` (dev) holds the map and its build time (~1.9 s on the review tank; once per scene change).

Decisions and deviations from the design doc
- The swim field stays untouched. It treats caves as solid boxes and rocks as bounding boxes, so every place is found against the new hard shapes; the glass, floor and water line are read from a second field built with no items (`env`).
- Shapes: rounded boxes (rocks, ornaments), capsules (wood limbs), hollow shells (clay tube, half-log, cork round and flat), dome (coconut, doorway on local +z, the way the art opens), half-torus arch. Yaw only, like the field (pitch and roll are ignored by both).
- Overhang = a free spot under a roof at least ~3 cm wide, open on a side; crevice = a 6-46 mm slot between two hard pieces with an open run along it. Cork flat counts as an overhang, not a cave. Castle gate and ship are not hollow yet (not in the five pilots' scape).
- Root mass = spider / redmoor / manzanita wood (permeable box, speed 1 - 0.8 density). Thicket = every upright plant 4 cm or taller (permeable cylinder). The swim field still blocks fish at those limbs; letting them in is S3.
- Sand is buryable when the substrate grain is sand or mud and the bed is at least 15 mm (kuhli rule minDepth is 25 mm; S3 applies it per species).
- Food patches: graze on glass / wood / rock, sift on open sand, amount 0..1, regrows in 7 min. Nothing draws or eats them yet.
- Review tank is 36 x 18 x 16 in (45 gal), not 30 gal: the app showed D = 18 in whatever the scene set for D = 13 in (not chased).
- Nothing changes live: no fish code reads the map yet, `behaviorLive.json` comes in S6.

# BH-S2 (2026-11-28): movement clock + tail swimmer + rest poses
Code: `src/behavior/clock.ts` (burst / glide / pause), `restPose.ts` (belly on any surface normal), `tailSim.ts` (a SwimSim for cory, gudgeon, krib: travel to a place, rest there, pick the next), `mixSim.ts` (pilots on the new sim, every other animal on the old one), `species.json` (the three species files). Hook: `render/roam.ts` builds the mixed sim when `?bh` / `?scene=bh1` is on (`__bhSet(false)` in the dev console flips back for old-vs-new). Pictures: `bh1/s2-new.jpg`, `bh1/s2-old.jpg`.
- Places chosen per species: cory = open sand (belly-down, nose 6 deg down); gudgeon = tops of rock and wood (perch, level-ish), cave mouths, overhangs; krib = overhangs, cave mouths, a bit of open sand (hover, facing out).
- The tail beats only in a burst (a dart in the cory's case), the body is still in glide and pause, pectorals fan in pauses and at rest.
- Not in S2: drives and personality, grouping and piles (S4), hiding inside caves and roots, pleco and kuhli (S3), displays (S5). Fish do not avoid each other yet; place capacity keeps rest spots apart.
- Stuck guard: no progress for 5 s picks another spot; rocks are slid along, not pressed into. A fish's centre is inside rock or wood about 2 % of the time (rest stands at a place edge): accepted for now.

## S2 fixes (Nathan 2026-11-28) and S3 requirements he added
- Fixed: the whole body (centre, snout, tail) is kept out of rock, wood, glass and caves (the cave interior is off limits to the S2 pilots, S3 opens it for hiding); a resting fish lies flat and fully still (no pectoral fanning, no breathing swell, no tilt); the nose-down pitch (-20 for the cory) applies only while moving along the bottom, and the centre height follows the sand at snout and tail so the snout does not bury; belly rest height is 1.3 x body radius (the old rest height).
- S3 kuhli (Nathan, 2026-11-28): firmly planted on the substrate or surface, never hovering; far more noodle-like: mostly curved in U and S shapes, rarely straight, head down at the substrate sifting for food. Needs real spine bend (a curved rest pose and a bend driven while sifting), not just the travelling wave.
