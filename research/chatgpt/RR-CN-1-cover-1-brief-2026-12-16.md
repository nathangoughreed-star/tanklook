# RR-CN-1-cover-1: research brief, the Cover family (11 lines)

Request id: `RR-CN-1-cover-1`. Type: research. Route: SWP exchange (PR #3). Do not answer in an issue. Prepared 2026-12-16 by chat QA40 for Coordinator 43; Nathan approved continuing care-needs research one family at a time (12-16).
Program: care needs / System Evaluation (R373). One family only; the other families of RR-CN-1 are not part of this request. The Water family (RR-CN-1-water-1) is answered; its table and what was built from it are in `research/chatgpt/QA40-care-needs-water-table-2026-12-15.md`.

The deliverable format and colour rule are in `research/chatgpt/QA40-care-needs-research-package-2026-12-13.md` and `research/programs/requests/RR-CN-1.md`. They apply unchanged, with the additions below, which come from what the Water answer needed.

## Why Cover next
It is the smallest family that is not all tips (11 lines). Cover already has a partial rule in the app: a species can carry `cover: 'plants' | 'cave'` and a guard distance, so a tank's own contents can test some of these claims.

## The eleven lines
"Stored" is what the app has today (`src/data/care.ts`), to confirm or correct. Temperatures are stored in C. Give both units.

| # | id | Species | Severity | Line shown today | Stored cover rule |
|---|---|---|---|---|---|
| 1 | bleedingheart | Hyphessobrycon erythrostigma | S1 | wants wood roots, floating plants and an open middle over a dark sandy floor; slow flow and subdued light suit it | none; nip: true, group 6 |
| 2 | blackneon | Hyphessobrycon herbertaxelrodi | S1 | wants wood, leaf litter and dense planting with a sandy floor; slow to moderate flow and subdued light suit it | none; group 6 |
| 3 | agassizii | Apistogramma agassizii | S2 | needs a cave for each female with openings that do not face each other, plus wood or leaf litter and dim light; without caves the harem fights | cover 'cave', guard 900 |
| 4 | serpae | Hyphessobrycon eques | S1 | wants wood roots, edge planting and an open middle; subdued light and slow flow suit it | none; nip: true, group 6 |
| 5 | scarletbadis | Dario dario | S2 | needs dense planting, wood and leaf litter, so each male can hold a territory and the shy fish can hide | cover 'plants' |
| 6 | bumblebeegoby | Brachygobius doriae | S2 | needs 2-3 hides per fish (caves, tubes, rocks, wood) and broken sight lines, because males are territorial | none; group 6 |
| 7 | greenspotpuffer | Dichotomyctere nigroviridis | S1 | wants dense planting, roots and wood to break sight lines; soft plants may be chewed | none; solo, nip |
| 8 | paradisefish | Macropodus opercularis | S1 | wants driftwood, shady spots and floating plants; males build a bubble nest at the surface | none |
| 9 | orchiddottyback | Pseudochromis fridmani | S1 | needs caves and overhangs in the rockwork to claim | none; solo |
| 10 | snowflakemoray | Echidna nebulosa | S2 | needs solid rock caves it can back into, firmly supported so they cannot collapse on it | none; solo |
| 11 | tailspotblenny | Ecsenius stigmatura | S1 | needs holes and crevices in the rockwork to retreat to; fights other blennies of a similar shape | none; solo |

Notes for the writer: lines 9-11 are marine. Line 6 (Brachygobius) has an identification problem in the hobby (several look-alike species); say which species a source actually describes. Line 7: the puffer is currently not offered as a fit at all (it needs brackish water, which the app cannot model), so only the wording matters there.

## What to answer, per line
1. **Verdict:** RULE or TIP, per claim (a line that mixes claims may be split: cover items, flow, light, floor).
2. **For a RULE:** the parameter, a numeric requirement (caves or hides per animal, plant coverage, planted fraction of the floor, minimum number of hides, anything a tank's contents can be counted against), units (US shown, metric stored), the colour it should emit, preferred and acceptable ranges separately where sources give both, and two or more independent sources with URLs. Where they disagree, give the range and say who says what; do not average.
3. **For a TIP:** final wording, one line, plain English.
4. **Tag each finding** measured / documented observation / inferred / estimated parameter. Write "no source" where there is none. Never guess a number.
5. **Applies when** (new, from the Water pilot): tank type (fresh, marine, brackish), life stage (juvenile or adult) and sex or group size where the requirement depends on it.
6. **What the app would test:** the value or object a tank holds that tests it (number of caves, hides or plants, wood, rock, floating plants), or "none: flow and light are not modelled", in which case the claim is a TIP unless a usable number exists.
7. **Colour semantics (R371):** yellow = a thing is missing and can be added (with a fix); red = the person's own choices clash (for example two territorial males kept with no cave). A missing cave on its own is yellow, never red.

## Evidence rules (new, from the Water review, binding)
- For **every cited page**, list every number and every requirement the page states for that line (cover counts, tank sizes, group sizes, flow, light, temperature), **including ones that contradict the stored value above**, and say what the page says in its own words for any claim you rely on.
- **Mark each page you could not open** (blocked, paywalled, cookie wall, HTTP error) and say what you relied on instead. A claim whose only source you could not open is "no source".
- Do not describe a source as independent if it copies another; say so.
- The Water answer's descriptions were checked against the pages afterwards and several details were missed (a turnover figure, a "mandatory" wording, a page that contradicted the claim). This is why every number per page is asked for here.

## Out of scope
Code, other families, new species, our renderer. Public sources only; nothing private is in this request.

## How the result is used
The answer is saved as `research/bio/care-needs-cover.md` with its sources and tags. QA40 then opens every cited page, fills a rule-or-tip table for these eleven lines in which every row cites a finding in that file, and Nathan sees the table before anything is built.
