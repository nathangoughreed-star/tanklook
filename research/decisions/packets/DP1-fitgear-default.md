# DP1 packet: `?fitgear` default (R343 / QA7)

**Question for Nathan (one sentence):** Should a planned tank start with the lid, filter and heater its animals need, and "Fits this tank" stop holding animals back for gear you have not picked yet (so a new betta tank reads Compatible, $138, instead of Problem, $118)?  Yes / no / ask me later.

## Pictures (send these)
1. `research/decisions/packets/img/DP1-fitgear-betta-off-on.jpg`: betta, "Plan a tank for these", Habitat check, flag off (left) vs `?fitgear` (right). Source: QA7 captures `research/screens/QA7/O4-door-betta-*-2-habitat.jpg`.
2. `research/decisions/packets/img/DP1-fitgear-neon-off-on.jpg`: Animals picker, search "neon", empty 20 gal tank, "Fits this tank" on. Source: `research/screens/QA7/O5-fits-neon-*.jpg`.
3. `research/decisions/packets/img/DP1-fitgear-live-5351-betta-problem.jpg`: the live site today (build 5351, no flag): the first-use betta journey lands on a red "Problem" right after "Plan a tank for these". Source: LJ1 capture `research/qa/LJ1/beginner/06--Plan-a-tank-for-these.jpg` on branch `origin/lj1` (only the annotated picture is copied here).

Pictures 1-2 are matched pairs from QA7's preview build (same tank, same view), not re-shot on live; the flag code is the same on live.

## Effect in plain words
- Today (flag off): a new animal tank is made with an open top and no filter on purpose. For a betta that triggers two red lines (it needs a lid, a filter is not chosen), so the first thing a beginner sees is "Problem". The cost shown ($118, $7/mo) leaves the gear out.
- In the picker, "Fits this tank" hides a neon tetra because "Filter not chosen", though the filter is just not picked yet. Four neon-type fish are held back on an empty 20 gal tank; with the flag, neon tetra and green neon tetra show, and only the two that truly do not fit (black neon: tank too short; dwarf rainbowfish: nearly full) stay held back.
- Flag on: the animal door adds the species' usual lid, a generic filter and a sized heater. Betta: Problem $118, $7/mo becomes Compatible $138, $6/mo. A real mismatch (oscar in a 5 gal) is still held back (QA7 test).

## Options
A. Make it the default (recommended).
B. Leave off; add a plain "gear not chosen yet" note instead of Problem (new work).
C. Leave off, ask again later.

## Recommendation
A. Today's first impression on the commonest beginner path is a red "Problem" the user did not cause, and the picker hides fish for gear nobody has chosen. The flag only changes the starting gear of new door tanks and the picker filter; the rules that judge a real mismatch are unchanged.

## Rollback
One line: make `fitGearOn` in `src/scene/fitgearFlag.ts` default false again (`?fitgear=0` already forces it off), through the merge queue, about 20 minutes to live. Saved tanks keep their gear (not tested here).

## Not validated
Flag on was checked only on the betta door and a blank freshwater tank, not marine or land doors. The $138 includes a generic filter and heater picked automatically; the price accuracy of those defaults was not re-checked. Saved-project behavior after a flip was not tested by this lane.
