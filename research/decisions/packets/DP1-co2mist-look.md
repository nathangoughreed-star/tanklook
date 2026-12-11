# DP1 packet: CO2 diffuser mist (R350, `?co2mist`)

**Question for Nathan (one sentence):** Here is the CO2 diffuser with the old 60 still dots (left) and the new drifting mist (right): should I make the mist the default as it is, make it denser first, or leave it off?  (Make default / denser first / leave off.)

## Pictures (send these)
1. `research/decisions/packets/img/DP1-co2mist-off-on.jpg`: same planted tank, same camera, flag off vs `?co2mist`, crop around the diffuser. Source: `research/screens/BB1/off.png`, `on.png` (BB1 lane; the flag code is on main and live).
2. `research/decisions/packets/img/DP1-co2mist-motion.jpg`: three frames from the same ON run, about 1 s apart: the grains rise and drift left. Source: `research/screens/BB1/strip-1/3/6.png`.

## Effect in plain words
- Off (today): 60 tiny balls that sit still beside the diffuser.
- On: about 130 very small grains a second rise slowly (about 3 in/s; airstone bubbles are much faster), drift with the filter flow and fade out about 12 in above the diffuser. It reads as faint smoke, like a real ceramic diffuser. Flag off is pixel-identical to before (BB2 parity test and image diff, zero differing pixels).
- Limits: at this zoom the mist is faint and may read as sparse. The look was tuned from vendor product descriptions, not video of a real diffuser. Cost: BB1 found no measurable frame-time cost; BB2's stricter test left an UNRESOLVED possible small cost (p95 draw about +1.75 ms vs -0.6 ms in the control, 4 blocks only), so "free" is not established.

## Options
A. Make it the default now.
B. Denser/larger grains first (constants in `src/render/gear/co2.ts`; one small lane), you look again, then decide (recommended).
C. Leave off (it stays reachable at `?co2mist`).

## Recommendation
B, or C if CO2 visuals are not a priority now. The pictures show it works but is subtle, the real-diffuser reference is thin and a possible small frame cost is unresolved. Nothing else is gated on this answer.

## Rollback
It is a flag, default off. If made default and disliked, flip the default in `src/scene/co2mistFlag.ts` (`?co2mist=0` already forces it off) through the merge queue.

## Not validated
Match to a real diffuser (no video found); other camera angles and tank sizes; frame-time cost under a normal render loop (unresolved per BB2). Not re-shot on live.
