# BH-A1: authored clips for the fish behavior system (R208, plan, 2026-11-29)

Scope Nathan asked for: decide WHERE canned, keyframed animations belong in the behavior system, and draft the plan, with the kuhli bury and unbury as the first clip. Only the kuhli clips are built; everything else here is a plan until Nathan says go.

Rule from Nathan (2026-11-28): a fish stays explicitly on its surface unless it is explicitly digging; no lazy clipping through the substrate. Discrete moves are authored clips.

## 1. What a clip is here

A clip is a small table of keyframed channels over u = 0..1 (`src/behavior/clip.ts`: `Keys = [u, value][]`, smoothstep between keys, held at the ends) plus a duration in seconds. It is played by a sim (`undSim.ts` today) on top of the body the sim already owns. It is NOT a skeleton animation and not a mesh bake: the shader rig (`src/render/swim.ts`, `swimRig`) already bends the body from a few numbers, so a clip is just a script for those numbers and for the body's height and pitch.

Who owns what while a clip plays:
- The sim keeps position (x, z), collision (`keepIn`), the surface it works from (`floor()` / affordance map), the place claim, and the clock for when the clip starts and ends.
- The clip supplies offsets from that surface: height of the body centre in body lengths over the surface, pitch, wave, curl, and so on, plus how far it travels forward.
- Only a clip may take a fish off its surface (below it to bury, above it to take off). Outside a clip the sim's own height lerps keep the belly on the surface. `pose.dig` (mm sunk) is set only by a clip and hides the contact shadow.

Conventions to remember when authoring: heading `yaw` 0 faces +x and the model's snout is at +x; pitch is degrees about z, NEGATIVE = nose down; height is the body centre over the local surface in body lengths (a kuhli lying on sand is about +0.044, buried is about -0.12).

### Channels a clip can drive (all already exist on `SwimPose`; the first three are driven today)

| Channel | Pose field | Meaning | In `Clip` today |
|---|---|---|---|
| height | `y` | body centre over the surface, body lengths | yes (`y`) |
| pitch | `pitch` | degrees, negative = nose down | yes |
| whole-body wave | `und` | 0..1 | yes |
| forward travel | x, z | body lengths along the heading over `fwdU` | yes (`fwd`, `fwdU`) |
| mouth / gill | `breath` | 0..1 | yes (optional `mouth`) |
| roll | `roll` | degrees (lying on a side, banking) | not yet |
| curl, S | `curl`, `ss` | U / C and S shape | not yet (held near 0.06 / 0) |
| head dip | `dip` | head down toward the floor | not yet |
| fold | `fold` | paired fins folded | not yet (1 for a kuhli) |
| tail beat | `calm` | 0 still, 1 usual, above 1 wriggle | not yet (tail swimmers) |
| pectoral fan | `fan` | 0..1 | not yet |
| turn bend | `bend` | tail offset into a turn | not yet |
| yaw swing | `yaw` | degrees offset on top of the heading (the head whips) | not yet |

Adding a channel is one optional `Keys` in `Clip` and one line in `clipStep`; a clip that leaves it out leaves the sim's own value alone.

## 2. How a sim plays one

State per agent: `clip` (which), `u` (0..1), `held` (dev scrub). Each step: `u += dt / clip.dur`; for each channel the clip has, set the pose field to `lerp(current, sample(keys, u), dt * k)` (the same easing the sims already use, which is also the blend); spend `fwd` along the heading inside `fwdU`; run `keepIn` so the travel can never push it through glass or rock (this was missing and the first exit walked out through the front glass in the test tank, now fixed). At u = 1 the sim takes over again and picks the next state.

Rules:
1. **Always forward.** An exit is its own clip, never the entry played backwards (the first draft's exit swam out tail-first; `test/behaviorClip.test.ts` now fails if a sunk fish moves tail-first).
2. **End-pose contract.** A clip's last key equals what the next sim state expects (the unbury's first key is the bury's last key; the unbury's last key is a fish lying on the bed). Tested.
3. **Blend in.** The channel easing (k = 8..14 per second) is the blend in; a clip that must start from a very different pose (a perch take-off from a rest) starts with a 0.1-0.2 s lead key authored from the rest pose. If a clip needs a hard cut, say so in the clip (`snap: true`) and cover it with an effect.
4. **Blend out.** None needed beyond the end-pose contract; the sim's lerps carry on.
5. **Surface legality.** A clip declares `leaves: 'below' | 'above' | null`. The sim refuses `below` unless the bed is buryable (`sandAt().buryable`) and refuses to start a clip whose body would leave the tank or a hollow it does not fit. A test already checks "never below the bed without `dig`" (`test/behaviorUndSim.test.ts`); the same idea extends to "never above a perch without a take-off clip".

### Interruption (startle during a clip)

Each clip lists `cuts: number[]`, the u values where it can end cleanly, and a `maxLatency` in seconds. A higher-priority request (startle, S4) waits for the next cut, never longer than the latency (0.2-0.4 s reads as reaction time, not a glitch), then the new clip starts from the pose the old one left (the end-pose contract does not apply to a cut, so every clip's first key is relative to "now": lead key).
- Kuhli going in (BURY): a startle during the dive continues the dive (it IS the escape into cover); it is a bolt into the nearest cover, and into sand is cover. Startle while buried: stay buried and still (the hide), do not pop out. Startle during UNBURY: finish to the first cut (the head is out), then bolt.
- Tail swimmers: the dart clip may cut anything except a take-off in the air, which finishes first.
- Order of priority: startle > everything; other clips are queued, not stacked.

## 3. Authoring format

Recommendation: keys in TypeScript, one file per area (`clip.ts` for the player and the kuhli clips; later `clips/<species>.ts` if it grows), exported as typed constants in a registry `CLIPS: Record<string, Clip>`. Reasons: they are type-checked, tested in node with the sim (plain numbers, no three.js), diffable in review, and need no loader or schema. Species-level tuning (duration scale, depth, forward travel) goes in `species.json` next to `belly`, `turn`, `rest`, so Nathan can tune a number without touching keys. Move clips to JSON only if someone other than a developer needs to author them; the type is already plain data, so the move is mechanical.

Authoring loop: edit keys, restart the Vite dev server (the watcher is unreliable in worktrees), open `?scene=bh1&bh`, scrub with the dev hook below, read the stills. Dev hook (dev only, set by `undSim.ts`): `__bhUnd.bury(i, u)` holds kuhli `i` at entry-clip time `u`, `__bhUnd.unbury(i, u)` at exit-clip time, `bury(i, null)` / `unbury(i, null)` release it. Stills with the pane hidden: set `viewer.baseRatio = () => 4`, `viewer.applyRatio(1)`, advance time by hand (`viewer.swayT += 50; viewer.draw()` in a loop) and draw crops of `viewer.renderer.domElement` right after `draw()`; the browser pane does not run animation frames while hidden, this does not need them.

## 4. Where to use clips, and where not

Use a clip when the move (1) has a clear start and end, (2) changes contact with the world (leaves the surface, enters a hollow, lets go or attaches), (3) is the same every time up to small variation, and (4) is short (under about 5 s). Keep it procedural when it is continuous (cruising, crawling, sifting, resting, turning) or must react to the world every frame (steering around rocks). Procedural motion that fakes a discrete event (a steering lurch for a dart, an altitude lerp for a landing) is the thing clips replace.

### Candidate clips

Priority: 1 = do next, 2 = after the mind (S4) lands, 3 = when its species is polished. "Good enough" is about the current procedural version.

| Clip | Species | Trigger | What it must look like | Procedural good enough? | Pri |
|---|---|---|---|---|---|
| Bury (in) | kuhli | rest goal `bury` on buryable sand (>= 25 mm) | nose down and in with a strong wave, tail wriggling above the bed last, slide under, turn up, head out only | no: built (below) | 1, done (draft 2) |
| Unbury (out) | kuhli | rest over | head pushes forward and up, wave returns, body slides out head first, settles on the bed | no: built (below) | 1, done |
| Startle dart | all pilots (kuhli: bolt to cover) | S4 startle event | explosive start with no wind-up: tail swimmers a C-bend then full-body whip and 4-6 beats, glide; kuhli a whole-body burst along the bed into cover; cory a freeze variant; pleco clamps down (no dart) | partly: the movement clock has a burst; the C-bend wind-up and the whip are missing | 1 (with S4) |
| Perch landing, take-off | peacock gudgeon | goal `perch` | drop and brake: pitch up a few degrees, pectorals flared (fan 1), settle onto the perch with fins folding over 0.3 s; take-off: a push, tail flick, pitch down into the glide | partly: S2 rests on the surface exactly (a7b166c0) but the arrival is a lerp | 2 |
| Let go, reattach | bristlenose | crawl to a surface it cannot walk to | body lifts off the glass, 2-4 tail strokes, noses in, sucker mouth closes on the new surface | no: crawlSim does the swim hop procedurally; reads as a slide | 2 |
| Enter, leave root mass | kuhli | goal `root` | threads in head first through a gap (wave strong, body following the head's path), tail last; out the same way | yes for now: the sim already passes through roots slowly (`speed` factor); needs a path-following body (curl following the head) before a clip helps | 3 |
| Air dash | pandacory | air drive (S4) | rise from the bed with 4-6 hard strokes, pitch up 60-70 degrees, gulp (mouth), roll over and drop back with fins out, land belly first | no: nothing like it exists | 2 |
| Display poses | kribensis, peacock gudgeon (S5) | dominance / courting | gudgeon: lateral display (body flat to the viewer, fins spread, colour up), return; krib: charge, turn, quiver; pleco cheek-spine flare | no: S5 | 3 (S5) |
| Cave entry, exit | krib, cory, pleco | goal in a hollow | slow approach, nose in; leaving: the turn round inside the cave and out head first (no tail-first reversing) | partly: they path in and out; the turn inside is the part to author | 3 |
| Hover to rest | tail swimmers (water zone) | hover goal ends in rest on a surface | tail beat fades, pectorals brake, sinks the last body depth onto the surface in about 1.5 s | yes: S2's settle already reads well | 3 |

Rationale for the order: bury and unbury are done and prove the player; the startle dart is the one every pilot needs and the first thing S4 will trigger, so it must exist when S4 is merged; landings and air dash are the next most visible "fish leaves the surface" moments.

## 4a. Brain versus clips: the split (Nathan approved 2026-11-30, "sounds good")

Why: the rig is shader channels, so a clip is just keys on the same numbers the brain drives, and mixing the two is free. The deciding test is whether the motion is a continuous loop or a timed event, not whether a clip would look too generic. Loops show their seams when keyframed; procedural fakes of discrete events read as lerps.

The four tests from section 4 stay (clear start and end, changes contact, same every time, short). Add a fifth: **frequency**. A move played more than about every 20 s per fish needs procedural variation, or several clip variants with randomized timing and depth. (The kuhli bury is about every 2.5 min, so a single clip is fine.)

**Brain only (procedural, never keyed):** the burst / glide / pause clock, steering, turns, banking; cohesion, piles and knots; crawl steps; undulation; hovering in place; the repeating part of sift, graze and pick; rest poses fitted to the surface; breathing and pectoral fan; secondary motion (fin trailing, barbels, antennae) as springs that follow the body; encounter sequencing (approach, show, charge, return, rank).

**Clips:** bury, unbury, startle C-start, air dash, perch land and take-off, pleco let-go and reattach (all in the table above). Added: comfort moves (yawn gape, fin flick, body shake, flashing against sand or rock, cory eye-wink); feeding-strike snap; krib sand spit; the display poses themselves (gill flare, fins snapping up, quiver burst, cheek-spine flare: S5 has these as flags eased in, so the timing is missing); slice 2 (Amano backward tail-flip, nerite pulling into its shell, betta flare, angelfish lip-lock).

**Hybrid (the clip supplies the shape, the world supplies the endpoints):** feeding lunge, perch landing on any surface, cave nose-in.

**Changed from the table:** the turn round inside a cave is procedural with a tight turning limit, not a clip, because cave sizes vary and a fixed turn clips the walls. The "Cave entry, exit" row therefore keeps only the nose-in as a (hybrid) clip.

**Policy:**
1. Clips play on top of the brain's layers. Breathing, fan and fin springs keep running; a clip overrides only the channels it lists (this is how `Clip` already works: an absent channel leaves the sim's value alone).
2. Keys are in body lengths, relative to the surface, scaled per species in `species.json`. Species-only clips are for signature moves only.

## 5. Tests

Own file `test/behaviorClip.test.ts` (passes): keys run 0..1 in order; the exit's first pose equals the entry's last (no pop) and the exit ends on the bed; a sunk fish only ever moves head first (frame displacement along the heading), 900 simulated seconds, 3 kuhlis. `test/behaviorUndSim.test.ts` (S3's) already covers: never below the bed outside a dig, buried fish end with the head out, hidden whenever sunk, stays in the tank (this one caught the exit walking through the glass).
To add per new clip: one end-pose test, one surface-legality test, one interruption test (a startle at each cut point leaves a legal pose), and for a clip that moves, a travel-bounded-by-clearance test.

## 6. The first clip, as built (kuhli bury and unbury)

Files: `src/behavior/clip.ts` (`BURY`, `UNBURY`, `sampleKeys`), `src/behavior/undSim.ts` (`clipStep`, `buryStep`, `unburyStep`). Stills: `research/behavior/bh-clips-bury.jpg` (u = 0, 0.12, 0.25, 0.4, 0.6, 1) and `bh-clips-unbury.jpg` (u = 0, 0.2, 0.4, 0.6, 0.8, 1), review tank, camera at the front.

What changed from draft 1:
- Bury lasts 1.4 s and the exit 0.85 s (Nathan 2026-11-29: real ones bury "super quick"; was 4.2 / 2.6): a head-down dig first (u 0 to 0.12, nose to -30 degrees, still near the surface, mouth working), then the dive to -40 degrees with the tail wriggling above the bed until u about 0.55, fully under at 0.6-0.75, then a turn up so only the head (about a quarter of the body) is out at -0.12 body lengths, pitch +28.
- The exit is its own clip, forward (it used to be the entry backwards, tail-first): head pushes up and on 0.9 body lengths in 0.85 s, wave returns, ends lying on the bed.
- Mouth channel (`breath`) works during the dive.
- `keepIn` runs during clips (the exit travel could pass through glass).
- Dev scrub hook as described above.

Still open for the first clip (Nathan to judge from the stills):
- The entry point has no disturbance: the body disappears into a clean surface. Wanted: a sand puff and a few grains kicked up at the nose (u 0.1-0.5), a small crater / furrow where it went in that settles over about 20 s, and a smaller puff when the head comes up and again at the exit. The hull outline on the body shows as a thin black sliver along the buried part in the grazing view (art, not the clip).
- The head-out pose is a still frame (und 0); real loaches also pump the head slowly and a gill pulse; cheap to add as a `breath` loop in the rest of the sim, only if it reads flat on screen.
- Only a 100 mm fish is tested; `depth` should scale with `len` (it does: keys are in body lengths) and be capped by the sand depth under the fish (the sim requires >= 25 mm; a 25 mm bed with a 100 mm kuhli puts the head-out pose partly below the glass floor, to be checked on thin sand).

Who owns the visual effects: not this chat. Sand puff, furrow and settling are a render / substrate job (the `terrainEdit` and particle side of `viewer.ts`, plausibly the substrate lane). Interface proposal: the sim emits events in the pose (`pose.fx = { kind: 'sand-puff' | 'sand-furrow', x, y, z, u }`) the same step a clip passes a keyed trigger (`Clip.fx: [u, kind][]`); this chat only emits them. Nothing built; ask the coordinator which lane takes it.

## 7. Next steps (after Nathan's yes)

1. Judge the bury and unbury stills; tune keys.
2. Startle dart clip for the pilots with S4 (needs the cut-point interruption machinery, section 2).
3. DONE (2026-11-30): the shared player is `playClip(body, dt, clip, u, surfaceY, len, held)` in `clip.ts`. Every channel in `Clip` is optional (y, pitch, roll, und, curl, ss, dip, bend, calm, fan, mouth, plus `fwd`); a clip overrides only what it lists, per-channel easing rates are in `CLIP_RATES`. Any sim's agent that has the fields (`ClipBody`) can play a clip; the sim keeps the collision push (`keepIn`) and the surface. `undSim.ts` uses it for BURY and UNBURY; tail swimmers (S5 display poses, dart, landing) call the same function with `calm`, `fan`, `bend`.
4. Effects events (lane to be named).
