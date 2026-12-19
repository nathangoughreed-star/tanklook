# R145 round 2: air gulping for the rest of the roster (2026-12-18)

Round 1 (11-24, merged 11-30, live for every visitor) is `research/air-gulping.md`: 116 species researched, 25 air-breathers, and the surface
trip in the swim sim for corys, gouramis, betta, kuhli, clown knife and bichir. This round covers (1) the 19 freshwater / marine fish added to the
roster since then and (2) the air-breathers that never acted because they do not swim in the swim sim. Everything new here is **behind `?bhgulp`**;
defaults do not change until Nathan approves.

## 1. Species added since 11-24

Pages opened by a Sonnet research subagent on 2026-12-18 (WebFetch returns a model summary of the page, so wording is as relayed).
"no record" = the FishBase summary page has no air-breathing line; FishBase carries the flag (Ref. 126274) where it exists, but its absence is not proof.

| id | species | gulps air? | kind | source (opened) | wording / figure |
|---|---|---|---|---|---|
| paradisefish | Macropodus opercularis | **yes** | labyrinth (organ from general knowledge; FishBase gives no organ) | https://www.fishbase.se/summary/Macropodus-opercularis.html | "Obligate air-breathing (Ref. 126274)". No per-species rate found; family proxy: Burggren 1979, J Exp Biol 82:197 (three-spot gourami), abstract opened 2026-12-18 at https://journals.biologists.com/jeb/article/82/1/197/ : "In undisturbed fish in control conditions (27 °C), air breathing frequency was 12 breaths/h" (81 °F; full text paywalled) |
| arowana | Osteoglossum bicirrhosum | no record | (some osteoglossids breathe air with the swim bladder; unverified for this one) | https://www.fishbase.se/summary/Osteoglossum-bicirrhosum.html | "capable of adapting to environments with low oxygen levels" (not air-breathing). Left out. |
| elephantnose | Gnathonemus petersii | no record | | https://www.fishbase.se/summary/Gnathonemus-petersii.html | |
| dwarfchainloach | Ambastaia sidthimunki | no record | (loaches may gut-breathe; unverified) | https://www.fishbase.se/summary/Ambastaia-sidthimunki.html | consistent with round 1: clown and yoyo loach no record |
| pictus | Pimelodus pictus | no record | | https://www.fishbase.se/summary/Pimelodus-pictus.html | |
| scarletbadis | Dario dario | no record | | https://www.fishbase.se/summary/Dario-dario.html | |
| bumblebeegoby | Brachygobius doriae | no record | | https://www.fishbase.se/summary/Brachygobius-doriae.html | |
| greenspotpuffer | Dichotomyctere (Tetraodon) nigroviridis | no record | puffers gulp air to inflate, not to breathe | https://www.fishbase.se/summary/Tetraodon-nigroviridis.html | |
| silverdollar | Metynnis argenteus | no record | | https://www.fishbase.se/summary/Metynnis-argenteus.html | |
| serpae | Hyphessobrycon eques | no record | | https://www.fishbase.se/summary/Hyphessobrycon-eques.html | lives near the surface among plant stems (not air-breathing) |
| bleedingheart | Hyphessobrycon erythrostigma | no record | | https://www.fishbase.se/summary/Hyphessobrycon-erythrostigma.html | |
| blackneon | Hyphessobrycon herbertaxelrodi | no record | | https://www.fishbase.se/summary/Hyphessobrycon-herbertaxelrodi.html | |
| congotetra | Phenacogrammus interruptus | no record | | https://www.fishbase.se/summary/Phenacogrammus-interruptus.html | |
| denison | Sahyadria denisonii | no record | | https://www.fishbase.se/summary/Sahyadria-denisonii.html | |
| agassizii | Apistogramma agassizii | no record | | https://www.fishbase.se/summary/Apistogramma-agassizii.html | |
| jackdempsey | Rocio octofasciata | no record | | https://www.fishbase.se/summary/Rocio-octofasciata.html | |
| frontosa | Cyphotilapia frontosa | no record | | https://www.fishbase.se/summary/Cyphotilapia-frontosa.html | |
| snowflakemoray | Echidna nebulosa | no record | marine | https://www.fishbase.se/summary/Echidna-nebulosa.html | |
| bluedamsel | Chrysiptera cyanea | no record | marine | https://www.fishbase.se/summary/Chrysiptera-cyanea.html | |

Not opened, treated as no by the round 1 rule (marine reef fish have no air-breathing organ; general knowledge): domino, flamehawk, copperband,
nasotang, powderbluetang, boxfish, bicolorblenny. Comet = goldfish (round 1: surface skimming in bad water, not air-breathing). The land
animals on the roster (geckos, tarantulas, frogs out of water ...) are out of scope.

## 2. Air-breathers that never acted

| id | mover | status after this round | rate used | basis |
|---|---|---|---|---|
| pleco | cling sim | trip added (`?bhgulp`) | 2 / h, x1.5 in a dark tank | da Cruz et al. 2013, Fish Physiol Biochem 39:243 (*Pterygoplichthys anisitsi*, PMID 22825808), abstract opened 2026-12-18 via Europe PMC (https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1007/s10695-012-9695-0&resultType=core&format=json; Springer page blocked by a login redirect): "In normoxia, this species exhibited high activity at night and AB behavior (2-5 AB h(-1))". No temperature given. The abstract says activity is high at night; that the breaths come mostly at night is our inference, so the x1.5 night factor is judgement. Raised from 1 / h. |
| bristlenose | cling sim, or behavior crawler under `?bh` | trip added (`?bhgulp`), works under both | 1.5 / h, x1.5 dark | genus inference (round 1, probable yes); estimate |
| oto | cling sim (behavior crawler under `?bh`) | trip added (`?bhgulp`) | 2 / h | FishBase genus "Facultative air-breathing"; estimate |
| adf | crawl sim | **already did it** (crawlPace `tripS` 1080 s, about 3.3 / h, R93) | unchanged | |
| axolotl, firenewt | none (placed, do not move) | nothing to animate yet | reference rows only | |
| paradisefish | swim sim | GULP row marked `trial` (acts only with `?bhgulp`) | 12 / h, slow rise | FishBase "Obligate"; rate = Burggren 1979's three-spot gourami figure (abstract opened; a family proxy, not measured on Macropodus) |

Every rate except the cory's is an estimate or a proxy (Nathan accepted labelled estimates for this animation pace on 2026-11-27).

## 3. The behaviour (`src/render/clingGulp.ts`)

Viewer-side overlay in `render/cling.ts`: the cling sim (or behavior crawler) keeps running underneath; now and then the fish lets go, dashes up
a column checked clear of rock, plants and glass, puts its snout through the surface, holds 0.25-0.55 s and sinks back (1.6x slower than the
rise) to wherever its sim has it by then, levelling out on the way down. Up to 5 body lengths a second, capped at about 14 in/s. Pitch 70 deg like
the cory dart, less for a fish nearly as long as the water is deep (the 15 in common pleco in a 16 in tank tilts about 63 deg). If no clear
column is found it tries again in 15-45 s. Works with the behaviorLive gate: it sits after whichever sim owns the fish. Dev hooks (only with
`?bhgulp`): `window.__clingGulpNow = true` sends every clinger up; `__swimSim.gulp(id)` sends a swim-sim fish up. Review tank:
`?scene=gulp1&bhgulp` (pleco, bristlenose, 2 otos, paradise fish, bronze cory; never saved).

Tests: `test/r145-clingGulp.test.ts` (trial gate, forced trip from open floor and near glass: snout through surface, body clear, hands back
to the sim pose; long-fish tilt; about the right rate on its own over 4 hours). `test/swimGulp.test.ts` unchanged and passing.

## 4. Seen on screen (dev server, 2026-12-18; `research/screens/R145/round2/`)

0 no flag, forced: nothing moves (default unchanged). 1-3 with `?bhgulp`: bristlenose leaves the floor nose-up, snout at the surface; otos rise.
4-7 after the long-fish fix: pleco tilts up about 63 deg, snouts at the surface, otos and paradise fish at the surface, pleco back on its spot.
7 shows the first version landing tail-first; 8 is after the fix (levels out on the way down). Note: the preview pane only advanced frames
while screenshots were taken, so the frames are not evenly timed.

## Not verified

- Cruz 2013 and Burggren 1979: abstracts opened (2026-12-18), full texts not read (paywalled). The paradise fish rate is a family proxy.
- No sourced day/night pattern for the breaths: Cruz reports high night-time activity only; every night factor is judgement.
- Clingers on glass were covered by the unit test only (near-glass start), not seen on screen. The behavior-crawler path (`?bh&bhgulp`) was not seen on screen.
- Kuhli on the new behavior system (body `und`) has no air drive there yet: under `?bh` it would not gulp (it does on the default sim). Follow-up for the behavior lane.
