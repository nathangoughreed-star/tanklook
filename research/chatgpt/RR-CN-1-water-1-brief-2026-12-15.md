# RR-CN-1-water-1: research brief, the Water family (9 lines)

Request id: `RR-CN-1-water-1`. Type: research. Route: SWP exchange (PR #3). Do not answer in an issue. **Answer this request at the pinned commit; it is active once its request marker is on PR #3.** Verdict: info only (research, not a review of code). One family, one request.
Program: care needs / System Evaluation (R373, chat QA40). One family only; the other families of RR-CN-1 are not part of this request.

The deliverable format and colour rule are in `research/chatgpt/QA40-care-needs-research-package-2026-12-13.md` and `research/programs/requests/RR-CN-1.md`. They apply unchanged. (That package counts 139 lines; `src/data/careNeeds.ts` now holds 169. The Water family is still the same nine.)

## Why Water first
Its claims are the ones a tank's own numbers can test, and the app already stores a pH, hardness and temperature range for eight of the nine (the clown killifish has temperature only). So the answer can be used soon after Nathan has seen it, and a wrong rule is easy to catch.

## The nine lines
Temperatures in the app's data are in C; give both C and F. "Stored" is what the app has today, to confirm or correct.

| # | id | Species | Severity | Line shown today | Stored pH / dGH / comfortable C |
|---|---|---|---|---|---|
| 1 | endler | Poecilia wingei | S1 | moderately hard to hard and alkaline; soft acid water is tolerated but is not the long-term home | 7.0-8.5 / 15-35 / 24-28 |
| 2 | clownkilli | Epiplatys annulatus | S2 | soft and acidic; it is small and specialised, not an easy community fish, and wants small live or frozen foods | none stored / none stored / 22-25 |
| 3 | clownknife | Chitala ornata | S2 | needs strongly oxygenated water, a big mature filter and large weekly water changes | 6.5-7.5 (acceptable 6.0-8.0) / 2-15 / 24-28 |
| 4 | bumblebeegoby | Brachygobius doriae | S2 | does best in slightly brackish water (none to about 1.006 specific gravity); a pure freshwater tank is tolerated | 7.0-8.5 / 8-20 / 22-28 |
| 5 | greenspotpuffer | Dichotomyctere nigroviridis | S3 | needs brackish water as it grows (about 1.005 to over 1.018 for adults); fresh water shortens its life | 7.2-8.5 / 10-25 / 23-27 |
| 6 | jackdempsey | Rocio octofasciata | S1 | below about 78 F it is calmer; warmer water raises aggression | 6.5-8.0 (6.0-8.0) / 8-20 / 24-27 |
| 7 | frontosa | Cyphotilapia frontosa | S3 | needs hard, alkaline, stable water (pH 8-9); soft or acid water harms it | 8.0-9.0 / 10-20 / 23-27 |
| 8 | denison | Sahyadria denisonii | S2 | needs clean, well-oxygenated water with a moderate to strong current, and cooler water than most tropical tanks | 6.8-7.8 (6.5-7.8) / 5-25 / 18-25 |
| 9 | congotetra | Phenacogrammus interruptus | S2 | prefers soft, slightly acid, clean, well-oxygenated water with good circulation; hard alkaline water dulls it | 6.0-7.5 (6.0-8.0) / 4-18 / 23-27 |

## What to answer, per line
1. **Verdict:** RULE or TIP. A line that mixes claims (2, 3, 8, 9) may be split; give a verdict per claim.
2. **For a RULE:** parameter(s), numeric range, units (US shown, metric stored), and the colour it should emit. Preferred and acceptable ranges separately where sources give both. Two or more independent sources with URLs. Where they disagree, give the range and say who says what; do not average.
3. **For a TIP:** final wording, one line, plain English.
4. **Tag each finding** measured / documented observation / inferred / estimated parameter. Write "no source" where there is none. Never guess a number.

5. **Applies when:** tank type (fresh / marine; brackish is not modelled) and life stage (juvenile / adult), needed for 4 and 5.
6. **Tested by:** temperature, pH, dGH, or none. Flow, oxygen and turnover are not modelled today, so a claim about them is a TIP unless a usable number exists. Say if salinity would be needed.
7. **Outside the range:** the colour outside the preferred range and outside the acceptable range, separately. Say whether the answer should differ when the tank is outside because of the room or tap water (something to add: yellow, with the fix) or because the person chose that target (choices clash: red).
Number the findings (W-1, W-2, ...) so each table row can cite one.

Points where the sources matter most:
- **Brackish (4, 5):** specific gravity by life stage, and whether fresh water for life is documented to harm (5) or only less good (4). The app has fresh and salt tanks and no brackish setting, so say what a truthful line is for a fresh tank AND for a marine tank.
- **Oxygen and current (3, 8, 9):** is there any usable number (turnover per hour, flow speed, dissolved oxygen)? If hobby turnover figures are only convention, say so.
- **Temperature and aggression (6):** is there evidence for a threshold near 78 F, or only one hobby page?
- **Line 7:** what evidence says soft or acid water harms it, rather than being outside its native range?

## Out of scope
Code, other families, new species, our renderer. Public sources only; nothing private is in this request.

## How the result is used
The answer is saved as `research/bio/care-needs-water.md` with its sources and tags. QA40 then fills a rule-or-tip table for these nine lines (`research/chatgpt/QA40-care-needs-water-table-<date>.md`, agreed with QA40 12-15) in which every row cites a finding in that file. **Nothing is built from it until Nathan has seen the results.**
