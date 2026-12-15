# R386: one Keep tree instead of scattered locks (design only)

Lane KT1, 2026-12-15. Nothing built, nothing turned on. Pictures are in `research/design/R386/`; the live mock is `R386/R386-keep-tree-mock.html` (open it with `#collapsed`, `#expanded`, `#phone`, `#fix` or `#blocker`; the tree in it is clickable).

Nathan's ask: put the lock toggles in the menu where you pick the kind of change (Discover), as a collapsible tree: Hardscape as a whole, or expanded into substrate and each item; Stocking the same, down to each animal. Already agreed: a kept item that blocks a needed change is named by the tool and never overridden silently; the tree applies to every change tool.

## 1. The five-line proposal

1. One **Keep** card on the Discover home (above Explore, Remix, ...). Collapsed it is one line naming what is kept; expanded it is the tree. The same card appears in every other change tool (Fix confirm, bundle apply, assistant), because the lock state is project state, not a Discover setting.
2. Tree: Tank > size, stand and lid, water; Hardscape > substrate, background, each stone; Plants > each kind; Stocking > each species; Equipment > each category. A padlock per row; a parent shows kept, part kept (outlined, "1 of 4 kept") or free.
3. **Parent kept = the existing per-tab Discover switch** (`discoverOn`), so a whole-kept Hardscape also covers pieces added later. A child kept = the existing per-item lock. No new lock engine; existing saved locks show up in the tree unchanged.
4. All today's scattered padlocks go (Tank card, tank picker rows, 32 per-product padlocks on Equipment, the Keep button in the piece editor, the "Keep the tank" link). A small read-only padlock stays on kept pieces and on the in-use gear row.
5. When a kept item is the reason nothing fits, or a Fix would change it, the tool names it ("Tank > Stand and lid") and offers "Release X" and "Skip"; it never changes it on its own.

## 2. Every lock control on screen today

Pictures a1 to a8 ring each control with the number in the first column (a6 shows Animals, which has none).

| # | Where | Label | Locks | File:line | Verdict and reason |
|---|---|---|---|---|---|
| 1 | Tank section, tank card (a1) | "Use this one for sure" | whole `tank` lock (size, room, water) | `src/shell/tank.tsx:121` | Moves to tree (Tank). Same lock, fewer places. |
| 2 | Tank picker, each row (a2) | padlock, enabled only on the in-use row (11 shown, 10 disabled) | the same `tank` lock | `src/shell/tank.tsx:433` | Removed. A disabled padlock on every row is clutter. |
| 3 | Hardscape and Plants "Placed" list (a3) | padlock icon next to a kept piece | none (indicator) | `src/shell/scape.tsx:65` | Stays, read-only: shows kept state while editing. |
| 4 | Piece editor (a3, a4) | "Keep" / "Kept" | piece uid, props look, size, pose, other (may move) | `src/shell/scape.tsx:129` | Moves to tree; "May move / Pinned" becomes the row's small option. |
| 5 | Equipment, every product row (a5; 32 on the Filter list alone) | padlock, "Use this one for sure" | gear model lock per category and item | `src/shell/equipment.tsx:68` | Removed from rows; tree has one row per category, in-use row shows a "Kept" pill. See question 1. |
| 6 | Discover, Whole tank mode (a7) | "Keep the tank" / "Let Discover pick a different tank" | session-only flag `tankFree`, plus drops a `tank` lock | `src/shell/discover.tsx:139`, `src/ui/discover/logic.ts:287` | Removed; Tank row in the tree, and the flag is saved (below). |
| 7 | Discover, beside Apply (a8) | "Keep" | locks what the card added: pieces, substrate, tank size | `src/shell/discover.tsx:150`, `src/ui/discover/logic.ts:145` | Stays, relabelled "Apply and keep"; writes into the tree. See question 2. |
| 8 | Discover header line | "1 kept, 102 open" (read-only) | none | `src/shell/discover.tsx:103` (`countText`) | Replaced by the Keep card summary. |
| 9 | Discover no-fit card | "Stop keeping the Oscar" (animals only, at most 4) | releases a roster or fish lock | `src/ui/discover/logic.ts:240`, `src/ui/infeasibleCard.ts:150` | Replaced by the named blocker card (section 6), for every kind of item. |
| 10 | Bundle apply and later edits | hint "parts are held like a kit start"; dialog "Unlock this locked item to continue"; light note "its fixture is fixed" | kit locks (tank, stand, lid, light, filter, heater), flagged `kit` | `src/shell/drawers.tsx:123`, `src/shell/files.tsx:52,117`, `src/shell/lighting.tsx:69` | Rows appear in the tree tagged "from your bundle". The dialog stays: kit locks also bind hand edits, ordinary Keep does not. |
| 11 | Compare, "Linked" | lock icon = views linked | not a Keep lock | `src/shell/compare.tsx:22` | Stays, unrelated. |
| none | Animals section (a6), This or that | no control at all | animals can only be kept by Apply and keep or the old UI | | Tree adds it (Stocking). |

## 3. The tree (what the data supports)

```
Keep (summary line: "Tank, Dragon stone 1, Honey gourami x2")
  Tank                      'tank' lock, groups dimensions / room (stand, lid) / water
    Size and shape, Stand and lid, Water
  Hardscape                 tabs 'hardscape' + 'substrate' switches
    Substrate               'substrate' lock (settings, terrain grid, patches, one unit)
    Background              'backdrop' lock
    Dragon stone (2)        group row, then Dragon stone 1, Dragon stone 2 (uid locks)
  Plants                    tab 'plants' switch
    Stem plant (15), Red stem plant (14), ... group rows; expand for single clusters
  Stocking                  tab 'animals' switch
    Neon tetra (14), Honey gourami (2, male) ...   roster lock per species
  Equipment                 no switch exists; parent toggle writes each row
    Light, Filter, Heater, CO2, Fertilizer ...     scene lock (light, filter, heater, stand colour) or gear model lock
```

- **States.** Free, part kept, kept. A parent is "kept" when its tab switch is off (whole area, later additions included) or every child is locked; "part kept" shows a ring and "1 of 4 kept". Parent state is always derived; the only new stored things are below.
- **Small options on a kept row**, hidden until kept: piece = "May move" (today's default) or "Pinned" (adds `position`); species = "Exactly N" (default), "At least N", "Species stays" (the three roster modes).
- **Defaults.** Tank starts kept, exactly as Discover treats it today (Nathan 2026-11-12); everything else starts free. Header buttons "Keep all" and "Release all".
- **Hand edits are never blocked** by Keep (locks bind tools only, as today); only bundle kit locks also bind hand edits.
- **New stored data.** One optional flag, `locks.tankFree` (tank explicitly released), so the Tank default survives saving and applies in every tool. Everything else reuses `locks.objects`, `locks.roster`, `discoverOn`, and the gear model.
- **Existing saved locks.** No migration: the tree is read from them. Roster locks show their mode; kit locks show "from your bundle"; a fish-uid lock (old UI only) shows its species as "part kept"; a lock whose item is gone is ignored by the tree (the engine already ignores it).

## 4. Phone

Same card, but it opens as the sheet's first block. Rows are 44 px tall with a 44 px padlock hit area and a 24 px chevron; indent is 12 px per level instead of 24; the small option pills (May move, Exactly N) are hidden until the row is tapped and then show as a line under the row (the mock hides them to save room, picture c-phone). Collapsed summary is one line that truncates. The tree scrolls with the sheet; the viewer shrinks to about a sixth of the screen while the tree is open so about ten rows fit.

## 5. What the engine does and does not honour per item today

Checked in code (not by running every tool). "Honours" means the tool cannot change a kept item.

| Tool | Per-item Keep | How |
|---|---|---|
| Discover: Explore, Remix, Refine, Fill gaps, Whole tank | **Yes**: pieces (by uid, by property group), substrate, backdrop, tank groups, light, filter, heater, stand colour, animals by species and count, plus the five tab switches | `confine` puts kept things back; `checkProposal` / `lockViolations` rejects the rest (`src/scene/discover.ts:92`, `locks.ts:140`, `scope.ts:77`) |
| This or that | Yes, but weaker: roster and tank are built around; pieces and gear are checked afterwards and a breaking design is dropped | `src/scene/pairGen.ts:152,179,220,442` |
| Suggest, "I like this one" | **Partly**: animals, gear picks and the tank steer the plan; kept hardscape, plants and substrate do not, they only veto the whole result ("This would change something you locked") | `src/demand/suggest.ts` wants, `src/ui/suggest.ts` `adoptTank` |
| System Evaluation Fix and Fix all, Notes "Fix these" | **No**: reads no locks at all (only bundle kit locks, through the store) | `src/shell/logic/noteFixes.ts`, `src/shell/systemEval.tsx` |
| Assistant (chat) edits | **No**: refuses only bundle kit locks | `src/assistant/execute.ts:89` |
| Bundle / deal apply | Warns and replaces a locked tank or gear ("Your locked tank is replaced") | `src/shell/logic/deals.ts:85` |

What cannot be done per item today, exactly:
1. **Fix, Fix all and the assistant ignore Keep.** A kept substrate can be deepened, a kept light swapped. Needs a "what it touches" list on each FixPlan and an assistant check.
2. **No tool names the blocker.** `lockViolations` returns a target id and a generic line ("A kept piece was removed"); the engines silently drop candidates. The only existing probe is Fill gaps (`candidates.ts:163`, "cannot be filled without changing something not kept"). The no-fit card gives one summary ("the tank (20 gal), 1 Oscar") and release buttons for animals only.
3. **Animals are kept per species and count, not per individual and not by sex.** Fish-uid locks exist in the engine with no UI; sexes are not part of a roster lock (`locks.ts` header). The tree stops at species.
4. **Equipment: only light, filter, heater and stand colour are enforced by Discover.** CO2, air, fertilizer, conditioner and the rest are carried to Suggest as wants and never checked. A multi-filter setup is one lock (`filter`), not per unit.
5. **Substrate and backdrop are single locks**; no split of substrate type from terrain from patches.
6. **Whole-area keep (`discoverOn`) has no control in the shell** (only read), and Equipment has no such switch.
7. **Tank keep is inconsistent**: the Tank card locks size, room and water; Apply and keep locks only `dimensions`; the Discover default is an unsaved session flag.
8. Position is pinnable in the engine (`position` prop) but the shell's Keep never sets it.

## 6. How the blocker message reads

- Discover, nothing fits: "**Nothing fits with what you kept.** No complete setup fits your limits while these two stay as they are: Tank (42 gal), Honey gourami (exactly 2). Releasing either one lets a design fit." Buttons: Release the Tank, Release Honey gourami, Open Keep. Nothing is changed (picture e).
- Fix confirm: "**This fix changes something you kept.** A glass top replaces the open top, which is part of Tank > Stand and lid." Buttons: Release Stand and lid, then fix; Skip this fix. The Keep tree sits beside it with the blocking row outlined (picture d).
- Assistant: the same two lines in chat, with the release as a button.
- How it finds the names: re-run the failed search with each kept group released in turn (the same bounded probe Fill gaps already uses, 800 ms budget), list the groups whose release makes a design fit; a Fix lists the tree nodes its plan declares it touches. Release writes one undo step.

## 7. Build steps, in order

1. `src/scene/keepTree.ts` (new, pure): build the tree from `TankSetup` + gear model; toggle a node (writes `lockObject`, `lockRoster`, gear lock, `discoverOn`); derived state; name resolver (target id to "Dragon stone 1", "Honey gourami", "Tank > Stand and lid"). `src/scene/locks.ts`, `src/scene/types.ts`: optional `locks.tankFree`, parsed in `parseLocks`. Test: `test/keepTree.test.ts` only.
2. `src/shell/logic/keepTree.ts` + `src/shell/keepTree.tsx` (new) and a block in `src/shell/shell.css`: the card and rows from the mock. Behind `?keeptree` (off).
3. `src/shell/discover.tsx`, `src/ui/discover/logic.ts`: put the card on the Discover home; `tankKept()` reads `locks.tankFree`; remove the link at `discover.tsx:139`; relabel the Keep button.
4. Blocker naming in the engines: `src/scene/candidates.ts` (leave-one-out probe returning named groups), `src/ui/discover/logic.ts` (`RunResult.blockers`), `src/shell/discover.tsx` and `src/ui/infeasibleCard.ts` (the card); `src/scene/pairGen.ts` notes.
5. Other tools: `src/shell/logic/noteFixes.ts` (`touches` per FixPlan) and `src/shell/systemEval.tsx` (card in Confirm); `src/assistant/execute.ts` (add `lockViolations` next to `kitViolations`); `src/shell/logic/deals.ts` and `src/ui/suggest.ts` (name the item).
6. Remove the old controls: `src/shell/tank.tsx` (121, 433), `src/shell/scape.tsx` (129, keep 65), `src/shell/equipment.tsx` (68; add the "Kept" pill on the in-use row).
7. Phone pass and the picture check against the mocks; turn `?keeptree` on after Nathan accepts.

## 8. Open questions for Nathan (recommendation each)

1. **Equipment padlocks.** Today any product, owned or not, in use or not, can be locked ("must use this one"). The tree keeps one row per category and holds the item in use. Remove the 32 row padlocks? **Recommend yes**: lock-an-item-not-in-use becomes Use it, then Keep; far less clutter.
2. **The "Keep" button beside Apply.** Keep it as "Apply and keep what was added" (one tap, writes into the tree), or drop it and let people use the tree after applying? **Recommend keep it**: it is a result action, not a standing toggle, and costs no space.
3. **Bundle parts.** Kit locks also stop hand edits today and ask "Unlock this locked item". In the tree they show as kept "from your bundle". Keep that extra protection and the dialog? **Recommend yes**, since a bundle price depends on those parts; the tree row just becomes the second way to release them.
