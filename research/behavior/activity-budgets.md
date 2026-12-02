# Activity budgets (R248, "calm the tank")

Nathan, dogfooding ?scene=bh1&bh: "the tank is just way too chaotic. Angels should be gently gliding, kribensis hovering and pecking, maybe going to a new spot or getting startled every now and then, gudgeons resting somewhere, maybe popping in and out of caves or plant cover. Corys are pretty good the way they are."

## Real-world basis (only what the ethograms in this folder say; no numbers exist)
The ethogram digests (kribensis.md, peacockgudgeon.md, angelfish.md, betta.md) give qualitative frequencies (often / sometimes) and no time budgets; the gudgeon file says outright that the percentage budget one answer invented was "artificial precision" and the structured prompt returned "Unknown" for every number. So the budgets below are **targets I set from those qualitative lines**, tuned on a sim, not measurements.
- Angelfish: "default is calm hovering or a deliberate move"; hovers among tall stems (very often), crosses open water purposefully (often); a generic animation's mistake is "constant forward swimming".
- Kribensis: territory = a cave plus the bottom around it, "keeps returning to and patrolling"; hovers in place (often), forages in the substrate (often), inspects caves (sometimes), threat chases "sometimes"; its own list of generic mistakes starts with "roaming the whole tank instead of keeping a home territory".
- Peacock gudgeon: "stop-and-go, not continuous cruising", resting on the bottom/perch is normal, males keep returning to a preferred cave, "comfortable fish are visible most of the time and are not cave-dwellers", picks particles slowly, more cover makes it bolder; startled it retreats to plants, hardscape or a cave.
- Betta: "swim, hover and supported rest"; rests against structure; hovers with pectorals working; mistake list: "constant tail swimming with no pauses".

## Targets and measured (bh1 tank, 20 min of sim, no taps, seed 1; seed 2 in brackets)
Share of time. Rest = lying/perched, hover = still in the water (at a cave mouth, overhang, stems), glide/cruise = moving and not foraging, forage = pecking/picking at a spot, social = following/chasing/pairing. Moving = speed over 0.15 body lengths/s. Relocations = a still spell that ends more than 1.5 body lengths from the last one, per fish-minute. Darts = real fright runs per fish-minute (sim-only spooks; there are no taps in the sim).

| species | measure | before | target | after |
|---|---|---|---|---|
| angel | glide (moving) | 50% | ~60% | 59% [59%] |
| | hover among stems | 40% | ~30% | 36% [38%] |
| | forage / social | 14% / 12% | <6% / <12% | 5% / 11% [6% / 8%] |
| | relocations/min, darts/min | 1.8, 0 | <=2, ~0.05 | 1.95 [2.25], 0.03 [0] |
| kribensis | hover (incl. at cave) | 26% | ~50% | 57% [44%] |
| | peck/forage at its spot | 33% | ~35% | 31% [42%] |
| | moving (travel) | 52% | <20% | 17% [20%] |
| | still within 1 body length of cover | 44% | high | 76% [78%] |
| | relocations/min, darts/min | 2.7, 0 | ~1, ~0.2 | 1.3 [1.4], 0.17 [0.30] |
| peacock gudgeon | rest + hover at cave mouth / overhang | 38% | ~65% | 74% [78%] |
| | still in cave or cover | 44% | ~55% | 61% [69%] |
| | forage hops | 32% | ~12% | 8.5% [6%] |
| | moving | 40% | <25% | 21% [19%] |
| | relocations/min, darts/min | 3.0, 0 | ~1.5, ~0.1 | 1.7 [1.3], 0.08 [0.07] |
| betta | hover + rest | 40% | ~50% | 62% [45%] |
| | drift (moving) | 52% | ~40% | 38% [47%] |
| | relocations/min | 1.6 | ~1.3 | 1.3 [1.5] |
| pandacory | unchanged by design | 68% moving | untouched | 67% moving |

Single-seed 20 minutes: shares move by up to about 10 points between seeds (betta forage 0 vs 20%). Kuhli: sanity check only, unchanged (rest 42%, moving 50%).

## What made it busy, in order of size
1. **Short holds.** Every behavior is "go to a place, hold there, pick again". Kribensis held a spot 4-12 s, a gudgeon 8-28 s, an explore stop 2.5-8 s: a new goal every ~15 s, so krib travel was 48% of the time and the gudgeon's 32%. Fix: `mind.hold` per behavior (rest, home, explore, follow) in species.json, replacing the species-wide `rest`; forage `time` lengthened for the krib (25-60 s peck bouts).
2. **No territory in practice.** The krib's home range was 8 body lengths (26 in of a 36 in tank), and the female and the gudgeon females and third male had no home at all, so they roamed everywhere. Fix: range 4 body lengths for the krib, 10 for the gudgeon; females anchor to the nearest cave/overhang (`Agent.anchor`, tailSim); `home.roam` = chance per pick (krib 0.08, gudgeon 0.03) that the range is lifted for one pick, i.e. "a move to a new spot every few minutes", after which it returns.
3. **Weights.** Gudgeon rest weight 1.2 -> 1.6 with forage 0.9 -> 0.4, explore 1 -> 0.5, follow 0.5 -> 0.2, home 1.2 -> 1.6 (pop in and out of the cave mouth, held 6-20 s), perch weight 4 -> 5. Krib forage 0.8 -> 1.6, explore 1 -> 0.35, follow 1.2 -> 0.5, hide 0.7 -> 0.5. Angel explore 1.1 -> 1.4, rest 1 -> 0.35 with holds of 6-16 s (a hover between glides), forage 0.6 -> 0.06, follow 1.2 -> 0.3, hide 0.7 -> 0.25. Betta forage 0.8 -> 0.22, explore 1.5 -> 0.9, hide 0.6 -> 0.3, holds 15-45 s.
4. **Displays** were not the cause (display + chase share 2-4% before, 1-3% after); gudgeon display cool time 120 -> 300 s anyway. **Startle**: no spontaneous startles existed (the sim had none without a tap), so "now and then" is new: `mind.spookPerMin` (krib 0.3, gudgeon 0.1, angel 0.05): a short dart to cover and a freeze, never within 40 s of a fright or in a display/hide.
5. **Flicker**: the mind already has a 1.25x stay bonus; the "picks per minute" counter (mind.count) is inflated by retries when a goal is blocked, so it is not reported as a result. The honest flicker measure is relocations per minute above.

## Code touched
species.json (numbers + new fields), mind.ts (MindSpec: `hold`, `home.roam`, `spookPerMin`, types only), tailSim.ts (inRange uses the anchor and `roam`; the picked goal takes its `hold`; female anchor; the spook line in tickMind; no movement or rotation code), test/behaviorCalmMeasure.test.ts (the measure), test/behaviorMind.test.ts (gudgeon mix: 4 -> 3 behaviors over random drives, because the species is rest-weighted now).
Pandacory numbers are untouched; kuhli, snails, oto and amano untouched.

## Stills (research/behavior/s2/)
`h-calm-before.jpg`, `h-calm-after.jpg`: top-view tracks of every fish, seconds 600-780 of the sim, dot per second, filled dot = still, hollow = moving. These are sim tracks, not rendered frames.

## Revision 2 (Nathan, same day): where fish may peck
Nathan: pecking was too common; but "dont just do it where algae is, thats too much for now. Also, allow more common pecking on the bottom for many fish, there may actually be bits of food on the substrate". (This replaces my first no-peck revision. The ethograms list substrate picking as often for the krib and gudgeon, sometimes for angel and betta; the rates below are targets, not measurements.)
- No algae model: algae grazers (oto, bristlenose, Amano, nerite) graze rock / wood / glass patches exactly as before.
- New species fields `mind.forage.sand` (a picker also pecks the sand: a hover with the head down, a few bites, then on) and `mind.forage.other = false` (does not graze rock / wood patches). tailSim: patch selection and one goal branch only; no peck motion (R247 owns that); picker-on-sand patches may be 1.2 body lengths away and 2 radii from a rock.
- Bouts: 5-10 s (krib, gudgeon), 4-8 s (betta); weights krib 0.5, gudgeon 0.45, betta 0.3. Angel: no sand, no rock / wood pecking: none (a mid-water fish).
- Cory (sifts the sand) and kuhli are unchanged. Krib 26% was too much at weight 1.5, 13-18% at 0.5.
- Measured peck share (20 min, seed 1 [seed 2]): first R248 tune -> now. Krib 31% -> 13% [18%] (all on sand), gudgeon 8.5% -> 9% [7%], betta 0-12% -> 4.5% [15%], angel 5% -> 0% [0%], cory 49% (unchanged), kuhli 31% (unchanged). Krib budget now: hover/guard ~74%, sand peck ~13%, moving ~19%.

## Angel revision (R250, Nathan: "way too twitchy ... most of their time in the above part of the tank gently swimming back and forth ... an awful lot of ground patrol and running into obstacles")
Yes, the ethograms were applied (stem-thicket / overhang / root places, glider gait), but the species had no height preference and explore picked any cover place, so the angels spent their time at stem and rock height and visited places everywhere. Ethogram basis (angelfish.md): hovers among tall stems (very often), crosses open water purposefully (often), hangs under overhangs without touching; a generic animation's mistake is "constant forward swimming". The shares below are targets, not measurements.
New general mechanisms (species.json `mind`, tailSim steering side only): `depth {pref, pull, sweep}` = preferred height band (share of water height), how strongly places outside it are avoided, and the chance that an explore is a long traverse of the tank length at that height; `avoid` = caution factor (look-ahead, margin, slow-down distance, bears away from a surface it runs along, rest spots and explore spots keep more room, traverse lanes must be clear of rock and wood; it relaxes within 3 body lengths of the goal). Angel: pref 0.6-0.9, pull 0.9, sweep 0.75, avoid 3.5; clock burst 3-6 s / glide 3-7 s / pause 0.1-0.4 s (almost no stops), turn 32 / 20 deg/s, rest weight 0.25 with 12-30 s hovers, explore 1.6, follow 0.1, hide 0.15.
Measured, 10 min of bh1 sim, seed 1 (before -> after): upper half of the water 9.5% -> 68%; floor 0% -> 0%; hover 43% -> 51%; moving 56% -> 48%; presented yaw-rate RMS 26 -> 20 deg/s; turn reversals per minute 12.7 -> 6.3; bend-rate RMS 0.15 -> 0.08; contacts within 0.3 body length of an obstacle while moving 4.2 -> 3.5/min; within 0.14 body length (clipping) 0.7 -> 0.55/min (0.35 in a run before the last gait tweak). Gudgeon, krib and betta are unchanged (their `avoid` and `depth` are absent). Caveat: the sim's angel body height `tall` is 12 mm here (the test passes 0.12 x length), so the margins are for a thin fish; shape-aware collision is R253's.
Stills: research/behavior/s2/h-calm-angel-before.jpg, h-calm-angel-after.jpg (top view; the side view is not drawn).

Speed by activity: see speed.md (R255): slow cruise for forage / explore, moderate for far goals and following, max only on a startle.
