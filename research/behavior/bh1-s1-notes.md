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

# BH-S3 (2026-11-28): surface crawler (bristlenose) and undulator (kuhli)
Code: `undSim.ts` (kuhli, through roam via mixSim), `crawlSim.ts` (bristlenose, through render/cling.ts), `species.ts` (+ `body` field in species.json: tail / und / crawl). Shader (render/swim.ts) got `uUnd` (whole-body wave, head included), `uCurl` (U / C curl), `uSS` (S shape), `uDip` (head down), pose fields `und curl ss dip`; map got `hardDistEx` (pieces of chosen items ignored: roots are permeable) and `rootItems`. Pictures: `bh1/s3-kuhli.jpg`. Tests: `test/behaviorUndSim.test.ts`, `behaviorCrawlSim.test.ts`.
- Kuhli: the wave runs along the whole spine whenever it moves; sifts head down on open sand (U / S curl swapping side every 2-6 s, mouth working, creeping on); rests lying curved on the bed (never straight), buried head-out in the sand, wedged in a crevice or cave, or low in the root mass; passes through root limbs at reduced speed. Never above ~14 mm over the bed except in roots (kept low).
- Bristlenose: glued belly-first to floor, glass, rock and wood tops, cave walls and ceiling (upside down), at any angle; steps (slide 0.1-0.2 body lengths, pause with the mouth working), grazes patches (wood, rock and glass weighted so the pane does not dominate), rests long on the cave ceiling or glass; a stuck or far trip lets go, swims straight and reattaches. No tail wag attached. Other clingers (oto, hillstream) keep the old cling sim.
- Not yet: kuhli knots and bristlenose territory (S4), the pleco cheek-spine display (S5), kuhli draping over wood. Kuhli numbers are first guesses: rest curl 0.22-0.47 body lengths, S 0.04-0.14, sift dip 0.1-0.17.

## S3 fixes (Nathan 2026-11-28)
- Eyes, paired fins, barbels and the other loose parts of a build-B fish stayed put when a kuhli curled or dipped its head (`fish3d.ts rigParts`: those parts now have their vertices in the body frame and an `aRig` flag; `swim.ts swimRig` is the one function that shapes every layer, body, face layers, hull, eyes, fins). Needs a look on a curling kuhli.
- Hit boxes: wood limbs +3.5 mm radius (the drawn wood is 2-4 mm outside the skeleton, measured against the mesh; up to 18 mm at knots); rocks use their real generated shape (S2). Remaining misfit: knots and the pitch / roll of tilted pieces (the field and the map ignore both).
- Vibration near objects: the hover spot is nudged until the whole body fits (the settle pull and the collision push used to fight over it), look-ahead avoidance, one side chosen when head-on, speed eased near things, quicker release when stuck. Turn-backs per near-object frame went from 0.029 to about 0.01.

# BH-S4 (2026-11-28): the mind
Code: `mind.ts` (drives, personality, behavior choice, `Colony` = who is where, startle spread, pile/knot wake-ups, `findCover`), species.json `mind` blocks (weights, drive rates, escape, home, group, forage, air), and the three bodies now ask the mind what to do next: `tailSim.ts` (rest / forage sift or pick / explore / follow / hide / home / air), `undSim.ts` (lie, bury, roots, knot, sift, dig, explore, follow, hide), `crawlSim.ts` (graze, rest on glass or cave ceiling, explore, home, clamp down). `mixSim.ts` shares one Colony; `Fish.sex` reaches the sims through `spec.sex` (only males own homes). Click-startle now also reaches the pleco (`Roam.onStartle` -> `Cling.startle`). Dev: `window.__bhSim.behavior(id)`, `.mind(id)`, `.startle(x,y,z,r)`. Tests: `test/behaviorMind.test.ts` (18).
- Drives: rest / forage / explore / company / security / social (rises near a rival; S5 uses it) / air (cory, 5 trips an hour). Choice = drive x personality x species weight x fit, stay bonus 1.25, noise +-15 %. Security rises with cover and companions and falls on a fright; a frightened fish stays hidden until it is back above ~0.35.
- Startle: dart to the nearest cover of the species' escape kind (2.0-2.4x speed), else run away, freeze, spread to neighbours within 6 body lengths (same kind surely, others 30 %); pleco clamps down or bolts home.
- Homes: gudgeon and krib males own a cave mouth or overhang (range 9 / 8 body lengths), pleco male owns a cave (14); kuhli shared with capacity. Owned homes are never released.
- Grouping: cory pile + loose follow, kuhli knot (neighbours wake one after another), krib female follows the male.
- Foraging: cory sift (creep, snout down, eats the patch), gudgeon/krib pick (head pecks), kuhli sift and dig (deeper dip), pleco graze. Krib dig is not built.
- Needs Nathan: a 5-minute run. `npm.cmd run dev -- --port 5180`, open `?scene=bh1&bh`, watch 5 minutes. Stills of the mix: `bh1/s4-mix-1.jpg`, `s4-mix-2.jpg`. The in-app browser pane was hidden so it could not animate a startle still.

## 2026-11-29: bury speed and tests after main (S2/S3 branch)
- Kuhli bury clip: `BURY.dur` 3.6 s -> 1.4 s (exit 0.85 s). Nathan: "they bury themselves super quick". No timed video source was found (a web search turned up only that kuhlis burrow and emerge at night); the number is judgement, to tune on screen. BH-A1 (`claude/bh-clips-031ac7`) has its own refined bury / unbury clips: when its branch merges, take its keys and set its durations to this speed.
- Tests after merging origin/main (R212 rock pile): the 'find' test no longer assumes one cave; the highest-rock pick accepts any shape type (rocks are 'star' shapes); the gudgeon-under-a-roof test skips cave-mouth perches; and the pleco could leave the tank on a swim leg (crawlSim `keepInside`), which the out-of-bounds test caught.

## R221 (Nathan 2026-11-29): undulation is for locomotion only
Rule for every eel-like or elongated fish (kuhli, eels, bichir, weather loach): the snake-like travelling wave (`und`) only while it is actually moving along; sifting, foraging and resting keep the body still except ONE slow bend that swings the head to a new feeding spot, then it settles. Kuhli (`undSim.ts`): `und` is 0 at rest and while sifting, 0 in the pauses of a trip; sifting swaps its curl and turns the head (up to 60 deg over 1.8 s, every 6-14 s) with a slow curl change; creep is tiny. The bury clip keeps its wave (the dig is locomotion). Test: `behaviorUndSim.test.ts` "snake-like wave is for locomotion only".
