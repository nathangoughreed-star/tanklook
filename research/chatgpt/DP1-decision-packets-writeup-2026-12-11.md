# DP1: decision packets for Nathan (R351, 2026-12-11)

Status: queued (docs only). No code changed.

## Asked vs done
- Asked: packets for the top 2-3 owner decisions that unblock work, each with matched pictures, effect, options, recommendation, rollback and one question.
- Done: two packets, `research/decisions/packets/DP1-fitgear-default.md` and `research/decisions/packets/DP1-co2mist-look.md`; five pictures in `research/decisions/packets/img/`.
- `?nitrogen` (B-18) deliberately NOT packeted: NM1's writeup (branch `origin/nm1`) recommends keeping it off until it is checked against logged real tanks and the flag-on wording is widened. That needs measured tank logs and copy work, not a choice Nathan can make from his phone; the only question left is "keep off", which is already the default. It stays in the HANDOFF list.

## Evidence paths
- fitgear: `research/screens/QA7/` (O4, O5 pairs), `research/chatgpt/QA7-DQA-02-keep-and-fit-2026-12-08.md`, LJ1 live capture `research/qa/LJ1/beginner/06--Plan-a-tank-for-these.jpg` on `origin/lj1`.
- co2mist: `research/screens/BB1/`, `research/chatgpt/BB1-co2-mist-2026-12-09.md`, `research/chatgpt/BB2-co2-mist-parity-2026-12-10.md`.
- Pictures are crops and annotations of those; no new live captures were made (existing pairs were already matched).

## Not validated
- No new capture on live; QA7 and BB1 pictures come from their lane builds (same flag code as live 5351).
- fitgear on marine or land doors, price accuracy of auto-chosen filter and heater, saved-project behavior after a flip.
- co2mist against real diffuser video; frame-time cost is unresolved per BB2.

## Open questions for ChatGPT
None.

## Block 2 (ChatGPT review 7622152488, ACTION)
Done:
- `?fitgear` split into two choices in `research/decisions/packets/DP1-fitgear-default.md`: (A) picker correction (`pickerStrict.ts`), (B) auto-adding lid/filter/heater at project creation (`discover.ts animalScene/startGear`). Rollback-time estimate removed; the packet says reverting changes future behavior only and saved gear stays.
- Live smoke tests on build 5351 under the browser lock (script `scripts/dp1-fitgear.mjs`, evidence `research/qa/DP1/`, log JSON files there). Results: freshwater betta off Problem $118 / on Compatible $138; marine clownfish off Caution $664 / on Compatible $488 (a $176 DROP, unexplained, plus a hang-on filter on a saltwater tank); land and mixed doors are not reachable (the door picker offers no land animals); flag-on Habitat still explains the missing heater and filter on a blank tank, and the filter line goes away once a filter is chosen; Save, reload (flag on and off), share payload and share opened in a fresh profile keep identical gear and the same $138 header (only difference: `water.salt` false vs absent).
- CO2 packet: "drift with the filter flow" replaced by fixed simulated sideways drift; pixel parity qualified to the sampled, masked bubble region; question reframed as a look preference only, default stays off pending normal-loop performance validation; BB2 p95 numbers quoted from `research/chatgpt/data/BB2/perf.json` as given in the review.

Not done / not validated:
- Matched moving CO2 clip at normal zoom: NOT made (needs a CO2-equipped tank set up through the UI on live, a frame capture loop and a GIF encoder; not a short capture). The existing stills and the 3-frame strip remain.
- Declined-filter and undersized-filter existing projects: not exercised live (checkbox not found; the filter click did not apply). Code reading only. A flag-off comparison on an existing project was impossible on a blank tank (flag off holds every animal back, so no animal could be added).
- Marine cost drop cause; heater contents of the door build.

Raw data: `research/qa/DP1/*.json` and the log files; screenshots there are a few small JPGs. Not saved: screenshots of discarded attempts.
