# External visual review digest (2026-12-02)

Source: `C:/Users/nreed/Downloads/YourArium_Visual_Review.pdf` (25 pages: 10 scene pages built from the R269 SP1 stock-photo set, 8 cross-cutting issues, a priority list, a test method and a 9-part architecture questionnaire). Labelled "preliminary / not implementation authorization"; ratings are subjective; the reviewer saw still images only (no code, no animation, no performance data). Build 3907 at digest time.

## 1. What it is and the verdict

A diagnostic review of the ten stock scenes (nano, iwagumi, 75 gal community, 125 gal big fish, blackwater, reef, night FOWLR, betta, Malawi, old community). Verdict: the program is further along than expected; fish anatomy, tank and stand, moss, lighting moods and habitat variety are strengths. The central finding is that elements do not look like they share one physical world: the next gains come from attachment, support, material response, water optics and growth relationships, not from more asset detail. Reviewer's ranked opportunity: physical placement/attachment 10/10, plant variation 9, lighting/material consistency 9, water optics 8, rock geometry 8, coral 8 (higher for marine), substrate 6, fish material 5, room/stand 3, fine effects 2. It also hands us a read-only architecture questionnaire to answer before any implementation (not part of this digest).

## 2. Suggestions

Scenes: 01 nano, 02 iwagumi, 03 community, 04 big fish, 05 blackwater, 06 reef, 07 night FOWLR, 08 betta, 09 Malawi, 10 old community; (n) = number of scenes raising it. "rel." = a related request exists but does not cover it.

| id | Suggestion | Scenes (n) | Area | Status vs our work | Effort |
|---|---|---|---|---|---|
| V01 | Remove or diagnose visible rectangular mounting bases and "shelves" under broadleaf/purple plants (worst in betta: plants in midwater) | 01,03,05,08 (4) | plants | NEW (rel. R197/R198 epiphytes hanging; R9 round rock bases) | S-M |
| V02 | Surface-aware attachment: epiphytes, anubias and moss conform to the real hardscape; rooted plants at correct crown depth; stems emerge from substrate | 01,03,05,08 (4) | plants | ALREADY REQUESTED R197, R198 (merged build 3098); check conformance, not only snap | M |
| V03 | Rocks and branches must be supported (no floating or tiny-contact stacks, no suspended small branches); first check whether floating is real or perspective | 04,06,07,09 (4) | hardscape/substrate | ALREADY REQUESTED R211 (merged, not live-checked per its row); re-shoot 09 and 07 | M |
| V04 | Coral bases attached to rock with a natural boundary and growth orientation; no balanced or separated colonies | 06,07 (2) | hardscape/substrate | NEW (rel. R170 reef spec, R211 reseats corals) | M |
| V05 | Bottom dwellers conform to irregular surfaces (kuhlis laid flat); pleco must contact its apparent support | 03,05 (2) | fish behavior | ALREADY REQUESTED R33, R221 (partial); pleco contact is NEW | S-M |
| V06 | Plant variety within a group: leaf orientation and curvature, stem height/bend/spacing/lean, per-plant hue; broadleaves point up regardless of mount angle | 01,02,03,08,10 (5) | plants | NEW (rel. R151 painted leaves, R169 colour) | L |
| V07 | Plant maturity and growth states tied to the health/equipment system (low-light stretch, yellowing old leaves, algae-covered, overgrown, crowded); first version shows states, no simulation | 03,10 (2) | plants | NEW | L |
| V08 | One global tank-maturity parameter (new / established / overgrown) driving many visuals, independent of maintenance quality | 10 (+general) | other | NEW | M |
| V09 | Carpet: organic growth edges, varied density, no abrupt islands | 02 (1) | plants | NEW | M |
| V10 | Plant colour: green and orange compete, pale tall stems look dried, red plants near-fluorescent or over-saturated | 01,08,10 (3) | plants | ALREADY REQUESTED R169 (colour spec, gap still open). FLAG: reviewer leans toward muting; standing decision "plants keep vivid colour" stands. Fix only clipping/fluorescence | S |
| V11 | Moss reads as a bright coating, not growth following the surface | 01 (1) | plants | ALREADY REQUESTED R182 (parked; reviewer otherwise rates moss a strength) | M |
| V12 | Stone shading: visible faceting, abrupt light-to-dark, cracks that look drawn on; tie veins and cracks to geometry via shared procedural structure | 02,07 (2) | hardscape/substrate | IN FLIGHT R213 (lane HS); R170 (no facets) | M |
| V13 | Rock shape and orientation repetition; build coherent rocky habitat, not separate boulders | 09 (1) | hardscape/substrate | NEW (rel. R212 rock pile, not started) | M |
| V14 | Distinct rock families (seiryu, lava, river, live rock), each with its own silhouette and surface | 02,06,09 (3) | hardscape/substrate | NEW (rel. R213) | M |
| V15 | Porous wood reads as oversized rocks/ornaments; leave the thin blackwater branches as they are | 04,05 (2) | hardscape/substrate | NEW (rel. R213) | S-M |
| V16 | Cave openings pure black; dark streaks under cave objects at the substrate boundary (shadow/AO artifact) | 09 (1) | water/light/render | NEW | S-M |
| V17 | Substrate: jagged front cross-section, sand like an undulating sheet, high-contrast scattered stones; rocks look settled or partly buried, gravel collects at bases, litter conforms | 02,05,09 (3) | hardscape/substrate | NEW (rel. R9, R33 berm) | M |
| V18 | Depth/distance water attenuation (Beer-Lambert approximation): near objects keep colour, distant lose it; strong in blackwater, very subtle in clear; blackwater tint not uniform | 02,05,06,07 (4) | water/light/render | ALREADY REQUESTED R190 (depth haze named; surface mirror done, haze not confirmed) | M |
| V19 | Glass: green edges equally bright day and night, read as lit strips; also view-angle reflectivity, subtle refraction, meniscus, integrated caustics | 06,07 (2) | water/light/render | NEW (rel. R18 caustics speed only) | S edges, M rest |
| V20 | Night: yellow tang stays yellow-green under blue-only light; make colour/intensity response coherent across fish, plants, rock; rock detail lost in shadow; do not just brighten | 07 (1) | water/light/render | NEW. Hint: R196 `aqHueKeep` runs after the tone map and may cause it | M |
| V21 | Room illumination competes with the inhabitants (cabinet render looks better than the water) | 04 (1) | water/light/render | ALREADY REQUESTED R193 (ambient room light, live build 2979); re-evaluate on the 125 gal | S |
| V22 | One consistent material model: scale directional sheen, translucent fins and leaves, rough wood, rock normals, coral tissue; check for baked highlights before adding specular | all (10) | water/light/render | NEW (rel. R203, R213) | L |
| V23 | Local light occlusion / contact shadows beneath plants | general | water/light/render | NEW (rel. R233 contact shadow) | M |
| V24 | Leaf litter looks fresh and flat: aged/decaying variety, conforms over surfaces | 05 (1) | plants | ALREADY REQUESTED R3 (flat); ageing variety is NEW | S-M |
| V25 | Fine epiphytic roots (hanging, wrapping) | 05 (1) | plants | NEW | M |
| V26 | Surface-specific algae (front glass vs rear/sides, leaves, hardscape) | 10 (1) | water/light/render | NEW | M |
| V27 | Glass deposits / waterline residue | general | water/light/render | NEW | S |
| V28 | Subtle suspended particles | general | water/light/render | NEW (reviewer rates low value) | S |
| V29 | Coral polyp-level detail and family-based procedural corals (branching, plating, leather, mushroom; angle, taper, polyp density, maturity) | 06,07 (2) | other (corals) | NEW (rel. R170 colour/facets only; R236 corals UI) | L |
| V30 | Coralline as irregular encrusting patches, not diffuse purple paint | 06 (1) | hardscape/substrate | ALREADY REQUESTED R170 (coralline V at most 0.50) | S-M |
| V31 | Fish posture variety: heading, pitch, body curvature, fin state; coordinated schools (groups look like arranged icons) | 01,03,04,05,07,09 (6) | fish behavior | ALREADY REQUESTED R154 (BR unit 1 merged); rel. R118, R164, R208, R150 | M-L |
| V32 | Grazer surface alignment, resting postures, species fin positions, obstacle clearance | 05,09 (2) | fish behavior | ALREADY REQUESTED R92, R221, R118 (partial) | M |
| V33 | Fish material refinement (scale reflectivity); reviewer itself says deprioritise | general | fish models | NEW (low priority; must stay "not photographic") | M |
| V34 | A plant appears in a scene specified as no plants (Malawi) | 09 (1) | content/species data | NEW (scene-generator bug; check the R269 scene JSON) | S |
| V35 | Keep the 10 scenes as a permanent regression suite with saved seed, camera, frame, renderer settings | all | other | IN FLIGHT R269 SP1 (scenes + JSON exist); harness NEW | M |
| V36 | Diagnostic views (normals, wireframe, material-only, collision, attachment points, light contributions) and per-feature toggles for A/B | all | UI/flow | NEW | M |
| V37 | Test on a modest laptop/browser; measure frame time per change; no expensive occlusion to hide floating objects | all | performance | NEW (rel. R24 auto-quality off) | S |
| V38 | Separate video-based review for swimming, mouth and fin motion (stills cannot judge) | all | other | NEW (process) | S |

Tally (38 rows). By status: NEW 25, ALREADY REQUESTED 11, IN FLIGHT 2, CONTRADICTS 0 (one soft flag on V10, and V33 sits close to the fish-art rule). By area: water/light/render 10, plants 9, hardscape/substrate 8, other 4, fish behavior 3, fish models 1, content/species data 1, UI/flow 1, performance 1, equipment 0.

## 3. Recurring themes

1. Attachment and support (7 of 10 scenes; the reviewer's top priority): rectangular bases, floating rocks and branches, coral bases, bottom dwellers not touching surfaces. R197, R198, R211 cover parts; the rectangular bases (V01) and Malawi stacking (V03) need a fresh look after those merges.
2. Plant sameness and maturity (5 scenes): uniform leaves, columns of stems, abrupt carpet edges, no growth states. Largest gap with no request yet (V06-V09).
3. Light, material and water coherence (all scenes): fish, plants, rock and coral do not respond to one light model; no depth attenuation; night tang colour; glass edges. Partly R190, R193, R196, R213.
4. Hardscape realism and substrate integration (02,04,06,07,09): faceting, repetition, rock families, jagged substrate, settling. R213 in flight; substrate integration is NEW.
5. Reef lags freshwater (06,07): corals read as plastic, coralline as paint. R170 covers colour only; family-based coral generation is NEW.
6. Fish are ahead; the remaining fish note is posture and school variety (6 scenes), mostly R154.

## 4. Possibly wrong or unverifiable about the app

- Malawi "plant present despite description": check the R269 scene JSON; could be a real scene bug or a misread of decor.
- "Green glass edges bright at night": may be the intended glass-edge tint rather than a lit material; not verified.
- "Tang stays yellow-green under blue-only light": possibly intended (R196 true-colours fix keeps hue after the tone map), so confirm the intent before calling it a bug.
- "Rocks floating" is judged from stills and the reviewer admits it may be perspective; R211 already re-seats unsupported rocks.
- The review treats the stock-photo renders as the live renderer and asks whether they are posed or sim frames; the live browser renderer may differ.
- Reviewer suggestions toward muting saturated plants and photographic-grade fish materials conflict with standing decisions (vivid plant colour; fish neither cartoony nor photographic) unless limited to clipping and fluorescence.
- Reviewer notes it saw no performance data; none was supplied.
