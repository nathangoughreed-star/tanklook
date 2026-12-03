# Request-ledger reconciliation, 2026-12-03 (C33 / lane stoic-hellman)

Authorized by Nathan 2026-12-03 (research/decisions.md): verify each actionable-waiting row against evidence, close what is done, mark the rest. No historical work was restarted. Current status now lives in research/chatgpt/current.json (65 entries); requests.md notes are unchanged history.

**Worklist:** 65 entries = the 64 requests the old Control Center classifier (branch ready/infallible-moser-ecec2f-957fb6db) put under Waiting on me (6), ChatGPT (3) and Claude (55), plus W13 from the Waiting-on-Nathan table. Evidence base: origin/main at build 4291 (eaf3eecd), live build 4284 (f2035c71, version.json), sha ancestry tests, git log greps for each R-number, requests.md last notes, decisions.md. Transcripts were not needed.

## Counts by outcome
| Outcome | Count |
|---|---|
| Closed on a recorded live check, or answered/complete (stage closed) | 6 |
| Merged and deployed, no live screenshot recorded (stage live, finished) | 41 |
| Merged, ledger text says live check pending: verify on live and close (ready) | 6 |
| Held / parked (backlog) | 2 |
| Real Nathan decisions: blocking 1, optional 5 | 6 |
| Unverified (cannot be settled economically) | 4 |
| Superseded / abandoned | 0 |
| Dependency / capacity | 0 |
| ChatGPT review pending | 0 (R288/R289 complete, R290 standing) |

## Closed (evidence)
- R23: research/screens/live1994; requests.md note: LIVE 1994 checked 11-13 (closure candidate: live 1994 checked 11-13 (earlier 1950 shot was inconclusive, superseded))
- R25: fb945055 on origin/main and in live build f2035c71; 727726a4 on origin/main and in live build f2035c71 (manual drag in the live UI and 3D backdrop on bow/poly tanks were never separately verified)
- R26: research/screens/cp1; research/screens/live1950 (closed on live check)
- W13: e97c5343 commit msg: Nathan 11-16 "W13 yes" (question answered 11-16 (yes); the W-table row is stale; whether the glass solver landed is tracked elsewhere )
- R288: requests.md 12-03: review read, comments acknowledged (7391031051, 7389851309, 7390145781); research/chatgpt/ (review complete; no pending ChatGPT request)
- R289: requests.md 12-03: review read, comments acknowledged (7391031051, 7389851309, 7390145781); research/chatgpt/ (review complete; no pending ChatGPT request)

## Merged and deployed, no recorded screenshot (41; finished per the brief, not closed per the ledger rule)
R27, R290, R21, R145, R148, R150, R151, R152, R153, R154, R155, R156, R161, R163, R165, R169, R173, R174, R176, R177, R178, R204, R209, R212, R216, R228, R231, R104, R105, R107, R109, R129, R132, R133, R134, R135, R136, R137, R138, R140, R141. Each carries sha ancestry in live build f2035c71. If Nathan wants strict ledger closure these need one live screenshot sweep; this is optional and not started.

## Real decisions for Nathan
- **R7** (optional): confirm the Habitat check tile name: keep "Habitat check" or pick Animal wellbeing / Welfare. conflicting record: 11-16 answer says keep Habitat; 11-30 sweep still lists it waiting. Recommendation: close as "keep Habitat check" if Nathan agrees.
- **R9** (optional): send the scene JSON of the tank with the rock-base bug, or confirm it is fine. test scenes fine; same 11-16 vs 11-30 conflict as R7.
- **R166** (optional): fill research/competitors/dogfood-sheet.md (what you like vs find lackluster in competitors).
- **R229** (blocking): decide the light-model evidence source (Gensou vs Seneye); then LM1 tuning proceeds.
- **R281** (optional): decide provider + monthly cap and local-only vs hosted for AI assistant phase 2. nothing approved waits on it; phase 2 is backlog until he decides.
- **R287** (optional): decide keep or revert lazy anatomy loading (no demonstrated benefit; instrumentation defect found in gh#3). no new benchmark campaign unless Nathan asks.

## Ready but idle (authorized work with a pending next step)
Only the six "verify on live (screenshot) and close" items, all cheap: R35, R158, R164, R185, R186, R199. No implementation work is ready-but-idle: the "C28 merges" / "lane not started" notes on R104-R141 are stale (all merged).

## Held
- R162: 58051039 (FD unit 2) merged, in live build; requests.md 2026-11-30 sweep (units 1-2 merged; the unmet boot-time goal is not an authorized task today)
- R217: 3062caee on origin/main and in live build f2035c71; requests.md 2026-11-30 sweep

## Unverified (named reason)
- R202: 590154a5 on origin/main and in live build f2035c71; a1b35fb6 on origin/main and in live build f2035c71 (many SO1/SO2 species landed; cannot say all 20 did without a species-by-species diff)
- R220: cf8116cb on origin/main and in live build f2035c71; 11cf71df on origin/main and in live build f2035c71 (look fixes merged; the model refresh Nathan mentioned has no recorded authorization or lane)
- R221: 31c56457 on origin/main and in live build f2035c71; BH3 behavior stack commits on origin/main (kuhli fix was gated behind ?bh until S2-S4 merged; the behavior stack has since landed but whether it is defau)
- R142: requests.md: C28 starts it after merging RX1 (0ec473ad); no R142 work commit on origin/main (only ledger edits) (not started per git; no Nathan go-ahead on record: coordinator to confirm before it counts as ready)

## Not validated / caveats
- "Deployed" means the sha is an ancestor of the live version.json sha; no page was loaded.
- R7 and R9: commit e97c5343 records Nathan 11-16 "keep Habitat" / "R9 fine", but the 11-30 sweep says "stays waiting"; left as optional decisions with that conflict named.
- Rows outside the 65 (e.g. the 180 old-classifier "unknown" rows) were not reviewed and have no entry, so they show as unverified.
- requests.md was not edited.
