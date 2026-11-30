# Eval 1: first visit to tanklook.com (live), 2026-11-29

A Sonnet subagent ran this, using about 150-200k tokens. It could not write files, so the parent chat saved its report here. Screenshots 01-16 are in this folder.

## Conclusions
- A newcomer gets a verdict and a price quickly. The verdict now has reasons and one-click fixes, and it works well on a phone.
- A believable 3D scene only appears in the example tanks (Iwagumi, Reef). Building your own starts on a settings form next to an empty box.
- The price list and the "Compatible" chip promise more than they deliver, especially for saltwater.
- Saltwater is thin: no corals, freshwater plants offered in a saltwater tank, and the house Reef example fails its own check.

**Caveats**
- The browser profile was shared, and `tanklook.scene` / `tanklook.ui2.welcomed` were cleared before each persona.
- The HTTP cache was warm, so load times are best case.
- Screenshots failed some of the time.

## Numbers
| Measure | Desktop (1280x800) | Phone (375x812) |
|---|---|---|
| First useful screen (Start sheet), warm cache | ~2 s (canvas 2.3 s) | FCP 1.9 s |
| Critical path | 17 requests, 4.6 MB encoded | same |
| Largest chunks (encoded) | boot 1.6 MB, build 1.1 MB, lighting 660 KB, photofish 650 KB, three.js 555 KB, herps 355 KB | same |
| After settling | 250 requests, 12.6 MB (~600 background fish webp) | 250 req, 12.7 MB |
| Console errors | 162 x 404 | same |
| Horizontal overflow | none | none |
| Beginner, clicks to first fish | 8 | 5 taps |
| Beginner, clicks to verdict | 9 | 7 |
| Beginner, clicks to a real price total | 12 ($213) | 6 ($133) |
| Beginner, clicks to shopping list | 13 | not tried |
| Reef planner | ~6 clicks to a verdict; 1 click to the Reef example | 3 taps to the Reef scene |
| Aquascaper | 2 clicks to Iwagumi, plus Done to see it full size | same |

The 404s are repeated requests for `/gallery/<species>b.webp`, for about 60 species (neonb, platyb, pandacoryb, angelb, discusc, ...). The tiles still render because they fall back to other art.

## Walkthroughs
### (a) Beginner, 20 gal freshwater
**Path:** Start, Blank tank, Freshwater. This opens a Tank settings form with an empty 15 gal tank and a person silhouette. From there: Change, Commercial tanks, 20 gal long, Choose, Animals.

**What happens:**
- 108 species, with Beginner tags.
- Neon tetra adds a shoal of 8, and the chip turns to Caution.
- "Add a hang-on-back filter" fixes it: Compatible, $159.
- Adding 6 panda corydoras brings it to $213, $14/mo, 30 min/wk, "1.3 / 10 Easy".
- The Habitat drawer shows room used 49%, with floor (30%) and tank-minimum lines and their sources.
- Print gives $201 to buy: tank, HOB filter, test kit, dechlorinator, siphon, bucket, net and thermometer.
- The print list has NO light, substrate, plants, lid, stand or heater, and it doesn't say it's incomplete.

**Confusing moments:**
- Nearly every species row has an orange warning (heater not chosen, assumed 70 F room; needs a lid).
- "Fits this tank" is off by default.
- The chip says "73 F fits" while the rows say the water is assumed to be 70 F.
- The verdict drawer stays open over half the panel.

**Did they get there?** Verdict yes, price yes. The scene only partly: a bare glass box with tiny fish, no substrate, plants or light.

### (b) First reef / nano marine
**Path:** Blank tank, Saltwater. Switching to saltwater adds a skimmer automatically, so the empty tank already costs $378. Only 32 marine species.

**What happens:**
- 2 ocellaris clownfish give "Caution, 70 F (assumed) room, no heater".
- The heater and HOB filter buttons fix it: Compatible, $512, 78 F.
- The clownfish is the most convincing fish render seen.

**Gaps:**
- No corals in Animals. The only invertebrates are a hermit crab, a cleaner shrimp and a bubble-tip anemone, yet the Reef example has corals.
- The saltwater Plants list shows freshwater plants (dwarf sagittaria, carpet patch).
- "Compatible" still shows an orange line that contradicts itself: "below the recommended size: Bulk Reef Supply recommends about 24 in long, this one is 24 in long".
- The shopping list counts the refractometer twice ($70 under Equipment and again under Salinity), so "To buy" is $486, about $70 too high.
- The list has no salt mix, live rock or sand, light, powerheads or RO water.
- The test kit on the list is the freshwater one.

**The Reef example** (72 gal bowfront, $3,628) looks excellent on a phone. Its own chip is red: "Problem, 1 not checked". The royal gramma, firefish, watchman goby and turbo snails need a lid and the top is open. A Fix it button is offered.

### (c) Aquascaper
**Path:** Example tanks, Iwagumi. It opens on the Tank settings form with the tank as a thumbnail; Done shows the full scene.

**What happens:**
- The full scene is the best moment of the visit: seiryu stones on sand, carpet and stem plants, embers, a cabinet, a hood light and a frosted background. Chip "Caution", $1,385.
- Hardscape has Substrate and Objects tabs: 9 stones, wood, caves, decor and leaf litter.
- Stones carry chemistry tags: "Raises pH + hardness. Your Ember tetra like soft water".
- Dragon stone placed in one click. It showed selected, rock cover went to 23% of the floor, and the total to $1,399.
- Plants have a growth-over-time slider.

**Confusing moments:** on a phone, the sheet clips the Substrate/Objects and Stones/Wood tab rows.

### Phone
- The bottom tab bar fits, but "Notes" is clipped.
- With a panel open, the tank is a strip about 15% of the screen height.
- The Animals panel opens on a full screen of filter chips before the first species.
- With the panel closed, the tank fills the screen and the verdict is a full-screen sheet with a fix button.
- Hardscape tiles stay grey for about 3 s.

## Top 5 problems (ranked by newcomers lost)
1. **No tank on arrival.** All three doors (Blank, Example, animal) land on a settings form, not the tank, and on a phone the tank is a strip.
2. **Your own build looks empty.** It is an empty box with a silhouette. The believable scene only appears in examples, and a tank you stock yourself has no substrate, plants or light.
3. **Totals and "Compatible" overpromise.**
   - Freshwater list: no heater, light, substrate, lid or stand.
   - Marine list: no salt, rock or light, the wrong test kit, and the refractometer counted twice.
   - One "Compatible" verdict shows a size line that contradicts itself.
4. **The animal picker is noisy and saltwater is thin.**
   - Nearly every row is warned, and "Fits this tank" is off by default.
   - Marine has no corals, and freshwater plants are offered in saltwater.
5. **The showcase tanks fail their own checks, and the page is heavy.**
   - Reef shows "Problem" and Iwagumi shows "Caution".
   - 12.6 MB and 250 requests after settling.
   - 162 console 404s.

## Top 3 things that work
1. **A verdict with reasons and one-click fixes.** It takes two taps on a phone.
2. **Convincing examples with live, priced edits.** Placing a stone updates rock cover, chemistry and the total at once.
3. **Smart defaults.**
   - A sensible shoal from one click.
   - A clean print list with sale callouts.
   - No account needed.
   - No horizontal overflow on a phone.

## Earlier first-visit review (research/fable/2-first-visit-answer.md) vs now
**Fixed or improved:**
- The verdict has reasons, tiers and fix buttons.
- Species thumbnails load.
- The heater warning persists.
- The marine chip shows the assumed room temperature.
- A dismissible setup checklist.
- An AqAdvisor comparison under our verdict.
- An Example tanks door with six tanks.

**Still true:**
- The doors land on a settings form, and the tank is small while a panel is open.
- The Start sheet doors are named for features, with no promise sentence and no stocked tank behind them.
- There is no door for people who already own a tank or gear.
- The shopping list omits light (and the heater, for freshwater) and isn't marked incomplete.
- The Habitat drawer still says "Read-only for now: each setting is changed in its own section".
- "73 F fits" still sits next to "assumed 70 F".

**New since that review:**
- The 404s.
- The 12.6 MB of background fish loading.
- The saltwater gaps.
- The Reef example failing its own check.
