# Request audit 2026-12-15 (origin/main build 5766)

Classes: A0 closed with live evidence; A shipped never ticked; B partly; C active; D waiting on Nathan; E parked/superseded by his words; F1 authorized never started; F2 started/built then stalled or never merged; G cannot tell. "wrong section": rows in Closed without live evidence, Open rows that are A0, and W13.

Coordinator check (C42): R149 is WRONG here, it shipped (`polyPanel`, src/shell/logic/tankGlass.ts:79): class A. R159, R160 (competitor ideas, no yes from Nathan), R219 (a lane's suggestion) and R293 (held on its measured result) are not dropped asks of his. Class A was judged from text and commits, not by testing each feature. Failed queue refs: 98, of which 30 hold 28 commits not on main (git cherry + subject match).

| R | section | asked | ask | class | current.json | evidence |
|---|---|---|---|---|---|---|
| W13 | Waitin | ? | GS1: should 'auto' glass on existing tanks use the solver (rimless would draw thicker)? | A | yes | answered 11-16 yes; solver landed (R30) |
| R7 | Open | 11-12 | Name for the Habitat check tile (alternatives: Animal wellbeing, Welfare) | E | yes | Nathan 12-04 "keep and close", decisions.md |
| R8 | Open | 11-12 | Hoses enter the cabinet through the back panel (audit #31) | A0 | no | live evidence in row text; 2 sha(s) ancestor, 7 commits |
| R9 | Open | 11-12 | Weird substrate bug round rock bases, in HIS tank (audit #3) | E | yes | Nathan 12-04 "close", decisions.md |
| R21 | Open | 11-13 | Pirate-tank first slice (ornament kind, ship + chest, themed-scene recipe); visual proof sheet first | A | yes | stop 2 51ed3ffe + visibility cd0ba9e4 merged; themed-scene archetype in src/scene/archetypes.ts; row says live check not recorded |
| R23 | Open | 11-13 | Lid clips: one middle clip per long side up to 48 in (was two | A0 | yes | live evidence in row text; 0 sha(s) ancestor, 3 commits |
| R25 | Open | 11-13 | Suction-cup gear sticks only to glass (moves off a 3D background to a side | A0 | yes | live evidence in row text; 2 sha(s) ancestor, 5 commits |
| R27 | Open | 11-13 | UI rebuild: keep the engine, design a new UI on paper, new shell beside | A0 | yes | live evidence in row text; 0 sha(s) ancestor, 20 commits |
| R28 | Open | 11-13 | Species care levels: audit all 108 with 2-3 cited sources each; Nathan approves changes | A0 | no | live evidence in row text; 0 sha(s) ancestor, 4 commits |
| R30 | Open | 11-13 | Glass solver in the custom tank maker: thickness per pane / one thickness, eurobrace | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R32 | Open | 11-13 | Hoods are real products with their built-in light: one price, light type and wattage | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R33 | Open | 11-13 | Bottom dwellers rest below the embed berm (substrate mound around rocks) | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R34 | Open | 11-13 | Second style: colorful decorative recipe (castle, tinted artificial plants, colored gravel, bubbler); Discover first | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R142 | Open | 11-19 | Backfill species-onboarding gaps for the ~100 older species (research/species-onboarding-baseline.json: 76 needs lines, 42 behaviour | B | yes | Nathan: "yes, after the RX1 merge". Landed: batch 1 of 5 species (9272bc476). Missing: ~95 older species; research/species-onboarding-baseline.json still shows needs 74 (of 76), behaviour 40 (42), space-factor 31 (33), footprint 17 (18), gallery 11 (11), model records 5 (7) |
| R143 | Open | 11-19 | Onboarding rules after Nathan reviewed RX2 marine 1+2 (Nathan confirmed 11-19: apply to ALL | B | no | Rules applied to 8 marine fish (RX2 redo b3bd2c44) + batch 1; multi-angle photo collection not done; ALL-species application depends on R142 backfill (not done) |
| R145 | Open | 11-24 | Research lane: which species on the current roster gulp air at the surface ("do | B | yes | air gulping merged 4dd792c96; missing: pleco/oto (src/render/cling.ts) and ADF/axolotl/newt (src/render/crawl.ts) have no gulp trip (grep) |
| R146 | Open | 11-24 | Build-B fish go live one at a time as Nathan approves them ("can we | A0 | no | live evidence in row text; 2 sha(s) ancestor, 24 commits |
| R147 | Open | 11-25 | Colour types under one species: "for species having multiple possible colortaions, keeping them under | E | no | Nathan 11-27 "WE ARE NOT DOING COLOR VARIATIONS NOW" (memory no-colour-forms-yet.md); 12-02 commit 9846fa617 "R147 paused" |
| R148 | Open | 11-24 | Glass check: "simply a toggle for allowing glass of different thicknesses in the same | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 2 commits |
| R149 | Open | 11-25 | Glass check for polygon tanks, not just boxes: Nathan asked "why is the glass | F1 | no | Nathan: "why is the glass check box tanks only?" / "polygon isnt round though". src/shell/logic/tankGlass.ts:78 still returns "works on box tanks (rectangles) for now"; no lane, row says solver box-only |
| R150 | Open | 11-25 | Yellow labs (build B) roll onto their sides while swimming (24 x 12 x | A0 | yes | live evidence in row text; 3 sha(s) ancestor, 6 commits |
| R151 | Open | 11-25 | Plant leaves look crude next to the build-B fish ("with how good our fish | A | yes | 55ccf7c0/393eac6b merged; remaining textures continue under R331/R370 (PL9 12-13) |
| R152 | Open | 11-25 | Competitor idea 1: explain every stocking percentage species by species, and show where we | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 8 commits |
| R153 | Open | 11-25 | Competitor idea 2: show live plants' effect on filtration / bioload visibly (AqAdvisor ignores | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 2 commits |
| R154 | Open | 11-25 | Competitor idea 3: species-specific swim, schooling and aggression behaviour (uniform fish AI is the | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 3 commits |
| R155 | Open | 11-25 | Competitor idea 4: shareable read-only setup link, then a public gallery / remix (Scape | B | yes | part 1 share link merged 58051039; missing: public gallery/remix ("gallery later"). Idea came from competitor research, no Nathan yes recorded |
| R156 | Open | 11-25 | Competitor idea 5: show juvenile vs adult size per species from the engine's growth | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 6 commits |
| R157 | Open | 11-25 | Competitor idea 6: growth preview at month 0 / 3 / 6 / 12 | A | no | growth Time preview exists (src/shell/plants.tsx createGrowth/growthView); month 0/3/6/12 steps not checked |
| R158 | Open | 11-25 | Competitor idea 7: ambient "watch mode": hide the UI, calm audio, second-screen / wallpaper | A | yes | 1 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R159 | Open | 11-25 | Competitor idea 8: per-style design score (Iwagumi, Dutch, Jungle...) with plain-language reasons (App-aquatic scores | F1 | no | competitor-research idea (weak: no Nathan yes recorded); no per-style score in src (grep); HANDOFF-archive:328 "Parked ideas" = agent parked |
| R160 | Open | 11-25 | Competitor idea 9: click an empty spot, get plant suggestions that fit the tank's | F1 | no | competitor-research idea (weak: no Nathan yes recorded); no click-empty-spot plant suggestion in src (grep); row "needs a lane brief" |
| R161 | Open | 11-25 | Competitor idea 10: capacity meter with explicit warn / block thresholds, plus a "which | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 5 commits |
| R162 | Open | 11-25 | Front door: boot never waits on fish art, old UI out of the entry, | B | yes | units 1-2 merged 58051039; cold-phone goal NOT met (26.6 s LTE), current.json: no approved follow-up; size budget still 1350 KB in scripts/size-budget.mjs |
| R163 | Open | 11-25 | Honest verdict: no green or "Easy" without life support (one "what is missing" source), | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 3 commits |
| R164 | Open | 11-25 | Behavior relations: tall fish stay under water, pairs share a home, species groups stay | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 7 commits |
| R165 | Open | 11-26 | Loading states: "better loading icons or bars instead of the tool getting stuck", maybe | A0 | yes | live evidence in row text; 0 sha(s) ancestor, 5 commits |
| R166 | Open | 11-26 | Nathan dogfoods the competitors: what he likes vs finds annoying or lackluster in UI | E | yes | Nathan 12-04 "push this off for later", decisions.md |
| R167 | Open | 11-26 | Reduce AI tells ("claude-isms") in the build so it looks artisan: Nathan noticed similarities | D | no | audit done (research/ai-tells/audit.md); section 5 asks Nathan 8 questions (first: which competitor screens/elements he meant); HANDOFF-archive:361 lists them waiting |
| R168 | Open | 11-26 | Rename before launch: Nathan, "yes, I think we are going with Urquarium". Earlier docs | F1 | no | Nathan 11-26 "yes, I think we are going with Urquarium" (HANDOFF header says Yourarium 11-09); no rename lane; src/shell/productName.ts still TankLook, "urquarium" absent from src. Row: "needs a lane brief" |
| R169 | Open | 11-26 | Plant colour and light to the one-style spec (rendered green median S at most | A0 | yes | live evidence in row text; 0 sha(s) ancestor, 6 commits |
| R170 | Open | 11-26 | Reef rock and coral to the spec (coralline V at most 0.50, shared top-to-bottom | G | no | Fable-review lane ART2 offered, "lanes he hasn't picked" (HANDOFF-archive:390, 11-28); no Nathan yes and no no. Never started |
| R171 | Open | 11-26 | Sand, gear finish (matte / satin / clear) and stone mid-detail to the spec; | B | no | stone mid-detail done under R213 (HS1/HS2); sand + gear finish matte/satin/clear lane ART3 never opened, never picked by Nathan |
| R172 | Open | 11-26 | Deferred code loading: JS + CSS before the first tank from the 1,350 KB | B | no | lazy loading landed (5fd27602 etc.); target 800 KB not met: scripts/size-budget.mjs budget still 1350 KB; LZ lane "not picked" |
| R173 | Open | 11-26 | Fish build gate: printed mass / fin-class / tail-root checks become a gate (report | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 4 commits |
| R174 | Open | 11-26 | Fish tiers and review log: record Nathan's minutes and rounds per fish (b8 baseline), | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 2 commits |
| R175 | Open | 11-26 | Examples and deals: the 11 example tanks pass their own check or say why, | G | no | Fable-review lane EX offered, not picked (HANDOFF-archive:390); deals have asOf dates (price sweeps); example-tank check = QA40 hardening in ready/ today |
| R176 | Open | 11-26 | See-through band at the tail root on build-B fish in review.html Preview light (not | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 0 commits |
| R177 | Open | 11-26 | Build-B tail lobes folded into a strip when fins fold (chromis lower lobe; nearly | A0 | yes | live evidence in row text; 2 sha(s) ancestor, 2 commits |
| R178 | Open | 11-26 | Dogtooth cichlid (afrab, b8) "weird body protrusion around the lower fin": the belly sagged | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 1 commits |
| R179 | Open | 11-26 | Dev servers hang at "scanning dependencies": Vite's dependency scan reads 7,216 .html files across | A | no | vite.config.ts optimizeDeps.entries + server.watch.ignored present on main; worktree cleanup (needs his yes) not checked |
| R180 | Open | 11-26 | Hang-on-back filter on a polygon tank: GD1 rim drag and the "Hangs on" menu | F1 | no | HOB on polygon tank snaps back; row "needs a lane brief" since 11-26; no commit under R180 (log); NOT verified in code; Nathan asked via HOB chat |
| R181 | Open | 11-26 | Six local branches with committed work never pushed, triaged in research/unshipped-branches-triage-2026-11-26.md: r145-air-gulping PORT (M; | A | no | 7 sha(s) ancestor of origin/main, 8 commits name it (judged from commit subjects, code not opened unless noted) |
| R182 | Open | 11-26 | Moss rework: java moss "looks nothing like java moss" (flat dark cards over a | A0 | no | live evidence in row text; 1 sha(s) ancestor, 19 commits |
| R185 | Open | 11-26 | Substrate picker: type first, then colours within the type (e.g. aquarium gravel in blue, | A | yes | 2 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R186 | Open | 11-26 | Research sweep of common substrate brands and types: price per lb, look, pre-fertilized or | A | yes | 2 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R188 | Open | 11-27 | Rebuild other plants the way SW1 rebuilt the swords (be2a3107, build 2933; Nathan: "they | F1 | no | Nathan 11-27 "Maybe we could do this with other plants next in a new chat?"; row only "forwarded"; no commit under R188 except the log row; NOT verified in code (PL/R331 texture work is different) |
| R189 | Open | 11-27 | Differentiate from Aquascaper Studio (aquascaperstudio.com), the closest look-alike found in R166 dogfooding. Nathan: "holy | F1 | no | Nathan 11-27 "this is like a code red need for differentiation"; "scoping chat to start" never recorded; only verdicts in research/competitors/dogfood-sheet.md |
| R190 | Open | 11-27 | Graphics bar = Behind Glass (Steam): "these tanks are gorgeous". Take its scene cues, | B | no | mirror/Show view/ripples shipped (a5680c83); missing per row: depth haze, moss on rock/wood, dense planting, small-fish school at back |
| R192 | Open | 11-27 | Graphics parity with Behind Glass and Aquascaper Studio is the goal. Nathan: "add real | A | no | real cast shadows: SD1/SD2 shadow work landed (57f23f71, 9266de9f); parity itself ongoing under R387 |
| R194 | Open | 11-27 | Fish heads overcorrected by the old "head too skinny" / "snouts too pointy" fix | A0 | no | live evidence in row text; 0 sha(s) ancestor, 13 commits |
| R197 | Open | 11-27 | Bug: attached plants (epiphytes: java moss ball, java fern, anubias...) hang in open water | A0 | no | live evidence in row text; 1 sha(s) ancestor, 3 commits |
| R198 | Open | 11-27 | Feature: drag an epiphyte over any hard surface (rock, wood, decor; not glass) and | A0 | no | live evidence in row text; 1 sha(s) ancestor, 3 commits |
| R199 | Open | 11-27 | 3D backgrounds (relief walls, src/render/backdrop.ts) look low quality next to the new fish and | A | yes | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R202 | Open | 11-28 | Full species onboarding (R141 procedure, research/species-onboarding.md, gated by test/species-onboarding.test.ts) for the 20 batch-b11 species, | G | yes | current.json: many of the 20 species landed, cannot say all 20 without species-by-species diff; judged without opening code |
| R204 | Open | 11-28 | R141 onboarding for b12 species as their build-B models are approved: agassizii (Agassiz's dwarf | A0 | yes | live evidence in row text; 7 sha(s) ancestor, 19 commits |
| R205 | Open | 11-27 | (was R195 on the b11 branch; renumbered 2026-11-28, C24: main's R195 is the harlequin | D | no | Nathan to run the sheet queue (HANDOFF-batch-b11.md); judged without code |
| R206 | Open | 11-28 | (was R195b) Next sheet queue (b12). Nathan: "there should be nothing stopping us from | D | no | Nathan to run sheet-queue --all (b12); judged without code |
| R207 | Open | 11-28 | Crab sheet template: adopt Nathan's rewritten emerald crab prompt as the crab template. Nathan: | G | no | crab template relayed b11->C24->C25; no commit confirming adoption; judged without code |
| R208 | Open | 11-28 | Species behavior research: Nathan gathers keeper-style behavior write-ups from ChatGPT (fixed headings, no percentages: | A | no | 1 sha(s) ancestor of origin/main, 48 commits name it (judged from commit subjects, code not opened unless noted) |
| R209 | Open | 11-28 | View toggle menu: selectively hide plants, hardware (gear), hardscape and animals, so a hidden | A0 | yes | live evidence in row text; 2 sha(s) ancestor, 1 commits |
| R210 | Open | 11-28 | Ethogram step in new-species onboarding: right after the ref sheet in the same ChatGPT | F1 | no | Nathan 11-28 ethogram step after ref sheet; row "wait until BH1 design fixes ethogram template"; BH1 settled 11-28 (bd1534a3); no ethogram in scripts/ or research/fish-sheets (grep); waited on something finished |
| R211 | Open | 11-28 | Rock physics: "can we build in some physics with rocks so they actually drop | A0 | no | live evidence in row text; 0 sha(s) ancestor, 4 commits |
| R212 | Open | 11-28 | Rock pile: "I think it would be awesome to be able to have an | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 4 commits |
| R213 | Open | 11-28 | Hardscape realism: "can we try to bring the look of the hardscapes like wood | A | no | 0 sha(s) ancestor of origin/main, 16 commits name it (judged from commit subjects, code not opened unless noted) |
| R214 | Open | 11-28 | Snowflake moray model head/tail swapped: Nathan circled the thin pointed right-hand end of the | A | no | 0 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R215 | Open | 11-28 | Room realism: "I had someone review this and they were like "oh its a | C | no | RR5/RR6 never built; continued by R387 ER1/ER2 started 12-15 |
| R216 | Open | 11-27 | (was R194 on the SP2 branch, renumbered by C26) Pour substrate (as in Aquascaper | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 1 commits |
| R217 | Open | 11-29 | Frame rate: Nathan: "we need to work on some optimization and if that doesnt | E | yes | Nathan 11-30 "disregard for now" (3 fps tank file), row PARKED |
| R218 | Open | 11-29 | Port the two unmerged fish fix branches (claude/ocellaris-b7-fix 61fd03b7: ocellaris fins + b7 catch-up | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R219 | Open | 11-29 | More reference photos of real tanks in real rooms (forwarded by lane RR3, paraphrased: | F1 | no | forwarded by RR3 (paraphrase, not Nathan words); "not started"; no later commit |
| R220 | Open | 11-29 | BRISTLENOSE PLECO (`bristlenose`, live look `bristlenoseb`; Nathan: "its a bristlenose pleco lol which further | A0 | yes | live evidence in row text; 2 sha(s) ancestor, 3 commits |
| R221 | Open | 11-29 | Kuhli (all elongated fish): Nathan: "when the kuhli is sifting through the sand or | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 4 commits |
| R222 | Open | 11-29 | First minute (eval 2026-11-29, Nathan "Yes, draft them"): open on a living, stocked, lit | A0 | no | live evidence in row text; 0 sha(s) ancestor, 2 commits |
| R223 | Open | 11-29 | Honest shopping list (eval 2026-11-29): a self-built tank gets the basics or the list | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R224 | Open | 11-29 | Saltwater credible (eval 2026-11-29): corals in Animals, no freshwater plants in saltwater mode, Discover | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R225 | Open | 11-29 | Verdict calibration (eval 2026-11-29, trust grade B-): 5 of 11 published expert stockings read | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R226 | Open | 11-29 | Weight and 404s (eval 2026-11-29): 12.6 MB / 250 requests after settling (~600 background | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R227 | Open | 11-29 | DECISION for Nathan (eval 2026-11-29): pause fish batches b12+ and fish polish (27% of | A | no | decision answered 11-30 (CONTINUE fish batches); RR stage freeze question continues in R387 |
| R228 | Open | 11-30 | Plant fit gate (Nathan, via the plant side chat): "I want to eventually be | A0 | yes | live evidence in row text; 4 sha(s) ancestor, 3 commits |
| R229 | Open | 11-30 | Lighting model check (Nathan): "we should probably revisit our lighting model and make sure | E | yes | Nathan 12-04 pasted ChatGPT assessment "keep LM2 held (failed criterion not waived)", decisions.md |
| R230 | Open | 11-30 | Price history (Nathan): "we might as well show the price history of everything if | A | no | 0 sha(s) ancestor of origin/main, 9 commits name it (judged from commit subjects, code not opened unless noted) |
| R231 | Open | 11-24 | CI still red after 4aadb581 (model-only rows out of SPECIES): the source-traceability ratchet read | A0 | yes | live evidence in row text; 1 sha(s) ancestor, 1 commits |
| R232 | Open | 11-30 | Price planted tanks at planting, not grown-in (Nathan, via PG1): "when pricing, we factor | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R233 | Open | 11-30 | Square shadow under the round betta bowl (Nathan, via EV1): "lol square shadow on | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R234 | Open | 11-30 | Plant density cap = established patch (Nathan, via PP1): "so when placing plants manually, | A | no | 0 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R235 | Open | 11-30 | Patch growth over time (Nathan, via C27; follow-up to R234): "so if a patch | A | no | 0 sha(s) ancestor of origin/main, 9 commits name it (judged from commit subjects, code not opened unless noted) |
| R236 | Open | 11-30 | Plants tab becomes Corals in saltwater (Nathan, via C27): "also lets categorize plants and | A | no | 1 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R237 | Open | 11-30 | Sucker-mouth fish method (Nathan, via FB1, on the bristlenose bottom view): "that view is | D | no | bristlenose done (d6a1b36c2); next SAE/oto/pleco each need a ventral sheet from Nathan (HANDOFF-archive:322) |
| R238 | Open | 11-30 | Cherry shrimp claws not moving (Nathan): "it looks like the amano shrimp got the | G | no | no sha, no commit |
| R239 | Open | 12-01 | Fins look like stiff 2D cutouts (Nathan, on the kribensis dorsal, in the live | D | no | row "proposed; awaiting Nathan go"; only fin-edge taper 16061a10b landed; spines-with-webbing not built |
| R266 | Open | 12-02 | Fins folded down too far; many fish look worse (Nathan 12-02): "I think we | A0 | no | live evidence in row text; 1 sha(s) ancestor, 2 commits |
| R267 | Open | 12-02 | Delete every pre-build-B fish model (Nathan 12-02): "im tired of agents getting confused about | B | no | Nathan 12-02 "We need to delete all pre-version B animal models". OM1 branches failed/om1-delete-pre-b-* (4 tries, 12-02) never merged; old art remains (public/art/fish/angelfish.webp, bluetangc*.webp, src/art/fishgen.ts). Old copperband gone (R388 note) |
| R268 | Open | 12-02 | Equipment clips through the stand (Nathan 12-02, picture: a small light/heater-like piece sits on | F2 | no | Nathan 12-02 "fix equipment clipping under stands ... fit into the cabinet". SQ1 built (failed/sq1-stand-bay-* x5, 12-02), cherry shows unmerged; main only has CB1 (11-12); never re-queued |
| R269 | Open | 12-02 | Stock photos of the tool (Nathan 12-02): "start a chat to take some \"stock | A | no | 0 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R270 | Open | 12-02 | Bumblebee goby fix never started (Nathan 12-02: "why did the goby not get fixed? | A | no | 0 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R271 | Open | 12-02 | Visual review (R269 scenes, outside review digest research/visual-review-digest-2026-12-02.md; Fable triage in HANDOFF 'Visual review | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R272 | Open | 12-02 | Visual review, water and light (VW, NOT STARTED): V19 verified REAL by VR0: the | B | no | V19 glass edge (6bb4639e6) and V16 sink cap landed; V18 depth absorption merged then set back to off 12-06 (957270242 "no approval on record"); awaiting Nathan |
| R273 | Open | 12-02 | Visual review, rock support (VH, NOT STARTED): V03 verified PARTLY by VR0: nothing hangs | F1 | no | visual-review lane VH: "widen R211 with a minimum contact area" (Nathan accepted review outcome 12-02, relayed). failed/inspiring-bartik diagnostic unmerged; row still "waits"; no lane since |
| R276 | Open | 12-02 | Floating plants look geometric (Nathan 12-02: "these floating plants look rather geometric"). FP1: water | A0 | no | live evidence in row text; 0 sha(s) ancestor, 2 commits |
| R275 | Open | 12-02 | Invertebrates get the same attention fish got (Nathan 12-02: "what about chats for the | D | no | IV1 audit + snails landed; open per HANDOFF-archive:322/327: hermit crab, marine snails; question to Nathan "which inverts are wrong" |
| R274 | Open | 12-02 | Turn the two existing fx flags ON by default: `relief` (rock and wood surface | A0 | no | live evidence in row text; 0 sha(s) ancestor, 3 commits |
| R265 | Open | 12-02 | Substrate designer lags while dragging (Nathan 12-02): "when trying to design a custom substrate | A0 | no | live evidence in row text; 0 sha(s) ancestor, 8 commits |
| R263 | Open | 12-01 | Shadows look weird (Nathan 12-01, picture): "these shadows sure are looking weird, can we | A0 | no | live evidence in row text; 1 sha(s) ancestor, 5 commits |
| R262 | Open | 12-01 | Resting bottom fish should not do hover fin movement (Nathan 12-01): "fish that are | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R261 | Open | 12-01 | Dogfood batch 4 on the :5260 tank (Nathan 12-01, 5 screenshots): (1) kuhli head | A | no | 0 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R260 | Open | 12-01 | Stark vertical line in opacity at the oscar's fin roots just behind the head | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R259 | Open | 12-01 | Corys sink into the substrate when resting (Nathan 12-01, picture of a panda cory | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R258 | Open | 12-01 | Shrimp crawl far too fast: tune way down with researched real crawl speeds; betta | A | no | 0 sha(s) ancestor of origin/main, 8 commits name it (judged from commit subjects, code not opened unless noted) |
| R257 | Open | 12-01 | Dogfood batch 3 (Nathan 12-01): angelfish fin amplitude down another 25%; the angel's front | A | no | 0 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R256 | Open | 12-01 | Bodies still way too stiff; roughly halve the kuhli head back-and-forth frequency (Nathan 12-01, | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R249 | Open | 12-01 | Tank far too chaotic in the ?bh tank (Nathan dogfooding, via BH2): "the fish | A | no | 0 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R255 | Open | 12-01 | Swim speed dynamics (Nathan 12-01): "how does fish swim speed get calcd anyway? Does | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R254 | Open | 12-01 | Spiny dorsal fins fold flat against the body and flare out during certain activities | A | no | 0 sha(s) ancestor of origin/main, 8 commits name it (judged from commit subjects, code not opened unless noted) |
| R253 | Open | 12-01 | Clipping: fish pass through hardscape (picture of an angelfish with a driftwood branch through | A | no | 0 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R252 | Open | 12-01 | Dogfood batch 2 in the ?bh tank (Nathan 12-01; picture of a peacock gudgeon | G | no | only a docs commit under R252; its items may be covered under R253/R255/R257; not verified |
| R250 | Open | 12-01 | PARKED IDEA (Nathan 12-01: "lets just save this as an idea for future features. | E | no | Nathan 12-01 "lets just save this as an idea for future features" |
| R251 | Open | 12-01 | BUG: fish vibrate uncontrollably when they encounter objects (Nathan 12-01): "fish vibrating uncontrollably when | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R248 | Open | 12-01 | Animated mouth and gills for fish (Nathan 12-01: "how difficult ... to have a | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R247 | Open | 12-01 | Kribensis pitches forward about its axis over and over (Nathan 12-01, via BH2): "do | A | no | 0 sha(s) ancestor of origin/main, 7 commits name it (judged from commit subjects, code not opened unless noted) |
| R246 | Open | 12-01 | Kuhli loach behavior wrong (Nathan 12-01): burying into the substrate is an ESCAPE behavior | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R240 | Open | 12-01 | Perching: body must physically contact the surface, fins bend/collapse under the fish instead of | A | no | 0 sha(s) ancestor of origin/main, 7 commits name it (judged from commit subjects, code not opened unless noted) |
| R245 | Open | 12-01 | Snails move far far too fast (Nathan 12-01, after watching the bh1 tank): "snails | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R241 | Open | 12-01 | Fish bodies too stiff, especially while moving; Nathan asked whether the 'fish more noodley' | A | no | 1 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R242 | Open | 12-01 | Habitat drawer too wordy (Nathan, screenshot of a 20x10 in tank: chili rasbora + | A | no | 0 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R244 | Open | 12-01 | Angelfish too fast and not graceful in the ?bh tank (Nathan, after watching bh1): | A | no | 0 sha(s) ancestor of origin/main, 6 commits name it (judged from commit subjects, code not opened unless noted) |
| R303 | Open | 12-05 | Tier 1 of the R302 backlog: protect saved work (B-1 guarded storage, B-2 quarantine | A | yes | 0 sha(s) ancestor of origin/main, 16 commits name it (judged from commit subjects, code not opened unless noted) |
| R304 | Open | 12-05 | B-5 growth preview cannot leak into Save/Share/reload; undo marks as sequence numbers (L7 D5, | A | yes | 0 sha(s) ancestor of origin/main, 10 commits name it (judged from commit subjects, code not opened unless noted) |
| R305 | Open | 12-05 | B-10 generator-vs-validator regression matrix (about 40 fixture tanks pinned as a test; recorded baseline | A | yes | 0 sha(s) ancestor of origin/main, 8 commits name it (judged from commit subjects, code not opened unless noted) |
| R306 | Open | 12-05 | B-15 reproduce the tank-minimum and physical-width cases (axolotl, comets, yellow tang, oscar; body plans | A | yes | 0 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R307 | Open | 12-05 | B-21 source the biological compatibility flags (temper, predator, nip, slow) and label numeric thresholds | A | yes | 0 sha(s) ancestor of origin/main, 7 commits name it (judged from commit subjects, code not opened unless noted) |
| R308 | Open | 12-05 | B-20 research + schema design for the unified plant trait table; no migration of | A | yes | 0 sha(s) ancestor of origin/main, 10 commits name it (judged from commit subjects, code not opened unless noted) |
| R309 | Open | 12-05 | Width floor per body plan (1.0x + 10 % slack; eels and knifefish exempt; | A | yes | 0 sha(s) ancestor of origin/main, 14 commits name it (judged from commit subjects, code not opened unless noted) |
| R310 | Open | 12-05 | Fix 10 temper values the sources contradict (Denison barb, emperor scorpion, redclaw, CPO, axolotl, | A | yes | 0 sha(s) ancestor of origin/main, 11 commits name it (judged from commit subjects, code not opened unless noted) |
| R311 | Open | 12-05 | Predation lines with a sourced flag and an estimated size cut-off: "eats smaller fish | A | yes | 0 sha(s) ancestor of origin/main, 13 commits name it (judged from commit subjects, code not opened unless noted) |
| R312 | Open | 12-06 | Standing objective: the reviewed R302 backlog (Nathan 12-06: "I authorize the reviewed R302 sprint | C | yes | standing objective; R313/R314 queue merges 12-15 |
| R313 | Open | 12-06 | B-11 explicit "predation not researched" state, each predator-to-prey direction separately; then B-22 guard areas | A | yes | 0 sha(s) ancestor of origin/main, 11 commits name it (judged from commit subjects, code not opened unless noted) |
| R314 | Open | 12-06 | B-13 substrate identity mapping (27 products, plant gate gets a caller); then B-12 plant-eater | A | yes | 0 sha(s) ancestor of origin/main, 13 commits name it (judged from commit subjects, code not opened unless noted) |
| R315 | Open | 12-06 | B-16 per-line price override: every priced line overridable, total uses it and marks "your | A | yes | 0 sha(s) ancestor of origin/main, 10 commits name it (judged from commit subjects, code not opened unless noted) |
| R316 | Open | 12-06 | B-24 checklist state survives App re-renders + B-27 small first-minute items, then B-26 narrowed | A | yes | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R317 | Open | 12-06 | B-23 stage 1 only: "too bright" no longer replaces shade plants in the finish | A | yes | 0 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R318 | Open | 12-06 | B-20 migration: one sourced plant trait table with corrected temperature/chemistry cautions; per-consumer migration with | F2 | yes | Nathan 12-06 "D4 yes with all your recs" (?traits becomes default). Built on failed/pe1-plants-ae776b-97b4d9177 (unmerged); main src/scene/lightneeds.ts:142 still "Off (the default)" |
| R319 | Open | 12-06 | B-17 body-mass rows (demasoni, labeo, scarletbadis, rummynose, pandacory) fixed with their space factors refit | A | yes | 0 sha(s) ancestor of origin/main, 12 commits name it (judged from commit subjects, code not opened unless noted) |
| R320 | Open | 12-06 | B-18 nitrogen reconciliation as a flag-off build (one feed-nitrogen waste model, plant credit scaled | D | yes | nitrogen flag-off built (NR1-NR3); open question for Nathan: tap-nitrate input not reachable in live UI; ?nitrogen default awaits him |
| R321 | Open | 12-06 | B-19 default predation Caution by trophic level and size, behind a flag (default off) | A | yes | 0 sha(s) ancestor of origin/main, 7 commits name it (judged from commit subjects, code not opened unless noted) |
| R322 | Open | 12-06 | Tier 5 L4-R4 behaviour-system go-live gate (per species, as planned in research/behavior/bh1-first-slice.md), default off; | D | yes | B-35 school patch default ON landed; B-34 ?beatspeed stays off, "no ruling" (decisions.md 12-06) |
| R323 | Open | 12-06 | B-25 result-card fix buttons + "Make it mine" opens the next undone step; then | A | yes | 0 sha(s) ancestor of origin/main, 5 commits name it (judged from commit subjects, code not opened unless noted) |
| R324 | Open | 12-06 | B-31 four generator correctness fixes, B-30 fx harness hygiene, then B-32 offline coverage replay | A | yes | 0 sha(s) ancestor of origin/main, 10 commits name it (judged from commit subjects, code not opened unless noted) |
| R325 | Open | 12-06 | B-33 L6 D1 cadence benchmark inside PO1: fish pose updates and frame gaps recorded | A | yes | 0 sha(s) ancestor of origin/main, 8 commits name it (judged from commit subjects, code not opened unless noted) |
| R326 | Open | 12-06 | Program 1: species-specific animal behavior (ongoing). Reconcile existing behavior backlogs (research/behavior/*, BH lanes, R322 | C | yes | program 1 via RV3 tuning lane 12-14/15 (untracked RV3 file in working tree) |
| R327 | Open | 12-06 | Program 2: general locomotion and movement realism (ongoing): swimSim/tailSim/gait/crawl, B-34 follow-up, research/behavior/loco*, speed/gait/rotation (Nathan | C | yes | program 2, RV3 / ?pulse |
| R328 | Open | 12-06 | Program 3: mouth, jaw, gill, fin and anatomical articulation (ongoing): MG2-MG4 articulated anatomy, mouth-gills | C | yes | program 3, RV3 mouth-amplitude tuning |
| R329 | Open | 12-06 | Program 4: performance and frame rate beyond PO1 (ongoing): equivalent-fidelity gains, CPU/GPU bottleneck isolation, | G | yes | ongoing program 4; last commit under R329 12-06; PX lanes later (PX6 12-11); no recent branch |
| R330 | Open | 12-06 | Biological research backlog owned by ChatGPT: research request issues (template research-request, label research) running | C | yes | 12-15 b88ff96ca reconcile backlog |
| R331 | Open | 12-06 | Plant visual completeness (standing): finish the aquatic plant texture library (ChatGPT audit: 15 of | C | no | PL9 12-13, PL10 12-13 |
| R332 | Open | 12-06 | Fish detail by size: larger fish get proportionally more anatomical detail and compute. Physical | G | no | ongoing; last commit 12-07 |
| R333 | Open | 12-06 | R330 pipeline live: ChatGPT runs an hourly research automation that reads research-backlog.md and the | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R334 | Open | 12-08 | ChatGPT independent QA lane, gh#10 ("[ChatGPT QA] Independent vacation dogfood and product audit"; Nathan | A0 | no | live evidence in row text; 2 sha(s) ancestor, 1 commits |
| R335 | Open | 12-08 | QA-001 (P1, gh#10 comment 7505382685): Open them in the recovered-tab notice deletes the recovery | A | no | 1 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R336 | Open | 12-08 | QA-002 (P1, gh#10 comment 7505382948): `checkProposal` passes an explicit `base.locks` to `lockViolations`, so when | A | no | 3 sha(s) ancestor of origin/main, 7 commits name it (judged from commit subjects, code not opened unless noted) |
| R337 | Open | 12-08 | DQA-02B (found by QA3 in a real browser, gh#10 batch DQA-02): on a Kept | A | no | 1 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R343 | Open | 12-08 | DQA-02 usability corrections (Nathan 12-08 to C37: "prioritize the DQA-02 usability findings ... do | A0 | no | live evidence in row text; 9 sha(s) ancestor, 9 commits |
| R344 | Open | 12-09 | QA-004 (P1 READY FOR ENGINEERING, gh#10 comment 7536000964): Discover preview collapses every supporting-equipment change | A0 | no | live evidence in row text; 5 sha(s) ancestor, 6 commits |
| R345 | Open | 12-09 | QA-007 (P1 candidate INVESTIGATING, gh#10 comment 7536020911): deleteFromLib swallows removeItem errors and deleteSaved returns | A0 | no | live evidence in row text; 3 sha(s) ancestor, 2 commits |
| R346 | Open | 12-09 | DQA-04C (QA12 deployed run on live 5280, evidence research/qa/DQA-04/04C/deployed): new 20 gal, Equipment > | A0 | no | live evidence in row text; 2 sha(s) ancestor, 4 commits |
| R347 | Open | 12-09 | DQA-03B step 8b (QA12, single run, probable): after the edited retry, the original other-tab | D | no | held as proposal: Nathan to decide expected behaviour (keep recovery copy vs update doc) |
| R348 | Open | 12-09 | DQA-04C observations split from R346 (QA13 found a different cause): (a) Discover proposal preview | B | no | (b) fixed; (a) header cost unchanged vs Accept still "held as proposal" |
| R349 | Open | 12-09 | QA14 observation on live 5307 (research/qa/QA14/R344/design-1-accepted.json): after Discover Apply, brief.project.gear.*.use keeps the old filter/heater | A0 | no | live evidence in row text; 2 sha(s) ancestor, 7 commits |
| R350 | Open | 12-09 | Animate the CO2 diffuser mist (src/render/gear/co2.ts draws 60 static spheres) with the same GPU-animated | A0 | no | live evidence in row text; 3 sha(s) ancestor, 9 commits |
| R351 | Open | 12-11 | Sprint 2 (execution sprint before the 12-12 04:00 UTC reset): lanes FC1 fix completeness, | A0 | no | live evidence in row text; 0 sha(s) ancestor, 18 commits |
| R352 | Open | 12-11 | Animal picker cards show OLD fish models, then swap to the new (build-B) models | A0 | no | live evidence in row text; 0 sha(s) ancestor, 3 commits |
| R353 | Open | 12-11 | Peacock gudgeon (build-B): fins do not line up with the outline; a ghost piece | C | no | QA22 result review correction 12-15 (ef0fea87e) |
| R354 | Open | 12-11 | Rooted plant can be added to a tank with no substrate (it stands on | E | no | Nathan 12-11 ON HOLD "revisit later" |
| R355 | Open | 12-11 | Gravel looks sparse (3D stones over a dark gap colour). Nathan 12-11 (phone, live): | A0 | no | live evidence in row text; 0 sha(s) ancestor, 2 commits |
| R356 | Open | 12-11 | Plant leaf stalks have zero thickness edge-on. Nathan 12-11 (phone, live): "Why do the | E | no | Nathan 12-11 rejected roundstalk ("vastly inferior"); superseded by R359/R362 refine |
| R357 | Open | 12-12 | Habitat drawer shows nitrate and water-change rows, behind an off flag (QA33). Nathan 12-12: | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R358 | Open | 12-12 | NM1 owner items resolved on Nathan 12-12 "your recs, based on research where applicable." | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R359 | Open | 12-12 | Round leaf stalks (`?roundstalk`): does it work on some plants and not others? Nathan | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R360 | Open | 12-12 | Missing gear is never a blocker or a Problem; a fish that needs something | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R361 | Open | 12-12 | CO2 diffuser static mist (the default look, 60 still dots) should look as dense | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R362 | Open | 12-12 | Refine round leaf stalks (`?roundstalk`, off): taper and the other crude points PL5 found. | A | no | 0 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R363 | Open | 12-12 | Make the animated CO2 mist the default if a normal-loop perf check is good. | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R364 | Open | 12-12 | `?needwarn` default ON (QA34 behaviour accepted). Nathan 12-12: "yes this is the intended behavior" | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R365 | Open | 12-13 | Test dish / blend editor: the grain percent sliders are far too short, and | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R366 | Open | 12-13 | Follow-ups of R365: put a % on "Fish stand out" and make it editable, | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R367 | Open | 12-13 | Every warning or need gets a fix button right there (e.g. Habitat check Environment | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R368 | Open | 12-13 | Croaking gourami head texture looks wrong up close (dark translucent wedge at the snout/chin, | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R369 | Open | 12-13 | Adopt the refined round stalks (PL6): make `?roundstalk` the default. Nathan 12-13 (after seeing | F2 | no | Nathan 12-13 "commit the new round stalks" (default ON). PL7 built on failed/worktree-agent-a1e22b442c5e8ec88-74bfa8245, never merged/re-queued; src/scene/roundstalkFlag.ts still default OFF |
| R370 | Open | 12-13 | Plants that still need updated (painted leaf) textures: list them and start a round | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R371 | Open | 12-13 | Warning colour rule. Nathan 12-13: "yes. yellow should mean \"you need something to complete | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R372 | Open | 12-13 | QA38 fix-button answers. Nathan 12-13: plant choice (fixed easy mix, ignores plant-eaters) "thats good"; | A | no | 0 sha(s) ancestor of origin/main, 3 commits name it (judged from commit subjects, code not opened unless noted) |
| R373 | Open | 12-13 | System evaluation manager: one central place where every issue (yellow and red) is presented | C | no | QA40 in ready/youthful-mclaren-b5d5bd-* 12-15 |
| R374 | Open | 12-13 | Bug: moving the Room light slider (Camera/Room light panel) pops "Unlock this locked item | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R375 | Open | 12-13 | Movement review package (Programs 1-3): one consolidated dogfood package so Nathan can decide on | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R376 | Open | 12-13 | Cheaper CO2 options: add low-cost CO2 gear (e.g. the baking soda + citric acid | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R377 | Open | 12-13 | Live viewport for dogfooding behavior changes. Nathan 12-13: "give me a live viewport when | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R378 | Open | 12-13 | Crypt stalk colour: the round-stalk base reads olive against orange/painted crypt blades (PL6/PL7 note). | A | no | 0 sha(s) ancestor of origin/main, 2 commits name it (judged from commit subjects, code not opened unless noted) |
| R340 | Open | 12-08 | QA-003 (P1 candidate, gh#10 comment 7518315271, status INVESTIGATING): concurrent named saves in two tabs | A | no | 2 sha(s) ancestor of origin/main, 4 commits name it (judged from commit subjects, code not opened unless noted) |
| R341 | Open | 12-08 | QA-002 supplemental (gh#10 comment 7518315706, INVESTIGATING): a proposal that changes only `brief.project.gear.light.locked` (equipment-model lock | A | no | 1 sha(s) ancestor of origin/main, 1 commits name it (judged from commit subjects, code not opened unless noted) |
| R342 | Open | 12-08 | ChatGPT review ACTIONs on PR #3 not yet handled at C37 start: (a) 7490824936 | A | no | 5 sha(s) ancestor of origin/main, 6 commits name it (judged from commit subjects, code not opened unless noted) |
| R338 | Closed | ? | Graphics-lowered notice (GQ1, 5b0bd194e) | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R339 | Closed | ? | Loading indicators (LI1, 530cbf6a0) | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R2 | Closed | ? | Sand shards around the wood (Nathan's tank) | A0 | no | live evidence in row |
| R3 | Closed | ? | Leaf litter / leaf-brush pile lies flat (Nathan's tank) | A0 | no | live evidence in row |
| R35 | Closed | 11-14 | Fish trend toward a flat white body (pygmy cory and others): find the shared | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R36 | Closed | 11-14 | Blended substrate: no binary between pure patches and fully mixed ground; fluid transitions and | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R37 | Closed | 11-14 | Custom tank maker: braces modeled in 3D; custom brace fields + Optimize button (least | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R38 | Closed | 11-14 | Custom tank: pie slice by angle / radius / height up to 360 deg | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R39 | Closed | 11-14 | Custom tank maker: "preview in my setup" has no timer; stays until Back now | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R40 | Closed | 11-14 | New UI (?ui=2): click a thing in the view opens its section at its | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R41 | Closed | 11-14 | New UI: Water look moves from Animals to the Tank tab | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R42 | Closed | 11-14 | New UI: no size setting when adding animals; adjust % of adult size on | G | no | no commit under R42; AT1 lane brief; "no size setting when adding animals" not checked in code |
| R43 | Closed | 11-14 | New UI: "Fits this tank" hides schooling species (black molly, cardinal, cherry barb, chili | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R44 | Closed | 11-14 | New UI: header is empty and blocks the view; move the View/Compare cluster and | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R45 | Closed | 11-14 | New tank starts fresh (no stand, heater, filter); wall and person on by default | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R46 | Closed | 11-14 | Get started checklist (S10): shows on every new tank, x hides for this tank | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R47 | Closed | 11-14 | New UI Animals: "Your animals 6" shows no rows (no - / + buttons) | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R48 | Closed | 11-14 | New UI Animals: species picker as tile cards; click a species for a larger | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R49 | Closed | 11-15 | New UI Animals cards: the habitat tag ran into the name ("Pygmy corydorasbottom"); tag | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R50 | Closed | 11-15 | New UI Animals tiles: an (i) info button opens the detail card; clicking the | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R51 | Closed | 11-15 | New UI Animals: species already in the tank drop out of the species tiles | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R52 | Closed | 11-15 | New UI Cost and time drawer: breakdown of where upkeep ($/mo) and time (min/wk) | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R53 | Closed | 11-15 | New UI Plants: picture cards like Animals (type groups with chips, baked plant stills, | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R54 | Closed | 11-15 | New UI "start from an animal I want": open the tile-card animal picker and | A | no | no live evidence recorded; lane/R-number commits on main (4) |
| R55 | Closed | 11-15 | Bristlenose pleco rebuilt to match real photos (flat head, eyes on top, tentacles, sail | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R56 | Closed | 11-15 | Albino forms as an option for species commonly sold albino (flag, toggle on a | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R57 | Closed | 11-15 | Fins erect vs folded as a per-fish 0..1 value, per-species range, rerolled on shuffle | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R58 | Closed | 11-15 | New UI Equipment: five categories (Filtration, Temperature, Lighting, Aeration and CO2, Maintenance), then type | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R59 | Closed | 11-15 | HOB filter: tank moves out from the wall by the HOB clearance (no clipping); | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R60 | Closed | 11-15 | Equipment rows: full product name on line 1; Use / I own it / | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R61 | Closed | 11-15 | Equipment rows: a picture of each product (baked from its 3D model in real | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R62 | Closed | 11-15 | New UI View menu: room (ambient) light slider with Auto (the old UI sun | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R63 | Closed | 11-15 | New UI Tank: Water look group right below Tank model (before Sits on) | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R64 | Closed | 11-15 | Equipment direct manipulation: click selects with hitbox; heater drags on any glass face (vertical | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R65 | Closed | 11-15 | Flip: the new UI is the default on tanklook.com; ?ui=1 keeps the old one | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R66 | Closed | 11-15 | Custom tank braces drawn like the tank glass: slight tint, edges outlined | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R67 | Closed | 11-15 | Albino oscar redone from real photos: white with strong red-orange patches; iterate until it | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R68 | Closed | 11-15 | Room wall options renamed Peninsula (left end) / Peninsula (right end) | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R69 | Closed | 11-15 | Discuss: Discover six modes into three (Ideas / Fill the gaps / This or | A | no | outcome via DM1 lane (judged from lane commits, not opened); "This or that" exists in src/shell/discover.tsx, "Fill the gaps" string absent |
| R70 | Closed | 11-15 | Discuss: Start screen for the new UI (old four doors, first-run preferences) | A | no | SS1 start sheet landed dea558aa4 (later reverted by Nathan 11-27, b32ebfbb3: his words) |
| R71 | Closed | 11-15 | Discuss: deals and bundles in the new UI | A | no | DL1 landed d17b7463f |
| R72 | Closed | 11-15 | Discuss: saltwater PAR chart, light-map hover and contour labels | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R73 | Closed | 11-15 | Discuss: drag rocks and plants in from the library | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R74 | Closed | 11-15 | Discuss: Compare match buttons | A | no | CP2 landed 6ff638146 |
| R75 | Closed | 11-15 | Discuss: Budget / As designed / Luxury cost comparison, Show as Tank B | E | no | SHELVED by Nathan 11-18 "shelve this for now" |
| R76 | Closed | 11-15 | Discuss: animating the fish (idle life, local drift, real swimming and schooling, behaviors) | A | no | FX1 -> behavior programs |
| R77 | Closed | 11-15 | Add bala shark and red-tail shark (pygmy cory already in) | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R78 | Closed | 11-15 | Albino search ("albino cory" finds bronze / peppered with albino on) + peppered cory | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R79 | Closed | 11-15 | Rainbow shark added too (with albino form; excludes red-tail) | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R80 | Closed | 11-15 | Bug: a custom fish size reset on Another moment (shuffle re-rolled every size); now | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R82 | Closed | 11-15 | A flat shadow sheet projects outside the tank at substrate height, beside the side | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R83 | Closed | 11-15 | Air pump (and other under-tank gear: CO2 cylinder, ATO reservoir, canister, external chiller/UV) sits | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R84 | Closed | 11-15 | Tank section: the Freshwater / Saltwater type moves from Tank model into Water look, | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R85 | Closed | 11-15 | Glass solver: tie glass thickness, tank geometry (incl. bracing) and min safety factor together; | A0 | no | live evidence in row |
| R86 | Closed | 11-15 | Light map turns off and the normal view returns when you leave the Equipment | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R87 | Closed | 11-15 | Old-UI light layout controls missing in the new UI: number of lights (pucks / | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R88 | Closed | 11-15 | Gouramis swim too fast in the new fish animation; slow them down (all gourami | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R89 | Closed | 11-15 | Add sparkling gourami (Trichopsis pumila) and croaking gourami (Trichopsis vittata) to the roster | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R90 | Closed | 11-15 | Shrimp and snails crawl around: walk / glide over substrate, hardscape, plants and glass | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R91 | Closed | 11-15 | Full screen mode: a View menu option (and F key / Esc out) that | A | no | src/shell/fullscreen.tsx exists |
| R92 | Closed | 11-15 | Otocinclus cling to surfaces (glass, rock, plant leaves) and rasp algae, short darts between | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R93 | Closed | 11-15 | African dwarf frogs: mostly motionless on the bottom, occasional leg crawl, occasional kick-swim to | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R94 | Closed | 11-15 | Custom tank editor glass thicknesses = what a local glass shop stocks, incl. the | A | no | no live evidence recorded; lane/R-number commits on main (5) |
| R95 | Closed | 11-16 | Stands as real products (like tanks / hoods): catalogue of real stands with price, | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R96 | Closed | 11-16 | Stand models and tile pictures match each real product: color, sheen, wood grain / | A | no | no live evidence recorded; lane/R-number commits on main (7) |
| R97 | Closed | 11-16 | Add the filters, heaters and lights PL1 found (Fluval AC20-110, FX2, Penguin Pro, Aqueon | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R98 | Closed | 11-16 | Every gear product drawn from its product photos like the R96 stands (color, sheen, | F1 | no | Nathan 11-18 "revisit it on friday" (11-20); no revisit recorded since, no gear-photo lane (R171 text says it "replaces most of R98") |
| R99 | Closed | 11-16 | Canisters with built-in heaters count as the heater; in-line heaters, CO2 diffusers / reactors | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R100 | Closed | 11-16 | New 'Plumbing' view tab: schematic of all equipment and water paths (sumps, intakes / | A | no | no live evidence recorded; lane/R-number commits on main (6) |
| R101 | Closed | 11-16 | Compare: per-row match buttons (A -> B / B -> A), 'Make B like | A | no | CP2 6ff638146; src/shell/compare.tsx |
| R102 | Closed | 11-16 | Start sheet for the new UI: Blank tank (fresh / salt), Starters and kits, | A | no | SS1 dea558aa4; src/shell/start.tsx |
| R103 | Closed | 11-16 | Glass thickness list offers both metric (4-19 mm) and inch stock sizes in either | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R104 | Closed | 11-16 | Fish info screen shows where each fish is from (native range); continent is a | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R105 | Closed | 11-16 | Better fish animation and behaviour: kuhli loaches dig / burrow in the substrate; fish | A | yes | no live evidence recorded; lane/R-number commits on main (2) |
| R106 | Closed | 11-16 | Small darting fish (danios, neons, rasboras, tetras and similar) swim pulse-and-coast: a quick tail | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R107 | Closed | 11-16 | Colour forms for multi-coloured species (guppies, bettas and the like): once the species is | A | yes | no live evidence recorded; lane/R-number commits on main (4) |
| R108 | Closed | 11-16 | Stands record the maker's rated tank size (gallons) and max load (lb) where stated; | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R109 | Closed | 11-16 | Tank picker: real filters (capacity range, length / width / height ranges, price, rimmed | A | yes | no live evidence recorded; lane/R-number commits on main (2) |
| R110 | Closed | 11-16 | Glass solver: show where the glass fails (the governing pane and the high-stress spot), | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R111 | Closed | 11-16 | New-UI layout: the side-panel tab menus are too small and text-heavy; each tab (Tank, | A | no | no live evidence recorded; lane/R-number commits on main (5) |
| R112 | Closed | 11-18 | Deals stay shown until a re-check sweep proves them gone: drop the 14-day display | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R113 | Closed | 11-18 | Run the deals re-check sweep now (31 of 37 deals dated past Nov 18) | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R114 | Closed | 11-18 | Old UI flashes for a moment on load before the new UI (index.html still | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R115 | Closed | 11-18 | African dwarf frogs still too active on live (after FB2 build 2313): calmer, longer | A0 | no | live evidence in row |
| R116 | Closed | 11-18 | No dragging scape or equipment straight from the main view: a click selects it | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R117 | Closed | 11-18 | Habitat check rows (e.g. Environment: "needs a lid and the top is open") get | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R118 | Closed | 11-18 | Fish keep to their own habits: royal gramma, firefish, watchman goby, clownfish act and | A0 | no | live evidence in row |
| R119 | Closed | 11-18 | Plumbing view heater: replace the wavy root/tentacle heat lines with simple arrows radiating in | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R120 | Closed | 11-18 | "Another moment" (view bar) shows only when the fish animations are off (with animation | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R121 | Closed | 11-18 | "Glass outlines Shown / Hidden" moves out of Tank model into the View menu | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R122 | Closed | 11-18 | No stand-rating warning when the stand is made for the tank's nominal size (55 | A | no | landed as b1e3fa495 (branch sha 4268b430 differs) |
| R123 | Closed | 11-18 | Lid products for common standard tanks (e.g. 55 gal 48x13): glass lid, mesh and | A | no | b1e3fa495 |
| R124 | Closed | 11-18 | Check whether the 55 gal kit/bundle Nathan started from includes a lid; if so | A | no | TL1 de17c5ab4 |
| R125 | Closed | 11-18 | Starting from a kit or bundle: every included part is locked by default; swapping | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R126 | Closed | 11-18 | Picture backgrounds (Scene: coral reef / river bed / planted jungle / rock wall) | A | no | no live evidence recorded; lane/R-number commits on main (7) |
| R127 | Closed | 11-18 | Custom blend at Mixed 100 % shows gravel in patches and streaks; 100 % | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R128 | Closed | 11-18 | Tank / Plumbing toggle (and the Plumbing view) only shows while the Equipment workspace | A | no | no live evidence recorded; lane/R-number commits on main (4) |
| R129 | Closed | 11-18 | Blend follow-up to R127: the 100 % mix now looks uncanny, too uniform and | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R130 | Closed | 11-18 | Animals picker: "African cichlids" and "South American cichlids" groups (cichlids are scattered in Centerpiece | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R131 | Closed | 11-18 | A full species list of everything we have (115 species: freshwater, marine, inverts, herps), | A | no | no live evidence recorded; lane/R-number commits on main (4) |
| R132 | Closed | 11-18 | Where from: a "The Lab" origin chip for GloFish (cheeky) | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R12 | Closed | ? | Map button off the viewer | A | no | no live evidence recorded; lane/R-number commits on main (6) |
| R13 | Closed | ? | Undo / Redo / Save off the viewer | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R133 | Closed | 11-18 | Started from the 55 gal starter bundle, but Tank model reads "Custom 24 x | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R134 | Closed | 11-18 | (TL1 found) Bundle tank card note says it "comes with a glass top" while | A0 | yes | live evidence in row |
| R135 | Closed | 11-18 | (TL1 found) Kit hood shows as the catalogue Aqueon hood and its price, not | A0 | yes | live evidence in row |
| R136 | Closed | 11-18 | "A bundle close to your build" card (e.g. PetSmart Top Fin 55 gal kit) | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R137 | Closed | 11-18 | Upkeep time: keep a best-guess estimate but no false precision: round every shown maintenance | A | yes | no live evidence recorded; lane/R-number commits on main (4) |
| R138 | Closed | 11-18 | Next to the upkeep time estimate: a "Lower it?" button listing products or changes | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R139 | Closed | 11-18 | Roster beef-up plan (research/roster-expansion-plan.md): phase 1 = 15 freshwater gaps (Endler's, three-spot gourami, common | A | no | no live evidence recorded; lane/R-number commits on main (13) |
| R140 | Closed | 11-18 | RX1 art fixes: clown pleco bands from a good reference photo; yoyo loach bars | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R141 | Closed | 11-18 | Standard species onboarding procedure (research + reference photos; specific needs, checks and warnings; social | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R14 | Closed | ? | Discover pill off the viewer | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R16 | Closed | ? | Notes pill per tank (single view seen; split per-side seen in HM3 shots) | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R17 | Closed | ? | Split tab differences: no change, Nathan 11-13 "Hover is fine" (the tab shows "N | A | no | Nathan 11-13 "Hover is fine": answered, no change |
| R5 | Closed | ? | Discover: orbit works while a preview shows (zoom: Nathan's case only partly reproduced; reopen | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R6 | Closed | ? | Split view: each side its own Habitat check, cost pill, Water chip | A0 | no | live evidence in row |
| R4 | Closed | ? | HOB filter box no longer clips through a 3D backdrop (Nathan's tank, rock) | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R1 | Closed | ? | Habitat check tile starts minimized on every load | A | no | no live evidence recorded; lane/R-number commits on main (7) |
| R81 | Closed | ? | "Open a tank" menu too low: fixed by DG1 (dialogs centred); Open dialog sits | A0 | no | live evidence in row |
| R201 | Closed | 11-27 | Bichir model bug. Nathan: "also the bichir has the weird bug where the body | A0 | no | live evidence in row |
| R10 | Closed | 11-12 | Habitat tile / Map card float over the tank when the panel is collapsed | E | no | CLOSED 11-13 by Nathan: settled by UI rebuild |
| R11 | Closed | 11-10 | Quick-preferences "Don't want" section question (Coordinator 22) | E | no | CLOSED 11-13 by Nathan: settled by UI rebuild |
| R15 | Closed | 11-13 | Split view: shared controls (View, Another moment) in one cluster top-middle between the views | A0 | no | live evidence in row |
| R18 | Closed | 11-13 | Rolling water shadows (caustics) and surface ripples about twice as fast; maybe a setting | A0 | no | live evidence in row |
| R19 | Closed | 11-13 | Aquarium-only live site: hide terrarium / paludarium / herp features (code kept, one switch) | A0 | no | live evidence in row |
| R20 | Closed | 11-13 | Visual styles direction (decorative / themed / hybrid): audit + first slice, per research/design/styles-direction-2026-11-13.md | A | no | Nathan 11-13 approved 1-4,7-10; 6 rejected |
| R22 | Closed | 11-13 | Plant sway half the amplitude | A0 | no | live evidence in row |
| R24 | Closed | 11-13 | Turn off automatic quality changes (keep the code) | A0 | no | live evidence in row |
| R26 | Closed | 11-13 | Split the left menu's "Constraints and preferences" into two sections: Preferences and Constraints | A0 | yes | live evidence in row |
| R29 | Closed | 11-13 | Zebra danios look washed out: bold dark blue stripes, silver-gold bands, striped tail | A0 | no | live evidence in row |
| R31 | Closed | 11-13 | Sharp shadow lines through rocks in his 20g Long (moves with orbit) | A0 | no | live evidence in row |
| R144 | Closed | 11-20 | Fish art style: refine toward a stylized look between photo and cartoon. Nathan (relayed | A | no | closed 11-26 Nathan yes |
| R183 | Closed | 11-26 | Kits never get a stand-in real product: the PetSmart Marineland Modern LED 60 gal | A0 | no | live evidence in row |
| R184 | Closed | 11-26 | Switching a bundle to saltwater must not auto-add a protein skimmer (or other gear). | A0 | no | live evidence in row |
| R187 | Closed | 11-27 | Procedural rock and driftwood generator: a Shuffle (seed) button that generates a piece, then | A0 | no | live evidence in row |
| R191 | Closed | 11-27 | Learn from Aquascaper Studio's hardscape and crisp lighting. Nathan: "I am not comfortable with | A0 | no | live evidence in row |
| R193 | Closed | 11-27 | Lighting too even: Nathan on the photo-60t compare (research/visual/photo1/compare.png): "their lighting looks more intense | A0 | no | live evidence in row |
| R195 | Closed | 11-27 | Harlequin rasbora too orange. Nathan: "the harlequen rasboras are too orange instead of silver". | A0 | no | live evidence in row |
| R196 | Closed | 11-27 | Saturated red-orange rendered red (C24 from the flame angel numbers; likely behind "platy too | A0 | no | live evidence in row |
| R200 | Closed | 11-25 | Onboard the three model-only fish as real species: Senegal bichir (id bichir, 445 mm: | A0 | no | live evidence in row |
| R203 | Closed | 11-28 | Live 3D angelfish planted tank looks wrong. Nathan: "what the hell is going on | A0 | no | live evidence in row |
| R264 | Closed | ? | Leaf litter more diverse (Nathan 12-01: "can we make the leaf litter a bit | A0 | no | live evidence in row |
| R297 | Closed | 12-02 | (renumbered 12-04 from a duplicate R275; SB2, see HANDOFF-archive) Substrate grain realism (SB2; Nathan | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R277 | Closed | 12-03 | Fish motion gap: fish only move along their heading (Nathan 2026-12-03: pivots too cleanly, | D | no | Nathan 12-03 pivots look fake; ?pulse built off (R279) awaiting his review via R375/R379 |
| R278 | Closed | 12-03 | Sand grain material + surface-to-cross-section seam (SB4, continues SB3; Nathan approved SB3 look). White, | A | no | no live evidence recorded; lane/R-number commits on main (5) |
| R282 | Closed | 12-03 | A6a (PF3, perf; ChatGPT spec `research/perf/chatgpt/YourArium-A6-Scene-Invalidation-Handoff.md` s3): planning-only fields forced a full 3D rebuild. | A | no | implemented, queued; envKey change in build.ts (judged from row) |
| R283 | Closed | 12-03 | A6b (backlog, measurement-gated after A6a): skip no-op builds via an explicit render-impact hint on | G | no | A6b backlog from ChatGPT spec, "not started", no Nathan yes (only A1/A2/A4 authorized) |
| R284 | Closed | 12-03 | A6c (backlog, profile first): Store maintenance chain (`store.ts` ~252-258, structuredClone + `designKey`) runs for | G | no | A6c backlog, profile first, not started, no Nathan yes |
| R285 | Closed | 12-03 | A6d: `gearSelBox` material disposal leak. Fold into PF2 / A4 retention harness owner (`local_26ae2000-59cb-4861-ac62-704a35948a3b`; | A | no | folded into PF2 entry R292 |
| R286 | Closed | 12-03 | P-G1 (backlog, measurement-gated): plant index-only growth GPU experiment (`research/perf/chatgpt/YourArium-Plant-GPU-Investigation-Handoff.md`). Needs VP2 / plant owners | G | no | P-G1 backlog, not started, no Nathan yes |
| R279 | Closed | 12-03 | Flagged pilot: short pulse turns for danio-type fish replacing the rate-limited rigid spin (Nathan | D | no | ?pulse flag off, awaiting Nathan review |
| R280 | Closed | 12-03 | Optional AI aquarium assistant, bounded PRIVATE prototype (Nathan approved 2026-12-03; ChatGPT handoff `YourArium_AI_Assistant_Implementation_Handoff.md`). Lane | A | no | AI1 phase 1 landed (src/assistant/commands.ts) |
| R281 | Closed | 12-03 | AI assistant phase 2 (NOT approved, spends money; needs Nathan's decisions: provider + monthly | E | yes | Nathan 12-04 "leaning toward parking it", decisions.md |
| R287 | Closed | 12-03 | Lazy build-B fish anatomy loading (A3, ChatGPT read-only audit): photofish.ts imported all 143 anatomy | E | yes | Nathan 12-04 keep reverted, decisions.md |
| R288 | Closed | 12-03 | gh#1: ChatGPT review (BX1 visibility, LZ1 evidence gate, visual-lab findings): read, informational; items already | A | yes | no live evidence recorded; lane/R-number commits on main (4) |
| R289 | Closed | 12-03 | gh#2: event-triggered ChatGPT review pilot + ChatGPT review of WI1/WF1: pilot validated once (PR | A | yes | no live evidence; judged from row text |
| R290 | Closed | 12-03 | gh#3: the ONE reusable review-only PR titled `[ChatGPT review]` (branch review/wi1-pilot; never merged, no | A | yes | no live evidence recorded; lane/R-number commits on main (3) |
| R291 | Closed | 12-03 | gh#4: YourArium Control Center V1: local read-only dashboard of every request (open + closed), | A | no | no live evidence recorded; lane/R-number commits on main (3) |
| R298 | Closed | 12-03 | (renumbered 12-04 from a duplicate R282; WK1 A5, see its writeup) Plant prebuild worker | A | no | test/plantworkererr.test.ts row says queued; not opened |
| R292 | Closed | 12-03 | PF2-A1 (ChatGPT audit, Nathan approved): viewer draw skipped redundant work per frame: unconditional `renderer.setSize`, | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R293 | Closed | 12-03 | PF2-A2: lighting computed once per draw. HELD: `setLightUniforms` 0.072 -> 0.008 ms/call but ~0.06 | F2 | no | Nathan 12-03 resume/finish approved A1,A2,A4; A2 built, agent HELD (0.06 ms < 0.5 ms target), patch only in research/perf/pf2/a2-lighting-HELD.patch; not merged |
| R294 | Closed | 12-03 | PF2-A4: retention harness + multi-build A/B scripts (`scripts/perf-retention.mjs`, `compare-retention.mjs`, `perf-ab.mjs`). Finding: after GC the | A | yes | no live evidence recorded; lane/R-number commits on main (8) |
| R295 | Closed | 12-04 | PF2 A4 retention attribution (owner-approved gh#1 7411988344; continues R294). Controls: idle and same-scene reload | A | yes | no live evidence recorded; lane/R-number commits on main (11) |
| R296 | Closed | 12-04 | Dogfood and check these (single bundled task, Nathan 12-04: no per-item verify rows): R35 | A0 | yes | live evidence in row |
| R299 | Closed | 12-04 | Plan-backed Haiku dogfood assistant (Nathan 12-04: "hook a Haiku running off of my plan | A | yes | no live evidence recorded; lane/R-number commits on main (18) |
| R300 | Closed | 12-04 | gh#5: performance + visual-quality Pareto investigation (objective-based pilot; Nathan 12-04: "I authorize the complete | A | yes | no live evidence recorded; lane/R-number commits on main (19) |
| R301 | Closed | 12-04 | Operational state: static lanes.json, derived execution state, state-set fast lane (light lane, no train/deploy), | A | yes | no live evidence recorded; lane/R-number commits on main (8) |
| R302 | Closed | 12-04 | Audit sprint (8 Fable lanes, read-only): docs research/sprint-2026-12-04/L1-L8; summary research/chatgpt/SPRINT-audit-summary-writeup-2026-12-04.md; ChatGPT review 7423703350 (order: | A | yes | no live evidence recorded; lane/R-number commits on main (12) |
| R379 | Closed | 12-14 | RV2 live movement review notes (Nathan pasted in C41 chat, 20:54): Panda cory (bhsp=pandacory): | C | no | RV3 tuning lane authorized 12-14 |
| R380 | Closed | 12-14 | Tap-the-glass startle unusable in live view (taps select a tank object instead). Nathan on | C | no | fifth ask of RV3 |
| R381 | Closed | 12-15 | Price and product research reliability objective. Nathan (12-15, pasted in C41 chat): "I authorize | C | no | objective, 12-15 plan phase |
| R382 | Closed | 12-15 | Plan-review transport question (under R381). Nathan: "Why does this plan review require me to | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R383 | Closed | 12-15 | Reusable review/communication contract (extends R382). Nathan: "Good. Continue PR15's investigation. Consider the broader requirement | A | no | no live evidence recorded; lane/R-number commits on main (2) |
| R384 | Closed | 12-15 | Communication contract implementation approved (R382/R383 follow-up). Nathan: "I approve the scoped communication infrastructure changes, | A | no | no live evidence recorded; lane/R-number commits on main (1) |
| R385 | Closed | 12-15 | Two Nathan 12-15 decisions (read by C41 in Control Center docs/owner-requirements.md lines 105-107, relayed | C | no | IMP1 12-15 commits |
| R386 | Closed | 12-15 | Lock controls move into the generation/change menu (explore), hierarchical, to unclutter the UI. Nathan | C | no | coordinator: active today (KT1) |
| R387 | Closed | 12-15 | Visual realism of the whole rendered scene (new objective, OBJ-visual-realism; program file research/programs/visual-realism.md). Nathan | C | yes | coordinator: active today |
| R388 | Closed | 12-15 | Saved tank does not load (Nathan): "this tank is bugged and wont load on | A0 | no | live 5761 (coordinator) |
| R389 | Closed | 12-15 | Bundle price (Nathan, with two screenshots): "theres a bug with these bundles where the | C | no | coordinator: active today |
| R390 | Closed | 12-15 | Tank search (Nathan): "small fix but when searching for a tank, search all tanks, | C | no | coordinator: active today |
## Owed work: proposed order (C42, 12-15)

Nathan 12-15: "Do not restart all neglected work simultaneously. Return it to a properly prioritized workload while preserving existing authorization."

Running now: RC1 (R268, R369, R318: finished builds that only need recovering), KT1 (R386 design), ER1 (R387), QA40 (R373). Nothing below starts until a lane frees up; then one at a time, in this order.

| Order | Request | What | Why here / why it waits |
|---|---|---|---|
| 1 | R180 | Hang-on-back filter snaps back on polygon tanks | visible bug; small; first free lane |
| 2 | R273 | Rocks that look like they float (minimum contact area) | visible in generated scenes; fits OBJ-visual-realism; waits for RC1 to say how much of 65a661d85 still applies |
| 3 | R267 | Delete the pre-build-B fish models | removes the cause of wrong-model mistakes; risky for saved tanks, so it runs alone with a saved-tank check |
| 4 | R142 | Fill in missing data for older species | sourced data, in batches; independent of the others |
| 5 | R145 | Air gulping for the remaining species | polish; only where the research supports it |
| 6 | R210 | Ethogram step when adding a species | tooling; only matters when the next new species starts |

Also owed, not a request row: RR-LO-2 (glide timing) was answered in gh#9 and has not been integrated since 12-10; small, rides with R145.
Waiting on Nathan: R168 (which name), and whether R98 (gear from product photos), R188 (more plants rebuilt) and R189 (stand apart from Aquascaper Studio) should go ahead.
