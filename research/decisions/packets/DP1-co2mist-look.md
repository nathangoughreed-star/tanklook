# DP1 packet: CO2 diffuser mist (R350, `?co2mist`), a look preference only

**Question for Nathan (one sentence):** Here is the CO2 diffuser with the old 60 still dots (left) and the new drifting mist (right): which look do you prefer, the old dots, the mist as it is, or a denser mist?  (Old dots / mist as is / denser mist.)

This is a look preference only. The default stays OFF whatever you answer: the mist has an unresolved possible small frame-time cost that needs a normal-loop performance check first, and that check is separate from your look choice.

## Pictures (send these)
1. `research/decisions/packets/img/DP1-co2mist-off-on.jpg`: same planted tank, same camera, flag off vs `?co2mist`, crop around the diffuser. Source: `research/screens/BB1/off.png`, `on.png` (BB1 lane; the flag code is on main and live).
2. `research/decisions/packets/img/DP1-co2mist-motion.jpg`: three frames from the same ON run, about 1 s apart: the grains rise and drift left. Source: `research/screens/BB1/strip-1/3/6.png`.
3. Moving clip at normal zoom: see the Block 2 section of the writeup (made, or stated as not made).

## Effect in plain words
- Off (today): 60 tiny balls that sit still beside the diffuser.
- On: about 130 very small grains a second rise slowly (about 3 in/s; airstone bubbles are much faster), with a fixed simulated sideways drift (a set sideways push, not driven by the actual filter flow), and fade out about 12 in above the diffuser. It reads as faint smoke, like a real ceramic diffuser.
- Flag off matches the old output: zero differing pixels inside the sampled, masked bubble region (BB2 image diff at two clock phases, everything except the bubble mesh hidden). That is a statement about the sampled bubble region, not the whole page.
- Limits: at this zoom the mist is faint and may read as sparse. The look was tuned from vendor product descriptions, not video of a real diffuser.
- Performance (unresolved): BB1 saw no measurable frame cost with a mist-mesh hide/show test. BB2's stricter four-block test of a manual draw loop gave CPU draw p95 deltas of +3.40, +3.40, +0.10 and -2.15 ms (median +1.75) against -0.25, -2.00, -0.90, +0.20 for the A/A control (median -0.575). That is a possible cost signal, not a regression and not a clearance; delivered frame pacing was not measured.

## Options
A. Prefer the old dots (the mist stays an off-by-default flag).
B. Prefer the mist as it is.
C. Prefer a denser mist (constants in `src/render/gear/co2.ts`; one small lane, then you look again).

## Recommendation
Answer by look only. Whatever you pick, the lane that follows runs a normal-loop performance check on the chosen density before any default change comes back to you.

## Rollback
Nothing changes by default. If the mist is ever made default and disliked, flip the default in `src/scene/co2mistFlag.ts` (`?co2mist=0` already forces it off); that changes future page loads only.

## Not validated
Match to a real diffuser (no video found); other camera angles and tank sizes; frame-time cost under the normal render loop. The still pictures were not re-shot on live.
