# R302 independent challenge passes (Coordinator 34, 2026-12-05)

Four read-only Sonnet challengers took the "Needs independent challenge" items that ChatGPT's review (PR #3 comment 7423703350) left open. Each was told to try to refute its claims from the code, the data and the primary pages. Nothing was executed (the checkout has no `node_modules`), so every verdict comes from reading. Full notes, with file:line and the URLs actually read:

- [challenge/A-stocking-plants.md](challenge/A-stocking-plants.md)
- [challenge/B-persistence-ux.md](challenge/B-persistence-ux.md)
- [challenge/C-render-behavior.md](challenge/C-render-behavior.md)
- [challenge/D-third-party-terms.md](challenge/D-third-party-terms.md)

**Settled by ChatGPT, not re-run here:**
- L1 C1 and C3: test coverage before rotation.
- L2 C1 and C4: reproduce the axolotl case and validate the default Caution first.
- L3 C1 (mechanism) and L3 C3.
- L4 C1: patch the school sim.
- L5 C2 and C4: migrate with comparisons; do not gate on disputed PAR.
- L6 C1 and C3: benchmark, keep experimental.
- L7 C1: preview semantics.
- L8 C1 and C8: Learning and Living tank are not eliminated; price is a hypothesis.

| Claim | Verdict | Key evidence | Backlog effect |
|---|---|---|---|
| L2 C2 body-mass rows | Survives for demasoni and labeo; weakened for rummynose and pandacory | Generic FishBase default (a 0.00389, b 3.12). demasoni 1.69 g vs 4.86 g; labeo 9.06 vs 24.4 g; `bodyvolume.json` agrees at 1.8-2.9x. rummynose only 1.28x light; pandacory is a sub-family estimate. scarletbadis is a fifth row. | B-17 corrected: per-row targets, pandacory unchanged |
| L2 C3 nitrogen mass balance | Survives (small fish); big-fish "2x" weakened | TAN/N fed is 1.0 at 0.2 g, 0.43 at 100 g, about 0.37 for an oscar. Against Timmons & Ebeling (search summary only) a 100 g fish is about 1.3x low. | B-18 kept, wording softened |
| L5 C1 plant nitrogen credit | Arithmetic survives; impact weakened | 0.00118 g N/day per stem item whatever its size; light a constant 0.7. Filtration binds in 2 of 37 expert lists. | B-18 kept; moves the nitrate advice more than the verdict |
| L5 C3, C5 shade plants and data rows | Survive | Struggle above 1.4x the range top (70 PAR), and `settle` replaces those plants. Flowgrow: hornwort 4-30 C (39-86 F). Seachem confirms anacharis is sensitive to Excel; vallisneria melts only at large doses. | B-20, B-23 confirmed |
| L1 C4 roster guards | Weakened (mis-framed) | Compatibility is guarded by `whyAnimal`, `fitIn` and `welfareProblem`; the pools encode look coherence. Predation is silent for 90 fish. | L1-R4 waits for B-11 and B-19 |
| L8 C2 "judgment" as unsupported | Inconclusive, leaning weakened | 8 of 10 opened flag rows were citable in minutes (Seriously Fish); 0 of 10 numeric `prey.mm` thresholds were | B-21 split: cite the flags, label the numbers |
| L7 C3 resume warnings would nag | Refuted (no nag) | A current-version save warns only on actual drops, and `test/examples.test.ts:17-18` pins zero warnings | B-2 confirmed |
| L7 C2 camera-only autosave | Weakened | The camera is in the recorded return-visit spec (`HANDOFF-archive.md:624`) | B-4 keeps the camera through a separate key or `pagehide` |
| L7 D2, D4 | Confirmed | `store.ts:404-406`, `boot.tsx:58`, `App.tsx:275`. One key; no `storage` listener, BroadcastChannel or Web Locks | B-3, B-4 |
| L3 C4 `nearEmpty` | Weakened | EV1's intent example (heater + one angelfish) includes equipment | B-26 narrowed to a chosen catalogue tank |
| L1 C5 / V4 Explore shows variations first | Survives by trace | `candidates.ts:47`; stable sorts with all scores 0 | B-31 |
| L8 C3 hide vs grey | Inconclusive, leaning survives | No recorded reason to hide; the filter is switchable | B-14 |
| L3 C1 checklist remount | Confirmed | `useLayoutEffect` has no dependency array | B-24 |
| L1 C2 selection before generation | Inconclusive | About 6-9 distinct looks in 12 rounds; the replay needs a stubbed clock | B-32 |
| L4 C2 no go-live plan | Weakened | Gate already planned (bh1-first-slice S6, `behaviorLive.json`); Nathan: "per species ... as we go". Never built. | Removed from the owner questions; build S6 in the next behavior objective |
| L4 C3 tail beat vs speed | Survives for `swimSim`, refuted for `tailSim` | Bainbridge U/L = 0.75(f − 4/3) (JEB 2006 commentary); body/caudal swimmers only | B-34 narrowed, with exemptions |
| L6 C2 fill light | Survives | No hemisphere, ambient or environment light; `bounce()` feeds only the PAR overlay | L6-R2 stays held (perceptual) |
| L6 C5 / D6 `absorb` default | Survives (no approval found) | Commit 559173402; the VW writeup says the experiment "was meant to stay flag-off" | Secondary owner question |
| L6 D5 `fx=none`/`all` not exhaustive | Survives | `fx.ts:40-41` | B-30 |
| L6 C4 refraction | Weakened (the visible readout is right) | The visible readout uses the measured projection; the formula shows only under `?debug` | Low-priority camera-model question |
| L8 C7 third-party content | Partly supported | AqAdvisor proxy: low-medium risk (caches only a percentage; rate-limited; the site has no terms page or robots.txt; no attribution in the worker). Hotlinked images (about 120 Amazon, 29 Bulk Reef Supply, 22 That Pet Place, plus Petco, Walmart and Chewy bundle photos): medium to medium-high. The retailers' terms could not be read automatically (bot blocks, 404s). | New launch-gate item in Tier 5 |

**Not checked:**
- The retailers' terms pages, which need a manual read in a browser.
- The Bainbridge 1958 paper itself.
- The Java fern, moss and wendtii plant pages.
- 10 of the 20 sampled rule rows.
- Any runtime behavior.
