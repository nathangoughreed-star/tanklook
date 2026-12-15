# R386: one Keep tree instead of scattered locks (design, revision 2)

Lane KT1, 2026-12-15, revised after ChatGPT review R386-plan-1 (PROCEED WITH five ACTION corrections, `R386-plan-1-review-2026-12-15.md`). Design only: nothing built, no source changed, nothing turned on. The tree and all new behavior sit behind `?keeptree` (off); with the flag off every control, lock and tool behaves exactly as today.

Pictures are in `research/design/R386/`; the clickable mock is `R386/R386-keep-tree-mock.html` (hash `#collapsed #expanded #phone #fix #blocker #equipment`).

Nathan's answers (12-15): keep the ability to require equipment that is not installed, but inside the Keep tree and not as product padlocks; retain Apply and Keep; retain bundle protections.

## 0. Disposition of the review

| Finding | Disposition | Where |
|---|---|---|
| K1 state semantics | Accepted. Parent padlock now means "whole area" only (existing `discoverOn` switch); member locks are shown as "k of n kept". The implicit Discover tank default is shown as its own state and is not stretched to other tools. One new flag is enough (`locks.tankFree`). | section 1 |
| K2 one guard at the apply boundary | Accepted, with two corrections to the review and to my first draft. A guard already exists for proposals (`prepareProposal`, `proposal.ts:87`) and already refuses a proposal that edits its own locks (`proposal.ts:73-75`, test `qa5-model-lock-intent`). My first draft said the assistant ignores Keep: wrong, it checks the whole batch atomically (`assistant/execute.ts:90`), only its message is unnamed. The real unguarded paths are Fix, Fix all, Notes fix and bundles (all `editTank` at `App.tsx:346`, bundle `deals.ts:96`). `FixPlan.touches` is dropped for a dry-run through the same guard. | section 3 |
| K3 do not remove capabilities | Accepted. Required-but-not-installed products stay, in the Equipment branch, labelled for what tools really do with them. Saved locks are never dropped. Rows that no tool enforces are not offered. | section 4 |
| K4 blocker is evidence, not proof | Accepted; wording changed to "a design was found when X was released". | section 5 |
| K5 behavior tests | Accepted; list by existing test file. | section 6 |

Where the review is partly wrong: it asks that a proposal not clear its own locks (already enforced for all proposal paths); it treats Fix and assistant alike (assistant is guarded, Fix is not); and it asks to prefer retaining product locks, which Nathan has now decided the other way (consolidate, do not scatter).

## 1. Stage A: meaning and compatibility

### What each thing is

- **Member lock**: an existing lock on one thing (`locks.objects` by uid or `tank`, `substrate`, `backdrop`, `light`, `filter`, `heater`; `locks.roster` per species). Protects that member from change or removal by any tool that checks locks (Discover, This or that, Apply and keep, Suggest adopt, assistant, and after this work Fix and bundles). New members are not protected.
- **Area keep**: the existing per-tab switch `discoverOn` (`discoverScope.ts:8`), five tabs: tank, substrate, hardscape, plants, animals. Today only Discover and This or that read it, and the shell has no control for it. Protects against any change to the area, additions and removals included. After this work the shared guard also refuses tool changes that touch an area that is off (a strengthening, section 3).
- **Implicit tank default**: Discover only. `createInline` starts `tankFree = false` (`ui/discover/logic.ts:261`) and `tankKept()` (`:273`) steers generation with `tankFixed`. It writes no lock, so no other tool and no apply check sees it.
- **Explicit tank lock**: `locks.objects` target `tank`, groups `dimensions`, `room` (stand, lid, doors, wall, person), `water`, finer `stand`, `lid`. The Tank card writes all groups (`tank.tsx:122`); Apply and keep writes `dimensions` only (`ui/discover/logic.ts:145`).
- **Kit lock**: a lock with `kit: true`, written by bundles (`lockKitParts`, `locks.ts`). It also binds hand edits through `store.kitGate` (`store.ts:293-307`).

### Transition table

Display: padlock closed filled = kept; closed with ring and dot = part kept; closed dashed = Discover only; open = free; star row = required product.

| Situation | What is protected | Shown as | Action and result |
|---|---|---|---|
| Area off (`discoverOn` without the tab) | Whole area, additions included, in Discover, This or that and (new) every guarded tool | Parent padlock filled, text "whole area kept"; children show "with the area", their padlocks disabled | Press parent: area on again, saved member locks come back exactly as saved. Children cannot be toggled while the area is kept (nothing silently changes underneath). |
| Area on, every current member locked | Those members only; new members free | Parent ring and "all kept" (not the filled area state) | Adding a piece later makes it "k of n+1 kept". The tree never calls this "whole area". |
| Area on, some members locked | Those members | Ring, "1 of 4 kept" | Release one child: only that lock goes. |
| Empty group | Nothing | Parent padlock offered as area keep only; no member state | An empty kept area stops Discover filling it. A group with no members never shows "all kept". |
| Hardscape | Two switches (hardscape, substrate) plus backdrop and piece locks | Parent filled only if both switches are off; one off shows ring "substrate area kept" | Parent press sets or clears both switches. |
| Equipment | No area switch exists | Parent has no padlock; summary "1 kept, 1 required" | Only rows (section 4). |
| Keep all | Sets area off for hardscape, substrate, plants, animals; explicit tank lock (all groups); light, filter, heater member locks | all filled | Does not touch kit locks or required products. |
| Release all | Clears area switches, ordinary member locks (including legacy fish-uid), explicit non-kit tank lock; sets `tankFree` | all open | Kit locks stay and the row says "from your bundle: release one by one". Required products stay (listed separately). Asks once, one undo step. |
| Tank, implicit default (flag absent, no lock) | Discover generation only | dashed padlock, "Discover only" | Press: writes the explicit whole-tank lock (as the Tank card does today) and clears `tankFree`: protection gets stronger (all tools). |
| Tank, explicit lock | The groups saved; sub-rows Size and shape (`dimensions`), Stand and lid (`room`), Water (`water`) show which | filled, children shown | Press release: removes a non-kit lock and sets `tankFree` (fully free, same as today's "Let Discover pick a different tank"). A kit tank lock goes through the existing kit confirmation, not silently (today `unlockTank` at `ui/discover/logic.ts:287` removes any `tank` lock without asking: a real bug the tree fixes). |
| `tankFree` plus explicit or kit lock | Lock wins, always (as `tankKept()` already ORs them) | filled | `tankFree` only matters when no tank lock exists. |
| Roster modes (exact, atLeast, speciesOnly) | As saved (`lockViolations`, `locks.ts:158`) | Row shows "Exactly 2", "At least 2", "Species stays" | v1 can set Exactly N only; other saved modes are shown and preserved untouched. |
| Legacy fish-uid lock | That one animal (`FISH_PROPS`) | A grey sub-row under its species: "1 animal kept (older lock)", own release button; species row shows ring | Release removes only it. Never presented as a species-count lock. No new per-animal or per-sex control. |
| Piece props | Saved `props`; default look, size, pose, other (may move); `position` added = pinned | "May move" or "Pinned"; any other saved mask shown "Custom" and left alone | Only the user changing the option rewrites props. |
| New members under member locks | Free | count updates | none |
| Kit lock | Binds tools and hand edits | filled with tag "from your bundle" | Release asks the existing "Unlock this locked item to continue" (`files.tsx:52`). |

### Compatibility

- Stored data added: `locks.tankFree?: boolean`, parsed in `parseLocks` (`locks.ts:178`). That function currently returns `undefined` when there are no objects or roster entries, which would drop a lone `tankFree`; it must keep it. Everything else reuses `locks.objects`, `locks.roster`, `discoverOn`, and the gear model. One flag is enough because the area and member states already exist; I checked that no other state in the table needs storage.
- Strengthened versus today (stated plainly): explicit "Press the Tank padlock" now protects in all tools; area off now blocks Fix, assistant, Suggest adopt and bundles too (only old saves can have it off); Fix and Fix all begin to respect member locks.
- Weaker versus today: none. The Tank implicit default is not widened to stand or water.
- Load, save, undo: locks live in the scene, so undo snapshots restore them; lock edits keep `history: false` as today. Release-then-fix is one history step (below).

## 2. Controls: what goes where (flag on)

Unchanged from revision 1 except these. Reachable first, removed second (stage C).

| Control (file:line) | Disposition |
|---|---|
| Tank card "Use this one for sure" (`tank.tsx:121`), picker padlocks (`tank.tsx:433`) | Tree Tank row. Flag off: stay. |
| Piece editor Keep (`scape.tsx:129`) | Tree row; list indicator (`scape.tsx:65`) stays. |
| Equipment row padlocks (`equipment.tsx:68`) | Replaced by the Equipment branch (section 4). Flag off: stay. |
| Discover "Keep the tank" link (`discover.tsx:139`) | Tank row. |
| Apply and Keep (`discover.tsx:150`) | Stays, relabelled "Apply and keep"; one undo step; it writes the same member locks, after the normal apply checks (Nathan: retain). It writes `dimensions` for the tank, so the tree shows "Size and shape" kept, not the whole tank. |
| Conflict card "Stop keeping" (`ui/infeasibleCard.ts:150`) | Replaced by the blocker card (section 5). |
| Bundle hints and unlock dialog (`drawers.tsx:123`, `files.tsx:52`, `lighting.tsx:69`) | Stay; tree rows tagged "from your bundle". |
| Compare "Linked" (`compare.tsx:22`) | Unrelated, stays. |

## 3. Stage B: the guard (K2)

**One function**, `keepGuard(before, after, { release? })` in `src/scene/proposal.ts` next to `checkProposal`, built only from existing parts: `locksOf` plus `lockViolations` (`locks.ts:158`), the locks and `modelLockIntent` unchanged check (`proposal.ts:73-75`), and `diffTouches` for off areas. It judges the real final state (after the store's own normalizing, `holdKitAndModel` etc.) against the state just before commit, so indirect effects (a tank resize moving pieces, a fix changing water or gear) are caught, not only declared ones.

**Where it runs** (every tool apply path):

| Path | file:line | Today | Change |
|---|---|---|---|
| Discover Explore, Remix, Refine, Fill, Whole tank: Apply | `ui/discover/logic.ts:315` `applyProposal` to `prepareProposal` (`proposal.ts:87`) | guarded, stale check, no lock edits | add off-area check; name violations |
| Discover Apply and keep | `ui/discover/logic.ts:135-146` `applyCard` | guarded, but uses `checkProposal(store.tank, p)` without `store.effTank` (held values), unlike `prepareProposal` | route through `prepareProposal`, then write locks in the same update |
| This or that: Use A / B | `ui/ab/logic.ts:227` `acceptPlan` to `applyProposal` | guarded | same |
| Suggest "I like this one", Make it mine | `ui/suggest.ts:~73` `adoptTank` (`ui/projectStart.ts:48-53`) to `applyProposal` | guarded, refuses whole | name the item |
| Compare, explore Make This Mine, rules switch | `ui/infeasibleCard.ts:129`, `ui/explore/explore.ts:188`, `ui/rulesSwitch.ts:36` | same `applyProposal` | same |
| Assistant, single and multi-action | `assistant/execute.ts:89-93` | atomic whole batch: kit check, `checkProposal` on the final delta, `applyProposal`; message "A locked item would change" | keep atomic; message names the item; add the off-area check |
| Single Fix, Fix all (System Evaluation) | `shell/App.tsx:346` `store.editTank(..., p.apply)` | **unguarded** (kit lock only, via `store.update`) | guarded (below) |
| Notes and Habitat "Fix these" | `shell/App.tsx:346` (the Drawer's `onFix`) | **unguarded** | guarded (below) |
| Bundle apply | `shell/logic/deals.ts:96` `applyBundle`; confirm screen lines at `deals.ts:85` | deliberately unlocks the replaced parts first, after a "Your locked X is replaced" line | keep as the one explicit scoped release; list every lock it clears by tree name; other locks stay enforced (a bundle may not change a kept hardscape, plants or animals) |
| Whole new project | `shell/files.tsx:116,130`, `discover.tsx:220` `startProject` | asks first when locks exist (`projectStart.ts:60`) | unchanged |

**Hook for the unguarded paths**: an `UpdateOptions.guard` flag on `Store.update` and `editTank` (the store already clones and dry-runs for the kit gate, `store.ts:293-307`), plus `store.keepGate(violations, go)` modelled on `kitGate`. Tool code passes `guard`; hand edits never do, so hand edits stay free except kit rules. The tool's function may not change `locks` or `discoverOn` (violation `locks`, as `proposal.ts:73`); the only way to release is `go({ release: [targets] })`, which removes those locks and runs the edit as one update, so **release then fix is one undo step and undo restores the lock**.

**Previews and staleness.** Discover compares `baseRev` (`proposal.ts:87`) and a lock edit bumps `rev` (`store.ts:318`), so a Keep change while a preview is open makes it stale and Apply declines safely (the existing "run it again" note). While This or that holds the store frozen, lock edits are request-only (`store.ts:306`) and do not bump `rev`; its apply re-checks the live locks, so it is still safe. System Evaluation has no preview state: its Confirm screen computes each plan's conflicts by a dry run through `keepGuard` when opened, and runs the guard again on Confirm against the then-current state. An assistant call already carries `expectedRevision` (`execute.ts:89`).

**Batches.** Assistant: atomic, as today (nothing applied, reason named). Fix all: plans are guarded one by one, each against the state the earlier ones produced, inside one undo group; conflicting plans are skipped and named, the rest apply, and the result says "3 of 4 applied. Skipped: Add a glass top (Tank > Stand and lid is kept)". It never reports a partial batch as fully fixed. The Confirm list shows conflicted plans unticked with the reason.

## 4. Equipment branch (K3)

Picture `f-equipment-branch.png`: Equipment open; Light installed and kept; Filter has a required product that is not installed.

- **Keep (installed)** is offered for Light, Filter and Heater only: they are the parts `lockViolations` really enforces (`gearPart`, `locks.ts:50`) in every guarded tool. Stand colour is cosmetic and not listed.
- **Require a product (not installed)** is offered for the same three. Saved as today in the gear model (`CatGear.locked` with `use` different, `gearOwn.ts:52,62`). What tools do with it: Discover, This or that and Suggest plan around it (`liveWants` to `gearWants`, `pairGen.ts:103`, `gearOwn.ts:138`); apply-time checks do not enforce it, because `lockedGearParts` counts only a locked item that is in use (`gearOwn.ts:130`). So the row says exactly that: "Required, not installed. Discover and Suggest plan around it; Fix and the assistant do not check it." It is never drawn as a filled kept padlock. Guard v1 does not enforce it; revisit only if Nathan wants it enforced (that would be a new rule: a tool may not remove or replace it once installed, and may not be told to install it).
- **How you add one without padlocks on product rows**: each of the three category rows has a "Require a product" button; it opens the existing Equipment category list in a one-shot "Pick the product to require" mode where each product row shows a single "Require" button, only in that mode. At rest no product row carries any lock control. Release is the row's "Release" button.
- **Saved locks are never dropped.** On load: an installed locked light, filter or heater shows as Kept; a locked item that is not in use shows as a Required row; a lock on another category (CO2, air, fertilizer, UV and the rest, which no tool enforces or plans around) shows as a read-only grey row "No tool checks this" with a Release button, so it can be seen and removed but not newly created. The 32 padlocks on the filter list stop appearing (flag on) only after these rows exist.
- **Kit locks** appear as "from your bundle" rows, filled, with the existing confirmation to release. **Legacy fish-uid locks** appear as in section 1.

## 5. Blocker diagnostic (K4)

A search result, not proof. After a "no design" result, re-run the same request (same preset, session and seeds where the engine takes them) once per kept group, with that group released, under one shared 800 ms budget run off the interactive thread. A relaxed result counts only if its candidate also passes `keepGuard` against every other kept item and the normal limits.

- Found: "A design was found when the Tank was released, and another when Honey gourami was released. This is a search result, not proof: other kept items may also matter." Buttons: Release X (one each), Open Keep, Skip.
- None found: "No single release gave a design. Two or more kept items, or something else such as your limits, may be involved. Open Keep to release some." (Open Keep, Skip.)
- Out of time: "Stopped looking after 1 second; this is not an answer. Open Keep to release something, or try again."
- After a release the engine re-checks and only offers a result; it applies nothing until the user presses Apply. A Fix names the actual nodes the guard reports for that plan, and after "Release X, then check again" runs the guard again; a second blocker is named in turn. No subset search.

## 6. Stage B tests (K5), by existing seam

- `test/dx0.test.ts`, `test/qa2-lock-validator.test.ts`: saved-lock round trip with `tankFree` alone, with an explicit tank lock, kit flag, fish-uid, all roster modes, props masks, `discoverOn` off, orphaned uids; explicit saved protection unchanged.
- new `test/keepTree.test.ts` for the pure tree module only: every row of the transition table (area vs all members, empty group, release a child, new member, Keep all, Release all keeping kit locks, tank implicit to explicit and back, may move vs pinned), checked by effect through `lockViolations`, not by icon.
- `test/dx2.test.ts`, `test/dq11.test.ts`, `test/dq12.test.ts`, `test/ps1.test.ts`: Discover and This or that honour member and area keeps; `applyCard` uses held values; stale preview after a Keep change declines.
- `test/qa5-model-lock-intent.test.ts`, `test/gearownership.test.ts`: a proposal cannot change locks or required products; a required non-installed product survives save, load and undo.
- `test/assistant1.test.ts`: multi-action batch atomic; refusal names the item.
- `test/nf1-note-fixes.test.ts`, `test/fc1-fix-completeness.test.ts`, `test/qa40-system-view.test.ts`: Fix and Fix all unprotected succeeds; conflicting is skipped and named; release then fix permits it while another lock stays enforced; indirect change caught (a tank resize moving a kept stone); partial outcome text; Notes path.
- `test/bundleApply.test.ts`, `test/kitLocks.test.ts`: bundle clears only its parts' locks and names them; a kept hardscape is not touched; kit hand edit asks, ordinary hand edit does not; release then undo restores the lock.
- `test/discovery.test.ts`: blocker diagnostic: one feasible release, two needed together, none, timeout, and a candidate that breaks a remaining lock is not offered.
- Flag off: existing shell tests in `test/shellChecks.test.ts`, `test/clickOpenShell.test.ts` unchanged and green. Flag on, phone: the card is reachable from the Discover sheet and the Fix confirm screen (same shell test seam).

## 7. Stage C and order

1. Stage A: `src/scene/keepTree.ts` (pure tree and transitions, name resolver), `locks.ts` and `types.ts` for `tankFree` and `parseLocks`. Tests above.
2. Stage B: `keepGuard` in `src/scene/proposal.ts`; `Store.update` and `editTank` `guard` option with `keepGate` (`src/scene/store.ts`); route `applyCard`, Fix, Fix all, Notes fix, bundles, assistant message through it (`ui/discover/logic.ts`, `shell/App.tsx`, `shell/systemEval.tsx`, `shell/logic/systemEval.ts`, `shell/logic/deals.ts`, `assistant/execute.ts`); blocker search (`scene/candidates.ts`, `ui/discover/logic.ts`, `shell/discover.tsx`). Tests above. Flag on, defaults still as today.
3. Stage C: the card (`src/shell/keepTree.tsx`, `shell.css`) in Discover, Fix confirm and bundle confirm; Equipment branch; then, only when each equivalent is reachable, remove the old controls in section 2.

Cut from a first version: Keep all as a one-tap everywhere action beyond the table above is the only bulk action; no At least or Species-stays authoring; no per-animal or per-sex control; no enforcement of required products at apply time; no equipment keep beyond light, filter, heater; no minimal-conflict-set solver.

## 8. Question only Nathan can answer

Should a **Required, not installed** product also be enforced when a tool acts (a Fix or the assistant may not remove or replace it once installed, and a tool that cannot satisfy it says so)? Recommendation: no for the first version. Discover and Suggest already plan around it; enforcing it elsewhere is a new rule and needs its own tests.
