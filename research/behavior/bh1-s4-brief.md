# BH-S4 brief (R208): the mind: drives, personality, homes, startle, grouping, foraging

Written 2026-11-28 by the S1-S3 chat at handoff. Read `bh1-first-slice.md` (design, step table, "Layer 2: the mind") and `bh1-s1-notes.md` (what S1-S3 built, decisions, fixes, Nathan's corrections) first. Pictures in `bh1/`.

## State (branch `claude/infallible-robinson-2d7f7a`, latest 518cc386; S1 is merged to main as eef066e6; S2, S3 are on the branch, not merged)
Built, behind `?bh` / `?scene=bh1` (review tank), nothing live:
- `src/behavior/affordance.ts` map (places, hollows, exact shapes, permeable roots, sand, food patches, `claim/release`, `find/near`).
- Bodies: `tailSim.ts` (cory, gudgeon, krib), `undSim.ts` (kuhli), `crawlSim.ts` (bristlenose, runs through `render/cling.ts`), `mixSim.ts` routes by `species.json` `body`. `clock.ts` burst / glide / pause. Shader inputs in `render/swim.ts` (`swimRig`: bend, wave, curl, S, dip; eyes and fins rigged in `fish3d.ts rigParts`).
- Today each fish just loops "pick a place by weight and distance, go there, rest, repeat" (`pickGoal` in each sim). S4 replaces that choice with the mind below. Everything else (bodies, rest poses, collision) stays.

## S4 scope (from the design doc)
Drives per fish 0..1 rising and falling over time: rest, forage, explore, company, security, (air: cory), social. Behavior library picks the next behavior by drive x personality x a fitting place near, with a bonus for staying in the current one and a little noise; re-picked at the end of each behavior or when an override fires. Overrides: startle (a chase or a bolting neighbour: dart to the nearest cover of the species' escape kind, freeze, or clamp down; spreads to neighbours; `SwimSim.startle(x,y,z,r)` is already routed to every sim), intruder near home (starts a dominance encounter: S5), air need (cory). Personality per fish rolled once and kept: activity, boldness, curiosity, aggression, sociability, favourite rest place. Homes: none (cory), shared spots with capacity (kuhli knots, cory piles), owned (gudgeon male, krib pair, pleco male: a `cave-in` / `cave-mouth` claimed for good with a home range from the species file; `map.claim(p, fish, true)` exists). Grouping: follow a neighbour, join a pile or knot, leave one after another (cory loose group, kuhli knots, gudgeon and krib pair). Foraging: sift (cory, kuhli), pick (gudgeon, krib), dig head-down (kuhli, krib), graze a patch (pleco, already basic). No colour states (Nathan: later). Extend `species.json` with the drive and personality numbers; keep it data, no species code.
Gate (what Nathan sees): a 5-minute recording of the review tank: an everyday mix of behaviors, not one on loop. Also stills. Nathan's chat is the place to show them; tell him how to run it (below).

## Nathan's standing corrections (all must still hold)
- Resting fish are flat and completely still (no fanning, no breathing swell), nose-down tilt only while moving along the bottom; fish are planted, never hovering over the sand or a perch; the centre must be over a supporting surface; belly depth per species is in `species.json` `belly`.
- Hovering fish never hold dead still: micro tail wafts and uneven pectoral pulses (done in `tailSim write`); more fin dynamics are welcome.
- Big powerful tail bursts and whole-body swing for large fish; bodies twist and turn at direction changes (bend and bank exist).
- Kuhli: very noodle-like, U and S curls, head down sifting, firmly planted. Pleco: only short swim hops, never cruising in open water.
- No vibration or lurching near objects (head-on side choice, look-ahead, hover spots fitted to the whole body exist; keep the turn-back rate near objects low: test in `test/behaviorTailSim.test.ts`).
- Hit shapes must match the drawn pieces (rocks use `genRock` radial tables, wood limbs +3.5 mm). Measure against the mesh if in doubt: vertices of `viewer.vps[0].itemMeshes` vs `window.__bh.map.hardDist` in the dev console with `&places`.
- Open question owned by the previous chat: Nathan saw a kuhli with a black second body shape beside the striped body (recording 2026-11-28 17:52, not reproducible in the previous chat's browser; probably a stale dev server before 8db6566d). Do not chase it unless he sends a new still.

## Working rules
- Follow `CLAUDE.md`: commit your own work on the branch, `npm run build` plus your own test files only (no full vitest), say "committed and not pushed" if the push freeze file exists, end replies with "Build N".
- Plain-number code in `src/behavior/`, testable in node (see `test/behavior*.test.ts`). Deterministic seeds.
- Dev server in a worktree does not pick up edits reliably: stop and restart it (`npm.cmd run dev -- --port 5180` in PowerShell; plain `npm` is blocked by the execution policy). `?scene=bh1&bh` opens the review tank (never saved), `&places` draws the map dots, `__bhSet(false)` in the console flips to the old sim. The page needs `viewer.setSwim(true)` and the Done button clicked to run in some states.
- Nathan asks for stills and a recording; this app cannot play mp4 files, so for his recordings ask for stills.
- Report the commit sha to the coordinator (the C26 chat, session `local_a1bc0c33-23bf-4e74-834e-c456e8fdab19`) in one line, and to Nathan in your own chat. S2 and S3 are not merged: tell the coordinator the branch tip has them.
