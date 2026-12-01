# Swim speed (R255)

Nathan: "how does fish swim speed get calcd anyway? Does it depend on what their current action is? I need more dynamics ... locomotion speed should range from a barely detectable crawl all the way to their max speed, which should be reached only when startled."

## How it was calculated before (verified in tailSim.ts / undSim.ts)
`speed = clock.v x peak x facing x (0.2 + 0.8 x closing)`, capped at `4 x distance + 20 mm/s` near the goal. `peak = speedBL x length x clock.peak` (clock.peak = a fresh 0.8-1.2 per burst); `clock.v` is the movement clock (burst ramps up, glide decays exponentially, pause 0). A dart ran at `peak x mind.escape.speed` with no clock; a display chase at `peak x boost`. So **one number per species**; the activity (explore, travel to a home, follow, patrol, hide, forage approach) did not matter, and the speed jumped (0.35 of peak at a burst start, plus the closing / facing factors).

## The model now (src/behavior/speed.ts)
- **Per species `speed: {hover, cruise, travel, max}`**, BL/s at a 60 mm body. The gait (gait.ts) supplies hover / cruise / travel; `species.json` `speed` overrides. `max` = `speedBL x mind.escape.speed` unless written, i.e. exactly the old dart speed; `speedBL` keeps its meaning (the peak the dart scales). Gaits: glider 0.1 / 0.45 / 0.9; hoverer 0.08 / 0.4 / 0.9; cruiser 0.15 / 0.7 / 1.5; darter 0.2 / 1.0 / 2.2. Angel, betta, krib, kuhli, gudgeon take their gait's numbers (written in the file where one wants a change).
- **By activity** (weight on the hover(0) - cruise(1) - travel(2) scale): resting spot 0.7, forage 1, explore 1 (+0.7 for a goal more than ~4 lengths away, full at 16), home 1.1 (+0.9 far), follow 1.6, hide (unstartled move to cover) 1.8, air 1.7, display 1. A forced display chase / flee: travel x boost, never above 0.85 of max. A startle dart: the species max (x the clock's 0.8-1.2); nothing else gets there.
- **Per burst draw**: a lognormal multiplier (median 0.8, sigma 0.55, clamped 0.2-1.8), and one burst in four is a creep (x0.3). Mostly low, rarely moderate. Drawn when a burst starts (MoveClock.bursts counts them).
- **Personality**: x (0.75 + 0.5 x activity), activity 0.15-0.85.
- **Size**: x (length / 60 mm)^-0.3, clamped 0.6-1.5. Rule of thumb that sustained speed in BL/s falls with body length (Bainbridge 1958; Videler 1993 Fish Swimming; recalled from memory, not re-read this session: treat the exponent as judgement). An angel (4 in) gets 0.86x, a cory (1.8 in) 1.09x.
- **Smooth acceleration** (`easeSpeed`): the presented speed chases the wanted one with tau = 0.12 + len/500 s going up (0.32 s for a 4 in angel), 0.2 + len/400 s coming down, 0.08 s into a dart. No more 0.35-of-peak step at a burst start. The arrival brake (`4 x dist + 20`) is applied after.
- **Cory is untouched**: `speed: {legacy: true}` in species.json runs the old formula bit for bit (Nathan: "pretty good"). Crawlers (bristlenose, oto, Amano, nerite) keep crawlSim's own speeds; they carry gait speed numbers that crawlSim ignores. No variation added to them.
- Pose mapping unchanged: `a.speed` is still mm/s and `strong = (BL/s - 1.2)/3.5` for thrust; with cruise now well under 1.2 BL/s a cruising fish is tail-only and only a dart / far travel brings in the body wave.

## Measured (bh1 tank, seed 1, 20 min sim, 20 Hz, presented speed from pose, BL/s; taps on an angel every 150 s)
Raw: research/behavior/s2/speed-measure-before.json / -after.json (before = SPEED_OLD=1, every species legacy). Bins: <0.1 / 0.1-0.3 / 0.3-0.7 / 0.7-1.5 / 1.5-3 / >3, % of frames.

| species | before | after |
|---|---|---|
| angel | 51 / 14 / 21 / 13 / 0.4 / 0.1 | 69 / 21 / 8 / 1.3 / 0.7 / 0.2 |
| betta | 54 / 13 / 22 / 10 / 0.6 / 0.3 | 64 / 30 / 5 / 0.8 / 0.4 / 0.2 |
| kribensis | 82 / 3 / 5 / 6 / 3.8 / 0.5 | 73 / 15 / 8 / 3 / 1.1 / 0.4 |
| peacockgudgeon | 74 / 3 / 6 / 6 / 7 / 4 | 60 / 13 / 15 / 8 / 2 / 0.9 |
| kuhli | 57 / 4 / 7 / 13 / 15 / 3 | 46 / 16 / 11 / 10 / 14 / 3 |
| pandacory (legacy) | 42 / 11 / 21 / 9 / 8 / 9 | 43 / 10 / 21 / 9 / 7 / 9 (noise only) |

Non-startle frames above 1.5 BL/s: angel 0.3 -> 0.6 %, betta 0.7 -> 0.4 %, krib 4.1 -> 1.2 %, gudgeon 10.8 -> 2.7 %, kuhli 18 -> 17 % (kuhli is written faster than its gait: hover 0.15 / cruise 1.0 / travel 1.8, because the knot-resting test needs the follow trips to arrive; 9 % at the gait's numbers). Those that remain are the separation / collision push (up to 12 mm a frame, tailSim `separate` / `collide`, not touched) and kuhli's burying escape (a dart without the "startled" label); the peak of a non-startle frame for the angel is 3.3 -> 4.1 BL/s, betta 11.7 -> 9.1, krib 21 -> 19, gudgeon 22 -> 23 (push spikes).
Slow share: the creep / hover share (<0.1 BL/s) of the angel went 51 -> 69 %, betta 54 -> 69 %, with a populated 0.1-0.3 band (14 -> 22 %, 13 -> 25 %), i.e. the barely detectable crawl Nathan asked for. test/behaviorSpeedMeasure.test.ts asserts every species has frames under 0.1 BL/s and that angel and kribensis spend under 2 % of non-startle frames above 1.5 BL/s (300 s run; `SPEED_T=1200 SPEED_LABEL=x` for the long one, `SPEED_OLD=1` for the before).

## Caveats
- Mechanics found while testing: (1) a peak floor of 10 mm/s (0.4 in/s): slower, and the tailSim no-progress give-up (10 mm in 5 s) dropped a creeping gudgeon's goal so it never rested; (2) the easing applies to clock x peak only, facing / closing / arrival brake stay instant, or fish ran into rock; (3) follow weight 2 or kuhli knots did not form; (4) tailSim P.calm speed floor raised 0.3 -> 0.45 so a slow swimmer still beats its tail a little.
- Tests: behaviorTailSim 'tail beats only while moving' now counts a displacing fish as moving (a forager on its way has act forage, not swim). behaviorJitter 'position high-pass' (0.3 mm) fails on this stack both before (0.363, every species legacy) and after (0.327): not from this change.
- Dart speed is unchanged by design (max = old peak x dart multiple); in the tank an angel's darts reach 3.5 BL/s, a hider's run to cover is short so many darts end at 1-2 BL/s from the arrival brake.
- Strips: research/behavior/s2/r255-strip-a-cruise.jpg (angel, a frame every 0.8 s of sim: it drifts a few inches in 8 s), r255-strip-b-dart.jpg (second angel, every 0.1 s after a tap: the dart is short, to the nearby rock). Headless software GL, sim stepped by hand (scripts/r255-speed-shots.mjs).
- Numbers are judgement, tuned on the sim, not measured from fish; per-species editing is `speed` in species.json.
