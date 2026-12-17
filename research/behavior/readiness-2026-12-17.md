# Behavior pilot readiness and R379 owed live check (C45 lane D, 2026-12-17)

State read from origin/main 71edab992 (build 6186, live = main). `src/data/behaviorLive.json` live = {} : NO species is live. Docs read: `research/programs/behavior.md`, `research/behavior/*`, `src/behavior/{mind,affordance,species}.ts`, `species.json`, requests R208/R210/R279/R322/R326-R328/R379/R380. Everything below is source or recorded evidence unless marked "measured today".

## 1. Readiness table (ten pilot profiles in species.json)
Gate for every row: R322 `behaviorLive.json` entry, added only by Nathan after (acceptance of L4-R4) clip frames over 0.4 in under 0.2 %, no single-step jump over 0.3 body lengths, his two-minute watch, one recorded yes/no in `research/decisions.md`. Review route for all: `?bhsp=<id>` (default off).

| Pilot | Status | R379 dependency | Blocks go-live | Next unit |
|---|---|---|---|---|
| pandacory | best researched; calmed by RV3 under `?bhsp=pandacory` only (moving 25.7 % -> 17.9 % of time, measured by RV3); passes jump gate (max step 0.39 BL after LO1 guard) | YES: owed live look (item 2) | Nathan's look; the calm tuning (`calmCory`) is keyed to the `?bhsp` URL flag, so a gate entry in `behaviorLive.json` would NOT get it: must be moved into species.json data first. Cory timing numbers unknown (RR-BV-1: no panda numbers) | S-A: fold CORY_CALM into species.json (parity test), then ask Nathan to accept |
| kuhli | second candidate; draping `?bhleaf` flag-off | none | Nathan's unanswered flat-head question (asked 12-02); RR-BV-2 open | ask question with picture; research answer |
| peacockgudgeon | home owned cave-mouth/overhang, hover | indirect (movement feel) | needs cave in tank; RR-BV-4 display numbers open; nothing recorded live-checked | validate home cases (marine doc section 4) |
| kribensis | home owned, pair; 0.69 BL single-step jump + 992 deg/s turn recorded untraced as of 12-08 | indirect | that jump (may be fixed by LO1's later step guard, NOT re-measured) | re-measure jump in node with the current main: cheap, first |
| bristlenose | owned cave-in, ceiling pose; floating 0.023 % mean, worst 0.10 % across 16 seeds (BV2) | none | contact meets bar; needs Nathan's watch and a cave | present for watch |
| betta | slice 2, no home, leaf perches exist | none | no gate decision; RR-BV-3 (leaf rest/graze) open | Nathan watch |
| angel | slice 2; fin double count (tailSim x0.35 x0.75 + finAmp 0.75) undecided | none | the fin decision; forages never (R249) | decision needed or measure which is right |
| oto | slice 2; glass mouth gap p95 0.0-0.3 mm | none | leaf grazing needs LO1 crawlSim leaf-plane surface | LO1 handoff (needs written in BV1-needs-from-LO1) |
| amano | slice 2, walking speed set R258 | none | no gate decision | Nathan watch |
| nerite | slice 2 | none | no gate decision | Nathan watch |

R322/326/327/328 are standing programs (BV1 / LO1 / AX1), not blocked by R379 in the source: R379 is a feel check on the existing flag-off variants (RV3 already tuned them, ee2a1b21a). Nothing structural waits on it except the cory acceptance. R208 ethograms exist for 6 species + slice 2; R210 (ethogram step in onboarding) still "wait until BH1 template fixed" - the template now exists (research/behavior/*.md), so R210 can be started as a small PIPELINE/sheet-queue edit; not started here. R279 danio pulse turn: flagged-off pilot, results in loco-findings.md, awaiting Nathan's review; belongs to LO1/R327, no danio rebuild.
Marine species: no row for any marine fish; see `marine-pilot-and-home-bases.md`.

## 2. R379 owed live check (panda cory `?bhsp=pandacory`), measured today
Nathan's R379 note (12-14): "scoot is good, but they are a bit too active in general." RV3 tuned it (ee2a1b21a, live in build 6186). Check done on a local vite dev server of origin/main, one headless Chrome page at a time via `scripts/lowprio.ps1`, bh1 review tank (38 fish, 4 corys), 300 sim seconds hand-stepped, same scene and seed: old sim (`?scene=bh1&bhsp=none`) vs new (`?scene=bh1&bhsp=pandacory`). Data (committed): `research/screens/R379/pandacory-off.json`, `pandacory-on.json`. Strips (8 jpg, 6/20/40/70 s, lower 55 % of tank, ~100 KB each) NOT committed; they are in `C:/Users/nreed/AppData/Local/Temp/claude/s/902241877678/scratchpad/R379/`.

| Measure (4 corys, 300 s) | Old sim | New, calmed |
|---|---|---|
| Rest share of steps (speed < 0.1 BL/s) | 68.6 % | 56.4 % |
| Median speed | 0.034 BL/s | 0.025 BL/s |
| p95 speed | 0.36 BL/s | 3.34 BL/s |
| Max speed | 1.08 BL/s | 4.75 BL/s (the approved scoot cap about 4.8) |
| Mean sim step (headless, noisy) | 0.59 ms (p95 1.5) | 1.03 ms (p95 2.8) |

Reading: the legacy sim is nearly static (corys rest 69 % and barely move); the new system has more rest than the 43 % measured at the 12-06 milestone (calm applied) and distinct scoots, but spends more time moving than legacy, so Nathan's "a bit too active" is to be judged against the old sim as well as the old new-sim. Behavior tally of the new run (sampled): rest 45 %, forage 40 %, display 13 %, follow 2 % of 2400 samples (2400 = 4 corys x 600 samples; entries with ">" are transitions). The display share for a cory (encounter script) is worth checking: it may be what makes them look busy. All four corys were 53-77 mm above the lowest point at every strip time (on the bottom). Step cost is a light headless estimate with the PC loaded, not a PX1 benchmark; legacy vs gated cost are reported separately above.
Observed vs measured: I did NOT watch live motion; the numbers and strips are sim data. Not claimed: that it looks right. Nathan accepts by looking at `https://tanklook.com/?scene=bh1&bhsp=pandacory` (live build 6186) next to `?scene=bh1&bhsp=none`. NOT marked approved. Nothing added to `behaviorLive.json`.
Caveat found: `tanklook.com` production build does not expose `window.__gb` (per the BV1 note of 12-06, not re-tested today), so this check ran on the dev server from main source, not on the deployed bundle; same source commit.

## 3. Next units proposed (all inside existing scope)
1. S-A cory: fold CORY_CALM into species.json with a parity test, so the calm survives a gate entry (small).
2. Re-measure kribensis jump on current main in node (small), then LO1 if it persists.
3. RR-BV-7: marine research request (watchman goby, gramma, firefish, blenny, cardinalfish) for primary citations; goby/shrimp via Karplus and Thompson 2011.
4. Marine pilot slice 1 (royal gramma), then watchman goby (see marine doc).
5. R210 onboarding step: template exists; small edit to the species onboarding procedure.
