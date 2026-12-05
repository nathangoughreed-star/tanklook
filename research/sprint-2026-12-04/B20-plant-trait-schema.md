# B-20: unified plant trait table: schema, consumer map, draft data, disagreement report

Lane PT1 (R308, BACKLOG B-20), 2026-12-05, base commit `06c2dc354`. **Research and schema stage only** (Nathan: "Begin research and schema design for the unified plant trait table. Do not migrate the live consumers yet."). Nothing under `src/` or `test/` changed. No build, vitest, browser or benchmark was run. The only scripts were light node and python scripts over data files and fetched HTML.

Deliverables:
- this document;
- `research/plants/trait-table-draft.json`: 24 rows, per-field sources;
- `research/plants/disagreements-216.json`: every disagreeing cell, its cause and which side the sources back;
- `research/plants/pt1-scripts/`: fetch, parse, compare and build scripts, plus the parsed page data.

## 0. Short version

1. **The schema** (section 2) is one row per library aquatic plant, and every field carries its sources or a null with a reason. **PAR numbers are null for all 24 plants**: no page read gives PAR, only light words. The current estimates are kept under `proposed`, so migration has a value to start from, but they are labelled as estimates.
2. **The 216 of 792 disagreements reproduce exactly** (L5's settings, section 5). By cause:
   - root tabs, 64 cells;
   - algae without CO2, 53;
   - too dim, 40;
   - too bright, 38;
   - liquid ferts, 11;
   - marimo bright-light harm, 6;
   - care rules, 4.

   Which side the sources back: **live 70, gate 65, neither 49** (the algae state should be a caution, not a hide), and **inconclusive 32** (light-floor words with no PAR).
3. **Root-tab column (L5 H2): re-sourced. `needed` is not supported for any plant.** No page read says a plant declines without tabs; every page says substrate feeding *helps*. The proposal is `helps`, with a large gain for sword, 'Ozelot' and tiger lotus and a small gain for the rest. This alone settles 64 of the 216 cells for the live side.
4. **The three data defects are confirmed:**
   - hornwort's 82 °F limit is wrong (tolerance 39-86 °F, optimum 50-86 °F; Aquarium Co-Op 50-85 °F);
   - anacharis is sensitive to liquid carbon (Seachem, twice), and both tables miss it;
   - vallisneria under liquid carbon should be a caution, not "harmed" (Seachem lab test: only large doses, temporary).
5. **New finding: the "Carpet patch" is Monte Carlo** (Nathan 2026-10-14, recorded in `src/art/plants.ts:407`), but both tables carry HC 'Cuba' requirements (CO2 required, high light, difficulty 3). The sources rate Monte Carlo as medium light, CO2 helping a lot, and medium difficulty. This needs Nathan's confirmation before migration (section 3).
6. **Growth class**: the art and nitrogen tables disagree on 7 plants (as L5 found). Flowgrow sides with art on 6 of them and with nitrogen on 1 (Ludwigia). On 3 more (crypt, sword, 'Ozelot') it differs from both tables. So adopting Flowgrow changes 10 plants' class in at least one table (section 6).
7. **Temperature and chemistry** reproduce the B-20 acceptance numbers. At 86 °F exactly five plants fall outside tolerance (Bucephalandra, marimo, Ludwigia, carpet, dwarf hairgrass). Hornwort is not flagged at 82 °F.
8. **Proposed migration order** (section 8):
   1. land the table and an adapter;
   2. `plantFit` reads it, behind the gate;
   3. the live verdicts become views of the same function (`outcomeOf`, `whyNot`, `fits`), with one before/after table for Nathan;
   4. the summary and needs readers;
   5. growth class (nitrogen, art);
   6. depth and difficulty;
   7. retire `NEEDS` / `MIN_PAR` (plant rows only) and the duplicates.

   Every step has an expected-output comparison.

## 1. What was read, and how

**Code:** `src/scene/lightneeds.ts`, `plantfit.ts`, `lightcheck.ts`, `nitrogen.ts` (plant parts), `growtime.ts` (`speedOf`), `src/art/plants.ts` (`grow.speed`), `src/data/plantCare.ts`, `substrateTraits.ts` (`PLANT_DEPTH`), and every importer of these, found by grep (section 7). **Docs:** L5 (all), challenge A claims 3-4, BACKLOG B-13 / B-20 / B-23, `research/plant-response-matrix.md` sections 6-7, and `research/sourcing/pg1` and `cl1` (URL lists).

**Pages opened by this lane** (fetched with `curl`, parsed with `research/plants/pt1-scripts/*.py`; I read the parsed text myself, with no subagents):

| Source | Pages | Weight |
|---|---|---|
| Flowgrow aquatic plant database (`flowgrow.de/db/aquaticplants/<slug>`) | 26: all 24 plants, plus HC 'Cuba' and a second Alternanthera form | hobby grower database; primary for light words and temperature, pH and KH ranges |
| Aquasabi product pages (`aquasabi.de/<slug>`) | 21 (20 plants plus Monte Carlo; hornwort, water lettuce, salvinia and sword not found) | seller. **Its botanical table is copied from Flowgrow** (it says "Source: Flowgrow"), so it is *not* an independent second source for temperature, pH or KH. Its own "Aquarium Plant Characteristics" box (difficulty, growth, light, CO2) and its prose are used. |
| Guidarium (`guidarium.com/plants/<slug>`) | 19 | editorial hobby site with templated profiles; **low weight**. Used as the independent second source for temperature and pH (it gives GH, not KH). |
| Seachem knowledge base and the Flourish Excel page | 3 | manufacturer; direct on liquid carbon |
| Aquarium Co-Op blog | root-tabs, hornwort-care, tiger-lotus-care, java-fern-care (vallisneria and sword returned stubs) | seller blog |
| Fishkeeping World | water-lettuce (others 403) | hobby site |
| NORA (NERC archive) abstract: "Photosynthetic inorganic carbon acquisition in 30 freshwater macrophytes" | 1 | peer-reviewed abstract |
| Pedersen et al. 2013, PMC3659369 | 1 | peer-reviewed review |

**Blocked:** Tropica answers automated requests with a bot check, so no Tropica page was read. I did not try to get around the check. The challenge brief listed Tropica, so the Tropica column is empty and stays a gap (section 10).

## 2. Schema (TypeScript sketch, for the doc only, not for `src/`)

```ts
/** One cited value. `status`:
 *  - sourced: two or more pages read agree, or a direct quote;
 *  - single-source: one page;
 *  - partial: the source covers a related species or part of the claim;
 *  - unsourced: `value` is null, `reason` says why, and `proposed` carries the code's current value for migration. */
type Status = 'sourced' | 'single-source' | 'partial' | 'unsourced' | 'not-applicable';
interface Cited<T> { value: T | null; status: Status; sources: string[]; note?: string; reason?: string; proposed?: T }

type Need3 = 'none' | 'helps' | 'needed';
type Gain = 'small' | 'large';
type Carbon = 'co2' | 'carbonate' | 'air';             // where its carbon comes from (floaters: air)
type Substrate = 'any' | 'fine' | 'tied' | 'floating' | 'loose';
type Sensitivity = 'none' | 'caution' | 'harmed';       // 'harmed' hides the plant; 'caution' only warns
type GrowthClass = 'slow' | 'medium' | 'fast' | 'float';

interface PlantTraits {
  id: string;                         // library key (src/scene/items.ts)
  label: string;
  species: string;                    // the species a generic key stands for (section 3)
  sourcesRead: string[];              // every URL any field rests on; acceptance: at least 2
  light: {
    words: Cited<Record<string, string | null>>;   // per source, e.g. { flowgrow: 'low to high', aquasabi: 'Low' }
    floorPar: Cited<number>;          // below: declines
    thrivePar: Cited<[number, number]>;
    algaeOverPar: Cited<number>;      // above, with no CO2: CAUTION about algae (not a hide)
    brightNote?: string;              // sourced wording for the bright end (fern burns at the very top, etc.)
  };
  co2: Cited<{ need: Need3; gain: Gain | null }>;
  carbon: Cited<Carbon>;
  liquidFerts: Cited<Need3>;
  liquidCarbon: Cited<Sensitivity>;
  root: Cited<{ need: Need3; gain: Gain | null }>;   // root tabs / aqua soil
  substrate: Cited<Substrate>;
  temperature: Cited<{ toleranceF: [number, number]; optimumF: [number, number] | null }>;
  pH: Cited<[number, number]>;
  kh: Cited<[number, number]>;        // dKH
  growthClass: Cited<GrowthClass>;    // ONE class, read by nitrogen.ts, art/plants.ts and growtime.ts
  rootingDepthIn: Cited<[number, number]>;  // [min, recommended], inches; replaces PLANT_DEPTH
  difficulty: Cited<1 | 2 | 3>;       // replaces PLANT_CARE.level
}
```

Rules the schema encodes, each from a source or a finding:
- `harm` disappears as a grab bag. Temperature becomes a range (L5 R4), liquid carbon a graded `Sensitivity`, and bright light a `brightNote` plus the algae caution. "Too bright" never produces a struggle on its own (L5 C3, challenge A claim 4a).
- Requirement and gain are separate (`need` + `gain`), as ChatGPT point 2 in `plant-response-matrix.md` asked.
- `root.need = 'needed'` is reserved for a plant whose sources say it declines without root feeding. No library plant qualifies today (section 4).
- Temperature and chemistry are **cautions** outside tolerance, never blocks (product rule; L5 2.5's self-challenge).
- Coral and land rows stay where they are for now. The table covers the 24 aquatic plants only, and `NEEDS` keeps its coral, succulent and land rows until a later lane (section 8, step 7).

## 3. What each generic library key stands for

Four keys are generic. The data needs one species to source against, and two of the choices change the answer:

| Key | Species sourced | Note |
|---|---|---|
| `carpet` | **Micranthemum 'Monte Carlo'** | `src/art/plants.ts:407`: "Monte Carlo stays the existing carpet: Nathan 2026-10-14". Yet `NEEDS.carpet` = high band, CO2 **required**, ferts required; `RESPONSE.carpet` floor 40; `PLANT_CARE.carpet` level 3. All three are HC 'Cuba' values (CL1's own note: "Monte Carlo is easier (closer to 2)"). Monte Carlo: Aquasabi light Medium, CO2 Yes (it also says Yes for floaters), difficulty Medium; Guidarium "Added CO2 helps", 68-82 °F; Flowgrow difficulty easy, KH 2-12, pH 5-7. **Needs Nathan to confirm Monte Carlo before the carpet row's CO2, floor and difficulty change.** The draft carries Monte Carlo, with HC under `urls.flowgrowAlt`. |
| `stem` | Hygrophila polysperma | matrix: "plain green stems (Hygrophila, Bacopa)". Bacopa has no page; Hygrophila is light "low to high", which is why the live 30 PAR floor loses (section 5). |
| `stemred` | Alternanthera reineckii | Rotala macrandra and Ludwigia 'Super Red' are lumped in. A. reineckii: CO2 helps a lot, not required (Aquasabi); R. macrandra needs CO2 (PG1). The current "CO2 needed" is right for macrandra only. L5 already suggested splitting this key (taste). |
| `salvinia` | Salvinia minima (matrix) | Only S. molesta pages exist on Flowgrow and Guidarium; its ranges stand in (status note). |

## 4. Draft data (`research/plants/trait-table-draft.json`)

**Coverage:**
- 24 of 24 plants have rows, each resting on **2 to 6 pages read** (`sourcesRead`).
- Over the 10 non-PAR fields (CO2, carbon, liquid carbon, root, substrate, temperature, pH, KH, growth, difficulty):
  - **3 rows are full** (vallisneria, hornwort, anacharis);
  - **21 are partial**;
  - **0 are unsourced**.
- The nulls are almost all `carbon` (no page says whether that species uses bicarbonate) and `liquidCarbon` (no page mentions it for that plant). There are also 2 KH nulls (sword: the Flowgrow page has no chemistry; Guidarium gives GH only).
- **PAR (floor, thrive, algae-over) is null for all 24**, with the current estimate under `proposed`.
- `liquidFerts` is not re-sourced in PT1 (PG1's values and URLs stand), except red root floaters, which is now sourced.
- `rootingDepthIn` is null for the 13 rooted plants (no page read gives a depth); `PLANT_DEPTH` is under `proposed`.

The grid below has temperatures in °F. In the CO2 and root columns, "helps (L)" means helps with a large gain and "helps (s)" a small gain.

| Plant | Tolerance °F | Optimum °F | pH | KH | Growth | Root feeding | CO2 | Liquid carbon | Substrate | Diff. |
|---|---|---|---|---|---|---|---|---|---|---|
| anubias | 54-86 | 72-79 | 5-8 | 0-21 | slow | none | helps (s) | — | tied | 1 |
| fern | 39-86 | 68-82 | 5-8 | 0-14 | slow | none | helps (s) | — | tied | 1 |
| buce | 68-79 | 68-79 | 5-7 | 0-10 | slow | none | helps (s) | — | tied | 1 |
| moss | 54-93 | 68-86 | 5-8 | 0-21 | medium | none | helps (s) | — | tied | 1 |
| marimo | 39-82 | 59-75 | 6-8.5 | 2-18 | slow | none | none | none | loose | 1 |
| crypt | 59-86 | 72-79 | 5-8 | 1-18 | medium | helps (s) | helps (s) | — | any | 1 |
| balansae | 46-86 | 68-79 | 6-9 | 5-21 | medium | helps (s) | helps (s) | — | any | 1 |
| sword | 64-86 | 72-79 | 6-7.5 | — | fast | **helps (L)** | helps (s) | — | any | 1 |
| ozelot | 59-86 | 68-82 | 5-7 | 0-21 | fast | **helps (L)** | helps (s) | — | any | 1 |
| grass (vallisneria) | 41-86 | 68-82 | 6-8 | 2-21 | fast | helps (s) | helps (s) | **caution** | any | 1 |
| sagittaria | 39-86 | 64-82 | 5-9 | 2-30 | fast | helps (s) | helps (s) | — | any | 1 |
| lotus | 59-86 | 72-82 | 5-8 | 2-14 | fast | **helps (L)** | helps (s) | — | any | 1 |
| hornwort | 39-86 | **50-86** | 6-9 | 5-24 | fast | none | none | caution (1 source) | floating | 1 |
| anacharis | 39-86 | 68-75 | 5-9 | 2-20 | fast | none | helps (s) | **caution** | any | 1 |
| stem | 39-95 | 72-82 | 5-8 | 2-21 | fast | helps (s) | helps (s) | — | any | 1 |
| ludwigia | 39-82 | 72-79 | 5-7.5 | 2-15 | fast | helps (s) | helps (s) | — | any | 1 |
| rotala | 39-90 | 72-82 | 4.5-8 | 0-21 | fast | helps (s) | helps (s) | — | any | 1 |
| stemred | 39-86 | 63-77 | 5-7 | 0-14 | medium | helps (s) | **helps (L)** | — | any | 2 |
| carpet (Monte Carlo) | 68-82 | — | 5-7 | 2-12 | medium | helps (s) | **helps (L)** | — | fine | 3 (HC; MC ≈ 2) |
| hairgrass | 39-81 | 68-77 | 5-7.5 | 0-14 | medium | helps (s) | helps (s) | — | fine | 2 |
| redroot | 64-86 | 75-82 | 5-8 | 0-14 | float | none | none | — | floating | 1 |
| salvinia | 50-90 | 75-82 | 5-8 | 0-21 | float | none | none | — | floating | 1 |
| frogbit | 39-95 | 68-81 | 5-8 | 0-14 | float | none | none | — | floating | 1 |
| lettuce | 59-95 | 72-86 | 5-8 | 0-14 | float | none | none | — | floating | 1 |

Notes on the data:
- **Temperature and pH ranges come from Flowgrow; Guidarium is the independent check.** Sword and carpet come from Guidarium alone (Flowgrow has no range for them). Water lettuce's second source is Fishkeeping World (72-86 °F best), and hornwort's is Aquarium Co-Op (50-85 °F).
- **KH has one source** for every plant (Flowgrow; the Aquasabi copy does not count).
- **Root column, re-sourced (L5 H2).** The verbatim quotes are in each row's `root.note`. Examples:
  - Sagittaria: "A substrate rich in nutrients **or** water with a high concentration of nitrate, phosphate, potassium, iron..." (Flowgrow and Aquasabi);
  - Balansae: "nutrients via the water **or** the substrate";
  - 'Ozelot': substrate fertilisation "doesn't seem to be absolutely necessary" (Aquasabi staff answer);
  - Aquarium Co-Op: crypts, swords, bulbs, carpets and runner plants "will greatly benefit from root tabs".

  H2 predicted `needed` for sword, ozelot and lotus. The pages say only "very beneficial" and "high demand", so the draft gives `helps` with a **large** gain, which shows as "grows slower and plainer without tabs". That matches ChatGPT point 3 (fish waste feeds root feeders in an established tank).
- **Red root floaters' liquid ferts `needed` is now sourced**: Flowgrow says it "needs ample macro- and micronutrients for healthy growth".
- **Carbon:** Egeria (NORA abstract) is sourced. Hornwort's bicarbonate use appears only in a search-result summary (partial). For vallisneria, the abstract names V. spinulosa, not V. spiralis (partial). Mosses and ferns are `co2` (Pedersen: no bicarbonate use).

## 5. Disagreement report: the 216 cells

**Method** (reproduces L5 2.3 exactly; `pt1-scripts/cmp3.mjs` on copies of `lightneeds.ts` and `plantfit.ts`):
- 24 plants × PAR 10/15/20/25/30/40/50/65/80/100/150 × care levels;
- low = nothing added; ferts = liquid ferts plus root tabs; CO2 = the same plus injection;
- substrate sand;
- live = `fits` (`NEEDS` / `MIN_PAR`), gate = `gateFits(plantFit)` (`RESPONSE`).

Every cell, with its cause and verdict, is in `research/plants/disagreements-216.json`.

| Cause | Cells | Plants | Who the sources back | Why |
|---|---|---|---|---|
| **Root tabs**: the gate says "struggles, needs root tabs" at low-tech; live says it fits | 64 | crypt 9, balansae 9, sword 8, ozelot 8, vallisneria 8, sagittaria 8, lotus 7, hairgrass 7 | **live (64)** | No page says any of them declines without tabs (section 4). Fits, with a "slower and plainer" note for sword, ozelot and lotus. |
| **Algae without CO2**: the gate hides the plant as "algae"; live says it fits | 53 | anubias 6, fern 6, buce 6, stem 6, moss 4, marimo 4, ludwigia 4, rotala 4, hairgrass 3, crypt / balansae / sword / ozelot / sagittaria 2 each | **neither (49)**, live (4, marimo) | Algae on slow leaves under strong light is real (Flowgrow anubias: spot algae, cut by phosphate, iron or shade), but no page gives a PAR and it is a reason to warn, not to hide. Marimo is itself an alga, light "low to high". |
| **Too dim**: live says "needs N+ PAR"; the gate says plainer | 40 | stem 9, ludwigia 9, rotala 6, hairgrass 4, sword / ozelot / vallisneria / sagittaria / lotus / carpet 2 each | gate 13, live 2, **inconclusive 25** | Gate: stem (Hygrophila "low to high", Aquasabi "Low"), sagittaria ("low to high", "Low"), carpet (Monte Carlo "Medium" at 40 PAR). Live: vallisneria at 10 PAR ("medium to high"). The rest are words only, with no PAR. |
| **Too bright**: live says "too bright" with CO2 (or at 100-150 PAR); the gate says plainer | 38 | hornwort 6, anacharis 6, vallisneria 4, ten others 2 each, stem 1, ludwigia 1 | **gate (38)** | Flowgrow "low to high" or "medium to high" for every one; no page says they struggle in strong light. Keep a caution for Java fern at the very top (Aquarium Co-Op: "you can actually burn or melt it"). |
| **Liquid ferts**: red root floaters at low-tech; the gate says struggles | 11 | redroot 11 | **gate (11)** | Flowgrow: "needs ample macro- and micronutrients for healthy growth"; Aquasabi: "nutrient-rich water provided". |
| **Marimo harmed over 50 PAR** | 6 | marimo | **inconclusive** | Flowgrow "low to high"; "browns in strong light" rests on CL1's Wikipedia and Petco pages, not re-opened. Make it a caution, not "harmed". |
| **Care rule**: live says "needs regular ferts" or "needs CO2" | 4 | rotala 3, carpet 1 | gate 3, inconclusive 1 | Rotala rotundifolia: easy, CO2 No, inert substrate fine. Carpet depends on the Monte Carlo / HC decision. |
| **Total** | **216** | | **live 70, gate 65, neither 49, inconclusive 32** | |

**Top disagreements, by user impact:**
1. **Root tabs at low-tech (64 cells).** If the gate were switched on today, it would hide the classic beginner plants (crypt, vallisneria, sagittaria, sword) from a low-tech tank. The sources do not support that. Fix: `root` becomes `helps`.
2. **The algae state hides 9 shade and stem plants at 50-80 PAR without CO2 (53 cells).** Fix: algae becomes a caution state that still fits. Its PAR stays an estimate.
3. **"Too bright" as a struggle (38 cells, plus the `settle` path in B-23).** The sources back the gate. Fix: bright light is never a struggle on its own.
4. **Live floors for stems (stem, ludwigia, rotala: 24 cells).** Hygrophila's 30 PAR floor is wrong per the sources. Ludwigia and rotala are inconclusive until someone has PAR data.

## 6. Data defects: confirmed or refuted

| Defect | Verdict | Evidence (read by PT1) |
|---|---|---|
| Hornwort `harm.warmF: 82` (`lightneeds.ts:195`) | **CONFIRMED wrong** | Flowgrow: tolerance 4-30 °C = **39-86 °F**, optimum 10-30 °C = **50-86 °F**. Aquarium Co-Op: "around 50-85°F (10-30°C)". Guidarium 50-86 °F. Proposal: no harm flag; outside 39-86 °F is a caution. |
| Anacharis has no liquid-carbon flag (`lightneeds.ts:196`) | **CONFIRMED missing** | Seachem FAQ 115000426133 and the Flourish Excel page: "Anacharis is a particularly sensitive species... It is also sensitive to Flourish Excel™... every other day rather than daily." Proposal: `liquidCarbon: 'caution'` (dose every other day), not a hide. |
| Vallisneria `liquidCarbon: true` → "harmed" (`lightneeds.ts:192`) | **CONFIRMED overstated** | Seachem FAQ 115000426233 (a lab experiment): only large doses melt leaves, "damage is temporary", "Vals normally tolerate the regular maintenance dose", not affected by the daily dose. Proposal: `'caution'`. |
| Hornwort liquid-carbon harm | weak, kept as a caution | Aquarium Co-Op only (sheds needles with "certain chemicals like liquid carbon"). Seachem is silent. |
| Anacharis `warmF: 78` | **partly supported** | Flowgrow optimum 68-75 °F, tolerance to 86 °F; Seachem: "sensitive to high temperature"; Guidarium to 82 °F. Proposal: tolerance 39-86, optimum 68-75; caution above the optimum. |
| Marimo `warmF: 77`, `brightPar: 50` | warm **supported**, bright **inconclusive** | Flowgrow optimum 59-75 °F, tolerance to 82 °F; Guidarium to 77 °F. Light "low to high" (Flowgrow). |
| Anacharis `MIN_PAR` 0 vs `RESPONSE` floor 10 | the gate is closer | Flowgrow, Aquasabi and Guidarium: light medium or moderate. |
| Growth class: art vs nitrogen | **7 of 24 disagree; Flowgrow changes 10** | Flowgrow growth word against the art (`grow.speed`) and nitrogen (`PLANTS`) classes. The 7 split plants:<br>• sagittaria fast (art fast, nitrogen slow)<br>• lotus fast (fast / slow)<br>• vallisneria fast (fast / medium)<br>• balansae medium (medium / slow)<br>• moss medium (medium / slow)<br>• ludwigia fast (medium / fast)<br>• stemred medium (medium / fast)<br>Flowgrow backs art on 6 of the 7 and nitrogen on 1 (ludwigia). Where both tables agree but Flowgrow differs: crypt medium (both slow); sword and 'Ozelot' fast (both medium). Aquasabi agrees with Flowgrow except on moss (slow). |
| "Carpet patch" requirements | **NEW: wrong species** | Section 3: HC values on the Monte Carlo item. |
| `stemred` CO2 `needed` | **NEW: not supported for A. reineckii** | Aquasabi: grows best with CO2 (helps, large gain); right only for R. macrandra. |
| `RESPONSE.root: 'needed'` for 8 plants | **refuted** (L5 H2) | Section 4. |

## 7. Consumer map: every reader, and what the unified table replaces

Line numbers are at `06c2dc354`.

| Field today | Defined | Read by (file:line) | Unified field |
|---|---|---|---|
| `NEEDS[v].band` / `.par` (via `parRange`) | `lightneeds.ts:65` | `plantfit.ts` `whyNot` / `outcomeOf` / `fitCaption`; `lightcheck.ts:48` (`lightOfItem`), `:96-114` (`tankSummary`); `demand/engine.ts:62-66` (`plantDifficulty`, derived from the band), `:76` (`comfortPar`), `:177-207`; `ui/stockSummary.ts:201`; `shell/logic/plantcards.ts:54` (Low / Medium / High light label), `:108`; `shell/logic/plantNeeds.ts:89-106`; `scene/kitlight.ts:107`; `demand/swaps.ts:47-51`; `data/provenance.ts:18` | `light.thrivePar`, plus a derived band label |
| `NEEDS[v].co2` / `.ferts` (Demand) | `lightneeds.ts:65` | `plantfit.ts` (`whyNot`, `outcomeOf`); `lightcheck.ts:107` (summary care line); `scene/tech.ts:237-238` (needed feed); `scene/setupNeeds.ts:91`; `demand/needs.ts:84`; `scene/gearFit.ts:11`; `scene/scapes.ts:205`; `shell/logic/plantNeeds.ts:94-95`; `demand/engine.ts:66` | `co2.need` / `co2.gain`, `liquidFerts` |
| `NEEDS[v].note` ('floater', 'succulent') | `lightneeds.ts` | `demand/swaps.ts:25`; `scene/kitlight.ts:107` | `substrate === 'floating'`; succulents stay in `NEEDS` |
| `MIN_PAR` / `minPar()` | `lightneeds.ts:126, 133` | `plantfit.ts` `outcomeOf`; `demand/needs.ts:45, 155` (`parWanted`); `scene/setupNeeds.ts:60-61` (PAR target, names); `scene/scapes.ts:203` | `light.floorPar` |
| `lightVerdict` | `lightneeds.ts:150` | no external reader found (grep) | retire |
| `RESPONSE` (all fields) | `lightneeds.ts:182` | `plantfit.ts` `plantFit`, `fitItems` (gate path); `ui/logic/plantGate.ts:71`; `scene/items.ts:1485` | the whole row |
| `whyNot` / `fits` | `plantfit.ts` | `ui/logic/plantGate.ts:43`; `scene/kitlight.ts:106, 137-138`; `shell/logic/plantNeeds.ts:215`; `fitItems` (`items.ts:1485`, `defaults.ts:3`) | a view of one evaluation |
| `outcomeOf` | `plantfit.ts` | `lightcheck.ts:52` (feeds `itemLights`, `struggleOf`, `finish.ts:79` `settle`); `demand/engine.ts:203`; `ui/stockSummary.ts:201`; `shell/logic/plantNeeds.ts:91-92, 215` | a view of one evaluation |
| `SWAP` / `GATE_SAFE` | `plantfit.ts` | `fitItems`; `shell/logic/plantNeeds.ts:10` | stays (a placement table, not traits); its candidates are re-checked by the new function |
| `PLANTS` class + `ROOT_FEEDERS` | `nitrogen.ts:95, 104` | `plantUptake` (`nitrogen.ts:121-134`) | `growthClass`; `root.need !== 'none'` |
| `PLANT3D[].grow.speed` (via `speedOf`) | `art/plants.ts` | `growtime.ts:23-24` → `growRate` (`propagate.ts`, `demand/engine.ts:18`), `patch.ts:28`, `demand/atplantingView.ts:31`, `shell/logic/plantcards.ts:107` | `growthClass` (aquatic plants; land plants keep `PLANT3D`) |
| `PLANT_DEPTH` | `data/substrateTraits.ts:32` | `scene/substrateCheck.ts:49`; `shell/logic/noteFixes.ts:86, 100, 125` | `rootingDepthIn` |
| `PLANT_CARE` | `data/plantCare.ts:7` | `demand/experience.ts:96`; `shell/logic/plantcards.ts:55, 111`; `shell/logic/corals.ts:7` (the name only) | `difficulty` |
| `harm.warmF` and the dead `tempF` input | `RESPONSE`, `plantfit.ts` | `plantFit` only (`fitInputs` never sets `tempF`: L5 2.5) | `temperature` + the tank target (`tech.ts:564`) |
| `substrateOf` | `plantfit.ts` | `fitInputs`; `ui/logic/plantGate.ts:6` | unchanged here: B-13 owns it |

## 8. Migration order, with the expected-output comparison each step needs

The principle (ChatGPT, via BACKLOG B-20): **migrate one consumer at a time, and diff its output before and after, before any old table is retired.** Each step is one queue entry with its own test.

| Step | Consumer | Change | Expected-output comparison (the gate for this step) |
|---|---|---|---|
| 0 | none | Land `src/data/plantTraits.ts` (generated from the reviewed JSON) and an **adapter** that rebuilds `NEEDS`-shaped and `RESPONSE`-shaped objects from it. Nothing reads it yet. | Test: the adapter's output equals today's `NEEDS` plant rows and `RESPONSE` field by field **except** the listed corrections (section 6). The diff list *is* the review artefact. Test: every library aquatic plant has a row with at least 2 `sourcesRead`. |
| 1 | `plantFit` (gate, off by default) | Reads the table: `root` helps, algae is a caution, harm becomes cautions, temperature and pH/KH cautions (with `tempF` wired). | Rerun the 792-cell script. Expected: the 64 root cells and 53 algae cells flip to fit; the B-20 temperature acceptance numbers (section 9). No user-visible change (the gate is off). |
| 2 | `outcomeOf`, `whyNot`, `fits` | Become views of the step-1 function. The live and gate paths now share one evaluation. | **Nathan's before/after table**: every plant at 25 / 40 / 65 PAR × 3 care levels, old state against new. Expected: advice and gate disagree in **0 of 792 cells** by construction; "too bright" never yields `struggle`. Script: the H1 count of shade plants turned artificial by `settle` (B-23 stage 1) falls to 0. |
| 3 | `lightcheck.tankSummary`, `setupNeeds`, `demand/needs`, `scapes`, `kitlight`, `gearFit`, `tech.needFeed`, `stockSummary`, `plantNeeds`, `plantcards` (light label) | Read `co2.need`, `floorPar` and the derived band through the adapter. | Golden snapshot of each consumer's output over the recorded starters and example tanks, before and after. Every changed line is explained by a section 6 correction (carpet and stemred CO2, rotala ferts, stem floor). |
| 4 | `nitrogen.plantUptake`, `growtime.speedOf` (aquatic only), `patch.tierScale`, `atplantingView`, `plantcards` growth row | Read `growthClass` (10 plants change class in at least one table). | Before/after `ammoniaPercent` and `loadPercent` per example tank (coordinate with L2, which owns nitrogen; L5 R6 / H4). Time-slider snapshots for the 10 changed plants. **Expected to move stocking numbers: needs Nathan's look.** |
| 5 | `substrateCheck`, `noteFixes` (depth); `experience`, `plantcards` (difficulty) | Read `rootingDepthIn` and `difficulty`. | Equal output today: the values are carried over unchanged (`proposed`). Only carpet difficulty changes, and only if Monte Carlo is confirmed. |
| 6 | `fitItems` | One function for both paths (the `gate` callback disappears). | Generated-scape diff over a 20-seed sample per style: count of swaps and artificial plants, before and after. |
| 7 | retire | Delete the `NEEDS` plant rows (coral, succulent and land rows stay), `MIN_PAR`, `RESPONSE`, `ROOT_FEEDERS`, `PLANTS` classes, `PLANT_DEPTH` and the `PLANT_CARE` aquatic rows; remove `lightVerdict` (no readers). | All earlier comparison tests still green; grep shows no reader of the retired names. |

**Before step 0** the JSON needs:
- Nathan's answer on the carpet species (section 3);
- a decision on whether `proposed` PAR estimates may ship labelled as estimates (they are the only numbers available);
- the B-13 substrate mapping landed (step 1 reads `substrateOf`).

## 9. Temperature and chemistry checks on the draft (B-20 acceptance)

Outer tolerance only, as L5 2.5 recommended. Computed by `build.mjs` on the draft rows:
- **86 °F (discus top): exactly 5 plants are outside tolerance**: Bucephalandra (79), marimo (82), Ludwigia (82), carpet (82, Monte Carlo per Guidarium; HC is also 82), dwarf hairgrass (81). This matches L5's five, with carpet standing for HC.
- **82 °F: hornwort is not flagged.** Bucephalandra and hairgrass are.
- **61 °F (axolotl): 4 plants**: Bucephalandra (68), sword (64), carpet (68), red root floaters (64).
- **pH 8: 7 plants have a maximum below 8**: Bucephalandra, sword (Guidarium 7.5), 'Ozelot', Ludwigia, stemred, carpet, hairgrass.
- **pH 5.5: 5 plants have a minimum above 5.5**: marimo, balansae, sword, vallisneria, hornwort.

## 10. What was NOT verified

- **No PAR value for any plant.** All floor, thrive and algae-over numbers remain estimates (`proposed`).
- **Tropica was not read** (bot check), and Fishkeeping World mostly returned 403. The task listed Tropica as a source.
- **KH has one source** (Flowgrow) for every plant.
- **Guidarium is low weight.** It reads as templated; it is used as the second temperature and pH source only because nothing better was reachable.
- Aquasabi prose sometimes repeats Flowgrow text word for word (balansae, sagittaria, HC). Those quotes count once, not twice.
- **Bicarbonate use** is sourced for Egeria only; hornwort rests on a search-result summary and vallisneria on a related species.
- `liquidFerts` was not re-sourced (PG1 stands), except red root floaters. Liquid-carbon sensitivity is unmentioned for 20 plants (null, proposed `none`).
- Rooting depth is not sourced (null, `PLANT_DEPTH` carried).
- Difficulty keeps CL1's levels; the words read here are recorded but not reconciled.
- Salvinia is sourced from S. molesta pages, standing in for S. minima.
- No code ran beyond the comparison script on copies of two pure modules. None of the migration steps' comparisons were run (that is the migration lane's work).

## 11. Raw data and reproduction

- `research/plants/trait-table-draft.json`: the draft. Every field has `status` and `sources`; `extras.current` holds today's values from all eight tables.
- `research/plants/disagreements-216.json`: all 216 cells, with live reason, gate state and reasons, cause, `sourcesBack` and `why`.
- `research/plants/pt1-scripts/data/{fg,aq,gd}_parsed.json`: the parsed Flowgrow, Aquasabi and Guidarium pages (light, temperature, pH, KH, growth, difficulty, description text). **The raw HTML (about 32 MB) is not committed.**
- Reproduce:
  1. `bash fetch_fg.sh`, `bash fetch_aq.sh`, plus a Guidarium curl loop over the `gd` slugs in `build.mjs` `SP`;
  2. `python3 -I parse_fg.py`, `parse_aq.py`, `parse_gd.py`;
  3. copy `src/scene/lightneeds.ts` and `plantfit.ts` into `mod/`, rewriting plantfit's import to `./lightneeds.ts`;
  4. `node cmp3.mjs`, then `node build.mjs`, then `node verdicts.mjs`.

  The scripts hardcode the scratch and worktree paths at the top.
