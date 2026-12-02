# First-tank size budget audit (lane SZ1, 2026-12-02)

Budget check: `node scripts/size-budget.mjs` (gzip JS + CSS the first tank needs, limit 1350 KB).
Start: **1349 KB** (1 KB of headroom). End: **1235 KB** (115 KB of headroom). Nothing about behavior or look changed.

## What was moved or trimmed

| # | Change | Why it was in the cold path | KB saved (gzip, measured by rebuilding) |
|---|--------|------------------------------|------|
| 1 | `src/shell/lazy.tsx` (`lazyC`): Maker, Print (section + paper), Settings, Preferences, ScapeWorkspace, SectionWorkspace load on first draw | `App.tsx` imported them statically; they only draw when opened | 28 |
| 2 | `glbfish.ts`: GLTFLoader imported inside the `?glbfish` dogfood branches | A dogfood-only flag shipped the 43 KB (raw) loader to everyone | 12 |
| 3 | `drawers.tsx` no longer imports `openLimit` from `constraints.tsx`; `ConstraintsSection` lazy | The one-line helper dragged the whole Constraints screen (and `ui/suggest`) along | 7 |
| 4 | `ui/profileNow.ts` (`loadProfile`) split from `ui/demandPanel.ts`; `demand/ownedLabels.ts` (owned-gear keys, labels, pick markers) split from `demand/suggest.ts` | boot read the profile through the demand panel; `setupBrief` read 14 labels through the whole suggestion engine | enabling step for 5 |
| 5 | `shell/ideasButton.tsx` split from `shell/discover.tsx`; `DiscoverSection` and `AnimalDoor` lazy | `IdeasButton` is drawn at once, the Discover screen is not | 10 (with 4) |
| 6 | `shell/logic/discoverLite.ts` (ideas scope, door pick list) split from `shell/logic/discover.ts` | App, animals, section headers read two tiny helpers; the module pulled `scene/candidates`, `pairGen`, `breadth`, `reeval` (about 85 KB of source gzip) | 57 |
| | **Total** | | **114** (1349 to 1235) |

Every moved symbol is re-exported from its old module, so no other importer changed.

## How to find the next one

Per-module cost is not visible in the chunk table, because rolldown puts shared modules into common chunks (`ui-*`, `files-*`, `checks-*`). What worked:

1. `vite build --sourcemap --outDir <scratch>`, then gzip each `sourcesContent` entry per chunk to rank modules.
2. A static-import walk from `src/main.ts` + `src/shell/boot.tsx` (dynamic `import()` ignored) that, for every module, reports how much source would drop out of the cold graph if that module were removed ("dominated size"), and a shortest-path finder to a target module. A big dominated size on a small module means a one-line import is pulling a subsystem; split the helper out. (Scripts were scratch; recreate in 40 lines if wanted.)

## What is left (not done, in order of payoff)

- `render/build.ts` imports every body builder synchronously: snake3d, herp3d, lizard3d, spider3d, tarantula3d, snail3d (about 50-60 KB gzip) and coral3d, shrimp3d. A fish tank needs none. Needs an async `ensureBodies(species)` held before the first build, like `liveFish.holdBuild`; touches `build.ts` and, for shrimp, `fish3d.ts`, so it was left to the owners of those files. Tests that build herps directly would need to await it.
- `data/gear/*.json` (filters 18, lights 10, heaters 8, pumps 6 KB gzip) are read synchronously by validate/tech; lazy needs an async gear catalogue.
- `shell/equipment.tsx` (20) and `shell/plants.tsx` (18) are reached from `logic/workspace.ts` and `logic/plantcards.ts` for one helper each: same split pattern as above.
- `scene/reeval.ts` (34) is pulled by `shell/logic/tank.ts` and `tankDockLogic`.

## Checks run

- `npx tsc --noEmit`: clean.
- vitest: ownedGear, suggest, s10-discover, clickOpenShell, guidedShell, shellChecks (88 tests) pass. No full local suite.
- Dev server in the browser pane: shell boots, Tank, Settings, Constraints, Discover, Print, Preferences sections open, the tank Maker opens from Edit, "Ideas for Tank" button still appears, console clean.
