# L6 Rendering architecture and high-leverage visual realism (sprint 2026-12-04)

Lane L6, read-only. Code read at origin/main `b168856c1` (4438 commits). Nothing was built, rendered, benchmarked or run in a browser. Every number below is either read from code, computed by hand (arithmetic shown), or computed from PO1's committed raw data with a small node script (section 2, D1). Performance measurement belongs to PO1; where I use its data I reinterpret it, I do not re-measure or contradict it.

**The five findings that matter (detail below):**

1. **D1** At rest, fish and plants advance about 20 to 22 times a second with an uneven rhythm on every machine, fast or slow, because two unsynchronised clocks (caustics, sway/swim) share one `else if`. One clock gives 30 even steps a second with about 25 % fewer draws. Verified in code and in PO1's raw draw timestamps.
2. **D4** The fill light inside the tank is the room's level in neutral white, not the fixture's light bounced by the water, glass and substrate. That is the direct cause of pure-black cave mouths and lost rock detail in dark-room scenes, and why white sand and black soil light the scene identically. The app already computes the right bounce figure for the PAR map and does not use it for the picture.
3. **D2** The side glass is drawn see-through. In a filled tank it is a mirror for every sightline less than 61.8 degrees off the front axis (total internal reflection, the same physics the water-surface mirror already uses). In the default front view about 14 % of the front pane's width shows the room wall where a real tank shows the scape reflected.
4. **D3** The apparent-size model and the picture both ignore refraction: a filled tank looks 1/1.333 as deep as it is. The size readout formula is low by 3.7 % at the default eye distance and 12 % at 2 ft. This one changes a core model, so it goes to a decision, not to a lane.
5. **Architecture** Stay on the current forward pipeline with cached targeted passes. Deferred shading solves a many-lights problem this renderer does not have; a full-screen HDR buffer is only worth its cost if screen-space refraction is chosen, which I do not recommend now.

## 1 Scope and what I read

Code, in full or the parts cited: `src/render/lighting.ts` (1 to 745: the light model, `aqPatch`, tone map, glass), `viewer.ts` (1 to 650, 875 to 1064: loop and draw), `surface.ts`, `caustics.ts`, `waterTint.ts`, `castShadow.ts`, `castPass.ts` (camera and caster rules), `sheen.ts`, `fx.ts`, `lightShells.ts` (head), `build.ts` (336 to 477: glass, background, water), `src/scene/lightout.ts` (bounce model, 355 to 489), `src/scene/physics.ts` (`depthRatio`), `src/scene/orbit.ts` (eye distance), `src/scene/defaults.ts`.

Research: `research/chatgpt/PO1-pareto-writeup-2026-12-04.md` and its raw data `research/chatgpt/data/PO1-pareto/baseline-raw-runs.zip`; `research/chatgpt/VW-water-light-writeup-2026-12-03.md`; `research/shadow-audit.md`; `research/visual-review-digest-2026-12-02.md`; `research/visual-review-qa-2026-12-02.md`; `research/perf-harness.md`; `research/decisions.md` and `research/requests.md` (grep); one existing render, `research/stock-photos/03-community-75-school.png`, to check D2 against a picture.

Not read (time): `plant3d.ts`, `fish3d.ts`, `backdrop.ts`, `contact.ts`, `grains.ts` beyond what the documents above say about them; `research/competitors`, `research/ai-tells`, `research/species-art-method.md`. Section 8 says what that leaves open.

Coverage of the brief's topic list, so the coordinator can see what was judged and what was not:

| Topic | State on main | Verdict here |
|---|---|---|
| Water volume, atmospheric depth | `absorb` hybrid on by default (`fx.ts:31`), per-channel `exp(-sigma * path)` plus a path veil (`lighting.ts:667`) | Leave. Validation gap noted (D6). |
| Refraction | None for sightlines; 1.33 appears only in the PAR map and the surface mirror | D2, D3 |
| Caustics | One 256 px net sampled twice, strength by fixture type only (`lighting.ts:129`, 509 to 526) | D7, small |
| Glass thickness and edge | Edge strips follow the scene light (V19, merged) | Leave |
| Substrate | SD1 to SD3 fixed the shadow shapes; V17 held by Nathan (`decisions.md:38`) | Leave |
| Leaf translucency | Two-sided `abs(n.l)` plus saturation; the `glow` backlight was shown and not picked (QA note 3) | No recommendation: already decided |
| Fish materials | Light gain capped at the painted colour, one highlight, rim sheen (`lighting.ts:636` to 655) | No recommendation: art rule (neither cartoony nor photographic) and the reviewer's own low rating |
| Tone mapping | ACES with a lifted toe inside the tank; room surfaces excluded (`lighting.ts:564`) | Leave. Two curves meet at the glass by design. |
| Fill light, shadow floor | Flat neutral room ambient | D4 |
| Motion cadence | Two clocks | D1 |
| Backdrop, room | RR1 to RR4 on | Leave (reviewer 3/10) |

## 2 Verified defects

### D1 At rest the animation runs on two clocks; fish step about 20 to 22 times a second, unevenly (VERIFIED DEFECT)

Code. The loop (`viewer.ts:504` to 507) is:

```
const caus = this.causticsDue();
if (this.dirty ...) drawGoverned
else if (caus) draw()            // caustic step: fish and plants do not move
else if (this.swayDue()) drawSway()
```

- Caustics step every 50 ms (`CAUS_FPS = 20`, `viewer.ts:199`, test at `:542`).
- Sway and swim step when `now - swayAt >= min(200, max(33, 3 x swayCost))` (`viewer.ts:347`); `swayT` advances only there (`:348`).
- `draw()` moves fish, plants and bubbles from `swayT` alone (`viewer.ts:879` to 881). A caustic-step draw therefore redraws the whole tank with every animal and leaf exactly where it was.
- Because of the `else if`, a frame on which the caustic step is due never evaluates `swayDue()`; the sway slips to the next frame.

Derived cadence on a 60 Hz display with a cheap scene (frames at 16.7 ms): caustic draw at 0, sway draw at 16.7, nothing at 33.3, caustic at 50, sway at 66.7, and so on. That is 40 draws a second of which 20 move the fish, each fish step 50 ms. The 33 ms floor suggests 30 steps a second were intended; the caustic clock takes every third frame and pushes the sway to a 50 ms period.

Data. PO1's settled-swim runs (`baseline-raw-runs.zip`, `raw.log.t` = draw timestamps; 10 s each; vsync off, so frames can be closer than 16.7 ms). Gap = time between consecutive draws.

| Scene (3 runs) | Draws/s | Gaps under 12 ms | Gap coefficient of variation | CPU per draw p50 |
|---|---|---|---|---|
| nano | 41.5, 41.9, 41.7 | 20 %, 20 %, 20 % | 0.53, 0.55, 0.55 | 2.2 to 2.3 ms |
| reef | 40.8, 39.2, 41.3 | 22 %, 21 %, 20 % | 0.54, 0.57, 0.54 | 2.6 to 2.9 ms |
| blackwater | 38.5, 35.5, 36.1 | 37 %, 28 %, 31 % | 0.61, 0.55, 0.57 | 6.7 to 7.2 ms |
| planted | 36.0, 32.6, 33.9 | 28 %, 13 %, 12 % | 0.59, 0.49, 0.45 | 10.6 to 17.3 ms |
| stress | 23.0, 23.1, 19.4 | 0 % | 0.31, 0.31, 0.18 | 30 to 47 ms |

Typical nano sequence of gaps in ms: `20 20 38 3 37 20 21 38 2 37`. A steady 30 Hz loop would show a coefficient of variation near 0.05 and no gap under 12 ms. One draw in five on the light scenes lands within 3 ms of the previous one, which on a real display is the same refresh: a full tank draw nobody sees. Since caustic steps are fixed at 20 a second, the fish step rate on nano is about 41.5 minus 20 = 21.5 a second. The nano control orbits at 171 to 199 fps (PO1 section 1), so this is not the machine.

Reproduce: unzip the archive, and for each `run-*-swim-r*.json` take successive differences of `raw.log.t`; bins under 12 / 12 to 25 / 25 to 42 / 42 to 58 ms; coefficient of variation = standard deviation / mean. (Script was a 20-line node file in my scratchpad; not committed, per the charter's one-document rule.)

What this corrects in earlier work: PO1 reads "settled swimming is throttled by the loop itself ... so settled fps is 19 to 41 regardless of scene weight" (true) but the delivered figure hides that only about half those draws move anything. It is PO1's review question 3; this is the answer.

### D2 Side glass is see-through where a filled tank shows a mirror (VERIFIED omission and model inconsistency; its value to a viewer is hypothesis H1)

Code. Every pane's big face is one material: `basic(0xbfe0ee, { transparent: true, opacity: 0.06 })` (`build.ts:366`). `glassFx` adds the water line and, on the front pane only, a faint reflection of the room (`lighting.ts:247` to 253). Nothing reflects the interior. So through the front glass the inner faces of the two side panes show whatever is behind them: the room wall.

Physics. A sightline with unit direction `s` in air enters the front pane; in the water its components parallel to the pane are divided by n = 1.333. It meets a side pane (normal along x) with cos(incidence) = |s.x| / n. Total internal reflection needs sin(incidence) > 1/n, that is s.x^2 < n^2 - 1 = 0.777, |s.x| < 0.881: any sightline less than 61.8 degrees off the front axis horizontally. (The glass between water and air does not change the condition: n sin(theta) is conserved across parallel faces, and the reflection happens at the outer glass face. A background stuck to the outside breaks it, correctly.) The app already implements exactly this condition for the water surface: `surface.ts:96` to 97 uses `vy = -v.y / 1.333` and a threshold centred on 0.66, which is 0.881 / 1.333. The surface is a mirror; the side panes, under the identical condition, are windows.

Size. Eye centred, d from the front glass, tank depth D: each side pane's inner face covers a share D / (2 (d + D)) of the front pane's width.

| Eye to front glass | Each side | Both |
|---|---|---|
| Default (`defaults.ts:24`, 3000 mm from the tank centre: about 9 ft from the glass of an 18 in deep tank) | 7.1 % | 14.2 % |
| 5 ft | 11.5 % | 23.1 % |
| 2 ft | 21.4 % | 42.9 % |

Picture check: in `research/stock-photos/03-community-75-school.png` (front view, 1920 px) the pane spans about x = 65 to 1855 and each side strip of cream room wall is about 115 px wide: 6.5 % each, matching the 7.1 % above. In that picture the two strips are the brightest large areas inside the tank frame.

### D3 Apparent size and depth ignore refraction (VERIFIED model omission)

`depthRatio = dist / (dist + depth)` (`physics.ts:119`), used as the fish readout's `formula` (`viewer.ts:1085`, comment at `:92`: "straight-on d / (d + z)"). Seen through a flat water-filled pane, an object at depth z appears at depth z / n (paraxial), so the ratio is d / (d + z / 1.333). The picture has the same omission: geometry is drawn at its true position.

| Eye to glass | Fish at the back of an 18 in deep tank: app | With refraction | App is low by |
|---|---|---|---|
| 9 ft | 0.858 | 0.890 | 3.7 % |
| 5 ft | 0.769 | 0.816 | 6.1 % |
| 2 ft | 0.571 | 0.640 | 12.0 % |

The whole interior of a filled tank reads 25 % shallower front to back than the app draws it (18 in looks like 13.5 in). For a tool whose first promise is what the tank will look like, this is a statement about the real object that is systematically off in one direction. I did not trace which of `len`, `ref` and `formula` the panels display (`ui/panels.ts:2420`, `shell/animals.tsx:245`), so I do not claim a user-visible number is wrong, only that the model is.

### D4 The fill light inside the tank is the room's, in neutral white (VERIFIED DEFECT in the model; the look change is hypothesis H3)

Code. With a fixture on, `LU.uAmb.value = l.room` (`lighting.ts:321`) and the light is `vec3(uAmb) + uLCol * (uBright * uNorm * sum ...)` (`lighting.ts:420`). So everything the fixture does not reach directly is filled by the room light setting, uncoloured, the same on every surface whatever it faces.

Consequences that follow by arithmetic:

- Dark room (`room` = 0), the configuration real tanks are photographed in: fill = 0. A cast shadow keeps 18 % of the key (`CAST_DEPTH = 0.82`, `castShadow.ts:9`); a solid facing away from the lamp keeps 8 % (`KEY_SET.solid[0]`, `lighting.ts:123`, used at `:406`). A shadowed, down-facing surface is at 0.18 x 0.08 = 1.4 % of the key. That is the reviewer's "cave openings pure black" (V16) and "rock detail lost in shadow" (V20). The QA note (section 5) said a black cave mouth was "plausible but unconfirmed"; it is determined by these three constants.
- The comment on `CAST_DEPTH` says the remaining 18 % is "light scattered in the water and bounced off the glass and the sand". It is implemented as a share of the direct light that would have landed there, so it still carries the facing term and the beam cone. Bounced light does neither.
- The substrate does not light the scene. `lightout.ts` already computes the bounce as an integrating cavity (`bounce()`, `:475` to 489) from each substrate's reflectance (`SUB_ALBEDO`, `:356`) and uploads it as `uLoInd` (`lighting.ts:334`), but only the PAR map reads it (`:481`). For a 36 x 18 in footprint with 16 in of water (area 648, wall area 1728, total 3024 sq in), bounced light as a share of the light reaching the floor:

| Substrate | Reflectance | Bounce / floor light |
|---|---|---|
| Aragonite | 0.60 | 24 % |
| White sand | 0.55 | 22 % |
| Gravel | 0.20 | 7.0 % |
| Soil | 0.07 | 2.3 % |
| Onyx | 0.05 | 1.7 % |

  (keep = (area x rho + area x 0.45 + walls x 0.43) / total; bounce = rho x area / (total x (1 - keep)).) The PAR map says white sand returns ten times the light soil does; the picture shows the undersides of leaves, wood and fish identically over both.
- The fill has no colour. Under a blue reef fixture or over red sand, shadows are filled neutral grey-white at the room's level.

This is the code-level form of the outside reviewer's central finding ("elements do not look like they share one physical world", rated lighting consistency 9 of 10).

### D5 `?fx=none` leaves `embed` on; `?fx=all` leaves `absorb` alone (VERIFIED, small, affects every A/B that uses them)

`fx.ts:40`: the `none` branch sets `embed: true`. `fx.ts:41`: the `all` branch has no `absorb`. The shadow audit's pass 2 reasoned from "they stay with `?fx=none` (every shadow, caustic, contact, berm and ground pass off)"; the berm pass was on. Pass 3 found the true cause anyway, but the trap is still there for PO1's family C (per-pass costs through `__fx`) and for any acceptance test below. Intent unknown: `git log -S` shows `embed: true` in the `none` list since 2026-11-12 (`81d468509`), possibly on purpose because `embed` moves geometry.

### D6 `absorb` is on by default with no decision recorded (VERIFIED record gap)

`FX_DEFAULT.absorb: true` (`fx.ts:31`, commit `55917340`, on origin/main). `research/decisions.md` has no line for it (grep for absorb, V18, hybrid, depth colour: none; relief and sheen do have one, line 38). The VW writeup says the experiment "was meant to stay flag-off" and that it was judged on stills only: no moving water, no caustics check, one PC. The house rule is that variants never silently become defaults. I am not saying Nathan did not approve it in chat; I am saying the repo does not show it, and the evidence behind it is thin.

### D7 Caustics do not depend on the surface that makes them (VERIFIED by reading)

The surface ripples follow the outlets' current (`surface.ts:72` to 78), but `aqCaus` (`lighting.ts:509` to 526) takes its strength only from the fixture type (`CAUS_BY_TYPE`, `:129`). A tank with no filter and a glass-flat surface shows the same moving net as one under a spray bar.

## 3 Hypotheses (each with the experiment that settles it)

| id | Hypothesis | Experiment | Settled when |
|---|---|---|---|
| H1 | Mirroring the scape in the side glass is the single optical change that most makes the box read as full of water. | Stills on the VR0 harness (frozen clock, saved scenes 02, 03, 05, 06), front and 25 degree orbit, flag off vs on, shuffled blind like VF-C2. | Nathan picks "on" in at least 6 of 8 pairs. Fewer: drop it. |
| H2 | An even 30 steps a second is visibly smoother than today's uneven 20 to 22. | Two screen recordings of nano and planted at rest, same seed, old loop vs one clock. | Nathan (or any second viewer) names the smoother one in both scenes. The draw-gap numbers are checked separately (R1). |
| H3 | A fixture-driven fill removes black cave mouths and makes the substrate matter, without flattening the lit parts. | VR0 scenes 07 and 09 (dark room) and 02 (white sand) vs 05 (dark bed), flag off vs on; read mean luminance of marked regions from the PNGs. | Criteria in R2. |
| H4 | Showing refraction's depth squash would be prized, not found odd. | Front-view stills only, interior scaled to 1/1.333 depth about the front glass on a branch, 3 scenes, beside today's. No orbit, no picking. | Nathan's call; it is a product-truth tradeoff (section 9). |
| H5 | Tying caustic strength to surface agitation is noticed. | Same tank, no filter vs spray bar, frozen clock off, short clips. | Low stakes; ship behind the existing `caustics` flag if it does no harm. |
| H6 | Fish near the surface look wrong without their reflection (`surface.ts:192` leaves animals out of the mirror). | `mirrorOpts.live = true` already exists (`surface.ts:114`); record its cost with PO1's harness and one clip. | Only if the cost at rest is within noise; I expect it is not (one extra tank draw per swim step). |

## 4 Preferences (taste, labelled as such)

- PREFERENCE: no suspended particles, light shafts, bloom or depth of field. The reviewer rates fine effects 2 of 10; each needs a full-screen buffer this pipeline does not have (section 5.1).
- PREFERENCE: no silvery flank flash on fish. It is the most photographic thing one could add, and the art rule says neither cartoony nor photographic.
- PREFERENCE: when the side mirror exists, keep it slightly dimmer than the direct view (about 0.9). Real glass loses a little; and a mirror exactly as bright as the scene reads as a wider tank rather than as glass.
- PREFERENCE: the fill light's up-welling part should take the substrate's real colour, in line with "real gear in true colours": red clay should warm the undersides.

## 5 Competing approaches and decisions

### 5.1 Pipeline architecture

What the renderer is today: one forward pass per view of `MeshBasicMaterial`s patched by `aqPatch` (one program per material kind, keyed by `progKey`, `lighting.ts:727`); one analytic light loop over at most `AQ_MAX` emitters per fragment; tone map inside each material; two cached side passes, the cast-shadow depth map (redrawn only on scene or light change) and the water-surface mirror (redrawn on view change, quarter area at rest, 1/16 in motion). No scene colour buffer exists except three's transmission picture for the frosted film, whose second draw of the scene "cost as much as the frame itself" (`viewer.ts:1043` to 1046).

Cost yardstick from PO1 (hide-bucket, planted): CPU about 15 ms a frame of which fish are 9.5 to 10.3; GPU about 24 ms of which plants 8.8 to 10.8, fish 5.7 to 6.3, grains 3.3 to 3.5. So one more interior draw without animals costs about 5 ms of CPU whatever its resolution, and at quarter area an estimated 5 to 9 ms of GPU on planted (my estimate from those buckets, not a measurement). Planted orbits at 36 to 46 fps: there is no room for a second interior draw per motion frame.

| Option | What it buys | Cost | Verdict |
|---|---|---|---|
| A. Forward plus cached targeted passes (now) | Everything shipped so far; each new effect is an analytic term or a pass redrawn only when its inputs change | Per new cached pass: about 5 ms CPU plus 5 to 9 ms GPU, once per view or scene change, zero at rest | **Keep** |
| B. Deferred (G-buffer) | Cheap many-light shading, screen-space effects | Rewrite of `aqPatch` (about 700 lines and every material kind's variant); G-buffer at 1050 x 850 with 4 targets is 14 to 28 MB and more bandwidth on a pixel-bound iGPU; the dominant content is alpha-to-coverage cards (leaves, fins) and transparent overlays, which deferred handles worst | **Reject.** The light loop is already O(emitters) per pixel with emitters small; deferred solves a problem this renderer does not have. |
| C. Baked or probe lighting | View-independent reflections and fill | The scene changes on every drag, so a bake must be a probe refreshed at idle: 6 faces at 128 px = 0.4 MB, six interior draws amortised one per idle frame | **Hold.** The fill can be analytic (5.3) at zero cost. A probe is only worth it as the cheap variant of the side mirror (5.2, M4). |
| D. Image-based: HDR scene buffer plus post passes | Screen-space refraction, bloom, exposure | Full-resolution multisampled target (1050 x 850 x 4 samples RGBA8 = 14 MB plus depth) and a resolve every frame on scenes that are already pixel-bound (fps rises 2.0 to 2.5x at quarter size) | **Hold.** Justified only if refraction is done in screen space (5.4, option D), which I do not recommend. |

Why A over the others: every finding in section 2 can be fixed inside A with no new per-frame pass. That is the test of an architecture, and A passes it.

### 5.2 Side-glass internal reflection (D2)

| Option | Exact? | Cost | Risk |
|---|---|---|---|
| M1 Planar mirror picture per side pane, reusing `surface.ts` (`mirrorCamera` generalised from the plane y = w to x = 0 and x = L) | Yes, for the unrefracted geometry the app draws | One interior draw without animals per visible side pane per view change; scissored to the pane's screen box, so pixels are the 7 % strip | Medium: second user of the mirror machinery |
| M3 Draw the interior again mirrored, stencilled to the pane | Yes | Same draw, every frame, no caching | High cost |
| M4 Interior cube picture captured on scene change, looked up box-projected | Approximate parallax | Zero per frame | Medium: wrong parallax on near plants |
| M5 Smeared average interior colour on the pane | No | Near zero | Looks like fog on glass; an earlier pane reflection was rejected as "a white veil" (`lighting.ts:223`) |

Decision: **M1, drawn at rest only.** During camera motion do not redraw: keep sampling the last rest picture with the matrix it was drawn with, which pins the image to the pane like a decal (stable, plausible, free), and let the existing rest frame (`govRest`, `viewer.ts:364`) redraw it sharp. This avoids the 5 ms per pane per motion frame that planted cannot afford, and it is the same rest-frame contract the surface mirror already has (`surface.ts:158` to 161). Chosen over M4 because the machinery exists and is exact at rest; M4 stays as the fallback if PO1 measures the rest-frame hitch as too long on stress.

Two competing explanations for why nobody has asked for this: (a) viewers do not notice the side glass; (b) viewers register "glass case with fish in it, not water" without being able to name the cause. The outside reviewer's verdict that elements "do not share one physical world" and its V19 note on "view-angle reflectivity, subtle refraction" fit (b), but do not prove it. Hence H1 before any default.

### 5.3 Fill light (D4)

| Option | Cost | Notes |
|---|---|---|
| F0 Flat neutral room ambient (now) | 0 | The defect |
| F1 Analytic two-part fill driven by the fixture: a down-welling part (water scatter and wall reflection, the light's colour through the water's hue) and an up-welling part (floor light x substrate reflectance x substrate colour), blended by the surface normal's y; magnitudes from the existing cavity model | About 8 shader lines in `aqLight`, 3 uniforms, no pass, no texture | Recommended |
| F2 Captured probe (spherical harmonics from an interior cube) | Six draws per scene change | Captures plants shading the floor; overkill for a first step |
| F3 Screen-space ambient occlusion | Needs a depth pre-pass or scene buffer | Darkens; the problem is too little light, not too little shadow |

Decision: **F1**, mean-preserving (the direct term is scaled down by the fill's mean so mid-water brightness does not move, the same discipline as the caustics' zero-mean redistribution, `lighting.ts:524` to 525), behind a new `fill` flag, default off. Why not simply raise `uAmb`: that brightens the room-facing look in a lit room too and still ignores substrate and colour; it is the "do not just brighten" the reviewer warned against.

### 5.4 Refraction and apparent depth (D3)

| Option | What it does | Cost and risk |
|---|---|---|
| A None (now) | Tank drawn as built | 0 |
| B View-dependent squash of the interior in the vertex stage (one matrix uniform applied after the lighting position is taken) | Right for the front view, a continuous approximation while orbiting; gives the waterline "broken straw" for free | 3 to 6 days; every material that is not `aqPatch`ed (glass, lines, outlines, contact blobs, bubbles, light-map layers, selection boxes) needs the same hook or it detaches; every pick ray (`hitTest`, `pinOrbit`, drag placement) must be bent at the glass. High regression surface. |
| C Exact, one stencilled pass per visible pane | Correct including the doubled fish at a corner | 2 to 3 interior draws per frame in orbit. PO1's numbers rule it out. |
| D Screen-space, on an HDR buffer | Approximate, plus architecture D's cost | Largest change of all |

Decision: **do not build any of them now.** Correct the number where the app states one (R6a), and put B's front-view stills in front of Nathan as a tradeoff (H4), because "draw the tank as built" versus "draw it as it will look filled" is a product decision, not a rendering one.

### 5.5 Animation cadence (D1)

| Option | Fish steps/s (light scene, 60 Hz) | Draws/s | Notes |
|---|---|---|---|
| Two clocks (now) | 20 to 22, uneven | about 40 | |
| One clock: the sway/swim step also advances the caustic time; the separate caustic branch runs only when nothing sways or swims | 30, even | 30 | Recommended. Keeps "never more than a third of the time" (`viewer.ts:293`). |
| Every display frame when cost allows | 60 | 60 | PO1's family C territory (settled-redraw cadence as a policy variant); doubles the energy use at rest |

Decision: **one clock**, period rounded to a whole number of display frames with 2 ms of tolerance so 33.3 ms never misses a 33 ms threshold. The caustics' slow-machine back-off (`viewer.ts:545`) folds in as: when it trips, the caustic time holds while the sway continues.

## 6 Self-challenge

**D1.** Strongest objection: the throttle is deliberate (Nathan asked "are we sure this isn't going to lag"), 20 steps a second may look fine for slow fish, and PO1's runs had vsync off so the 3 ms gaps are a bench artefact. Answer: the recommendation lowers the draw count, so it cannot be a lag risk; the unevenness comes from the `else if`, not from vsync (the 60 Hz derivation gives the same 50 ms cycle); and the 3 ms pairs become same-refresh pairs on a real display, which is still a wasted draw. What does not survive as verified: that a person sees the difference. That stays H2. Verdict: defect stands, benefit medium-high confidence.

**D2.** Strongest objection: Nathan has never raised it; a mirror without refraction is half the physics; reflections add clutter and the one reflection tried before was rejected as washed out. Answer: the rejected one was an additive veil of the room over the whole front pane; this replaces room-wall pixels with scape pixels in two strips and adds no light. Without refraction it is still self-consistent (the mirror image of the geometry as drawn). But the objection that it may simply read as "more plants at the edges" is real, and with a background on the side panes nothing changes at all. Verdict: the omission is verified; the value is a hypothesis and must pass H1 before it is anything but a flag.

**D3.** Strongest objection: the paraxial figure is exact only near the axis; no competitor models it; the readout may not even show `formula`. Answer: off-axis the squash is larger, not smaller, so 1/1.333 is the conservative end; "nobody else does" is not evidence it is right. The third point stands, which is why the claim is limited to the model. Verdict: survives as a model omission; whether to act is not mine to decide.

**D4.** Strongest objection: Nathan approved the 0.82 shadow depth (SH1) and the present look; "tang colour under blue light intended" (`decisions.md:38`) shows he does not want lighting to bend colours; a new fill risks the flatness he rejected as fog. Answer: mean-preserving and flag-gated; it does not touch the lit side, the tone map or fish (whose gain is capped at the painted colour, `lighting.ts:636`, so a tinted fill cannot shift a fish's hue above its paint). The risk that remains is leaves and rock undersides picking up substrate colour more than he likes. Verdict: the model defect stands (the code's own comment describes bounce and implements something else); the fix is medium confidence until seen.

**Architecture (keep A).** Strongest objection: every effect so far has cost a bespoke patch string inside one 700-line function, and the next engineer cannot easily reason about its program variants; a scene buffer would make effects composable. Answer: true as maintainability, but the user-visible gains available now need none of it, and the size budget (first tank 1350 KB) and PO1's pixel-bound scenes both punish a full-screen pass. Verdict: survives for this backlog; revisit if two or more approved effects need neighbouring pixels.

**Ranking.** I rank D1 above the optics. Objection: it is "performance", outside this lane. Answer: it measures nothing new and changes no cost upward; it is what a viewer sees every second the tank is at rest, which is most of the time.

## 7 Recommendations (ranked by perceived gain per cost)

Effort is one engineer on Sonnet-lane scale. Every item ships behind a flag or as an invisible fix; none becomes a default without Nathan's yes.

### R1 One animation clock (fixes D1)

- **Change:** `src/render/viewer.ts`. In the loop (`:504` to 507) evaluate `swayDue()` first; when it fires, advance the caustic time in the same step (`causT += dt; tickFx(causT)`) and draw once. Run the standalone `causticsDue()` branch only when no plant sways and no fish swims. In `swayDue()` (`:347`) replace the millisecond test with a whole number of display frames: `period = max(2, ceil(max(33, 3 x swayCost) / frameMs))`, fire when `now - swayAt > period x frameMs - 2`. Fold the back-off (`:545`): when `causRate` is 0, do not advance `causT`.
- **Benefit:** fish and plants 30 even steps a second instead of 20 to 22 uneven; about 25 % fewer draws at rest on light scenes (40 to 30 a second); no wasted same-refresh draws.
- **Effort:** 0.5 day, 1 file, about 15 lines, plus the tests that count caustic and mirror steps.
- **Confidence:** high that the cadence changes as stated; medium-high that it is seen.
- **Regression risk:** low. Watch: caustics now step at 30 not 20 a second (the drift speed is per second, so the look is unchanged); the idle stop (`CAUS_IDLE_MS`) and Full-quality-only rules must still hold.
- **Acceptance (PO1 harness, `po1-bench` swim mode, nano, reef, planted, 3 runs):** draw-gap coefficient of variation at most 0.15 (now 0.45 to 0.61); gaps under 12 ms: 0 % (now 12 to 37 %); nano draws per second at most 31 (now 41.5); a debug counter of `swayT` deltas shows one value.
- **Experiment:** H2.

### R2 Fixture-driven fill light (fixes D4)

- **Change:** `src/render/lighting.ts`. New uniforms `uFillUp`, `uFillDn` (vec3), set in `setLightUniforms` next to `:321`: `uFillUp = lightRGB x substrateColour x k x bounceShare`, `uFillDn = lightRGB x waterHue x k x keepShare`, where `bounceShare` is the cavity ratio from `lightout.ts` `bounce()` generalised to return the ratio (it needs only tank, water level and `subAlbedo`, not watts) and `k` scales to the scene's normalised brightness. In `aqLight` (`:420`): `fill = mix(uFillDn, uFillUp, 0.5 - 0.5 x n.y)`; return `vec3(uAmb) + fill + uLCol x direct x (1 - fillMean)`. New `fill` key in `fx.ts` and `fxPrefs.ts`, default off, a uniform switch (no recompile). Do not change `CAST_DEPTH` or `KEY_SET` in this step.
- **Benefit:** cave mouths and shadowed rock keep detail in a dark room; white sand visibly lights undersides and dark soil does not; shadows take the fixture's colour. This is the reviewer's top-ranked render theme (9 of 10) at no per-frame pass.
- **Effort:** 1.5 to 2 days, 3 files (`lighting.ts`, `fx.ts`, `fxPrefs.ts`), one unit test pinning the ratios in the table of D4.
- **Confidence:** medium.
- **Regression risk:** medium (every lit surface). Fish are protected by the gain cap; plants must be checked against "plants keep vivid colour".
- **Acceptance (VR0 stills, frozen clock, flag off vs on):** mean luminance of each of the 10 scenes within 2 %; scene 09 cave-mouth region rises from under 2 % to at least 5 % of the adjacent lit sand's linear luminance; underside-of-wood region over white sand at least 3x the same region over soil; mean plant saturation not lower than off. PO1 alternating-frame A/B through `__fx`: GPU ratio within the A/A band (plus or minus 2 %).
- **Experiment:** H3.

### R3 Side-glass mirror at rest (fixes D2)

- **Change:** `src/render/surface.ts`: generalise `mirrorCamera` to a vertical plane and add a second pass type keyed like `mirrorPass` (per view slot and pane; animals left out; scissor to the pane's projected box; quarter area). `src/render/build.ts:366`: side panes get their own face material whose inner face samples the picture, weighted by the same refracted-angle test as `surface.ts:96` to 98 with `v.x` for `v.y`. `src/render/viewer.ts:1006`: call it only when `!this.moving`; in motion keep the stored matrix (decal). Only for box tanks, only panes without a background, Full quality only, new `sideglass` flag default off.
- **Benefit:** about 14 % of the front pane at the default view (23 % at 5 ft) changes from room wall to scape; the tank reads as a bright enclosed volume.
- **Effort:** 2 to 3 days, 3 files.
- **Confidence:** high on the optics, medium on the perceived value.
- **Regression risk:** medium. A second scene draw on each rest frame per visible pane (one or two); curved and polygon tanks excluded; AR and export paths must turn it off as they do the surface mirror (`mirrorOff`).
- **Acceptance:** H1's blind pick; on PO1's harness, motion-frame cost unchanged (A/A band) and rest-frame added time recorded per scene, with a stop rule: if the added rest time on stress exceeds one motion frame (about 40 ms), switch to M4 or drop.
- **Experiment:** H1.

### R4 Harness and record hygiene (D5, D6)

- **Change:** `fx.ts:40` to 41: make `none` and `all` exhaustive over `FxKey` (derive both from the key list so a new flag cannot be forgotten), or document why `embed` is excluded; add the missing `absorb` line to `research/decisions.md` (or turn it back off until there is one). Docs and one-line code.
- **Benefit:** every A/B in R1 to R3 and in PO1 family C means what it says.
- **Effort:** 0.25 day. **Confidence:** high. **Risk:** low (tests that pin `embed` under `none` will say so).
- **Acceptance:** a unit test asserts `parseFx('none')` has every boolean key false and `parseFx('all')` every key true.

### R5 Caustics follow the surface (D7)

- **Change:** one scalar from the outlets (`scene/flow.ts` jets near the surface, plus air) multiplying `uCausK.x` in `setLightUniforms` (`lighting.ts:291`): about 0.2 with no surface movement, 1 for a typical filter, up to 1.3 for a spray bar or air stone.
- **Effort:** 0.5 day, 1 to 2 files. **Confidence:** medium. **Risk:** low (uniform only).
- **Acceptance:** a unit test on the scalar for three gear set-ups; stills show the net fading on a filterless bowl. **Experiment:** H5.

### R6 Refraction: number now, picture by decision (D3)

- **R6a:** trace what the fish readout shows; if it shows or implies the depth ratio, use `dist / (dist + depth / 1.333)` for water-filled tanks (`physics.ts:119`, with `water.on`). 0.25 day, but **only together with the decision below**, since the on-screen `len / ref` would then disagree with it.
- **R6b:** H4's front-view stills (1 to 1.5 days on a branch, nothing queued as a default), then one question to Nathan.
- **Acceptance:** a decision recorded in `research/decisions.md`.

### Not recommended

Deferred shading; an HDR scene buffer; particles, light shafts, bloom, depth of field; fish flank flash; leaf backlight glow (already shown and not picked); live fish in the surface mirror (H6) unless measured free.

## 8 What I could not check

- Anything that needs a picture or a moving image: H1 to H6 are all unverified as perception. I looked at one existing still.
- Whether the 60 Hz cadence I derived for D1 holds with real vsync; PO1's runs had vsync off. The mechanism is in the code either way.
- `plant3d.ts`, `fish3d.ts`, `contact.ts`, `grains.ts`, `backdrop.ts` were not read. Material-level claims about leaves, fins and substrate rest on the QA and shadow-audit documents. In particular I did not check whether plant or fish shaders add their own fill term that would soften D4 for those materials; `aqLight` is shared, so I expect not.
- What the fish readout displays (`len`, `ref`, `formula`), for D3.
- The GPU cost of a quarter-area interior draw (R3) is an estimate from PO1's buckets, not a measurement.
- Whether `embed` under `fx=none` is deliberate, and whether Nathan approved `absorb` on by default outside the repo.
- Curved, polygon and bowl tanks for D2 (the physics differs per pane; R3 excludes them).
- `research/competitors` and `research/ai-tells` were not read, so I make no claim about how competitors render glass.

## 9 Needs independent challenge

| Claim | Evidence | Question for the second reviewer |
|---|---|---|
| **C1 (D1)** At rest, only about half the draws move the fish, and fish step at about 20 to 22 a second regardless of machine speed. | `viewer.ts:504` to 507, `:347`, `:879`; PO1 raw gaps (table in D1). | Re-derive the cadence from the loop for a 60 Hz display, and confirm from `raw.log.t` that the under-12 ms gaps are caustic/sway pairs, not bench noise. Is there any path by which a caustic-step draw advances `swayT`? |
| **C2 (D4)** The in-tank fill is the room light, so a dark-room shadowed down-facing surface gets 1.4 % of the key, and the substrate's reflectance never reaches the picture although `bounce()` computes it. | `lighting.ts:321`, `:420`, `:123`, `:406`, `:481`; `castShadow.ts:9`; `lightout.ts:475` to 489. | Is there any other term (plant, fish, hardscape `userData.pre` / `post` patches, the `relief` path) that adds fill inside the tank? If R2 lands mean-preserving, does `CAST_DEPTH` 0.82 then double-count the bounce? |
| **C3 (D2)** Side panes should mirror the interior for sightlines under 61.8 degrees off the front axis; today they show the room. | Arithmetic in D2; `surface.ts:96` to 97 uses the same threshold; `build.ts:366`; stock photo 03. | Check the optics (water, glass, air; a background film on the pane) and whether an unrefracted mirror is a fair approximation or misleads more than no mirror. |
| **C4 (D3)** The app's apparent-size model and its picture are both off by the refraction factor; acting on it would change the camera model, picking and every non-lit material. | `physics.ts:119`, `viewer.ts:1085`; table in D3; option table 5.4. | Is "as built" versus "as it looks filled" a decision Nathan should be asked, and if so is front-view-only stills the right first evidence? Is the 3 to 6 day estimate for option B credible, or low? |
| **C5 (D6)** `absorb` became a default without a recorded decision and on stills-only evidence. | `fx.ts:31`, commit `55917340`, `decisions.md` grep, VW writeup "Not validated". | Find the approval if it exists; if not, should it revert to off pending a moving-water check? |
