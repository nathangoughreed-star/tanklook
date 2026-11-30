Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the SS row) and its "Coordinator
protocol" paragraph, and lane SD's section (per-layer streams, stepped density sliders, STYLES ranges, the hand-edit
warning, and its notes: new styles add a STYLES row plus layer('hard') / layer('plant') branches; the composition
dropdown plugs into Style.foci). Memory: shared-folder-commits.md, push-live-is-fine.md, fish-art-not-cartoony.md.

You are lane SS: new scape styles + a composition dropdown (the plan from the "Aquarium scape archetypes and density"
chat). Worktree C:\Users\nreed\Glass-Box-scape-styles, branch scape-styles, launch config `scape-styles`, port 5663
(npm ci is already done). First git fetch + merge origin/main.

Today's layouts: bare, river stones, driftwood, dense planted, iwagumi, swamp, reef.
1. Add four planted styles, each with its own materials, species pool, rules and STYLES density ranges:
   - Nature Aquarium (Amano): wood and stone together on a natural slope, mossy wood, mixed plants, an open midground.
   - Dutch: little or no hardscape; terraced "streets" of stem plants with strong colour contrast; no carpet.
   - Jungle: thick and wild, tall vals and crypts, floating plants, roots; little visible substrate; dim look.
   - Forest: many thin upright wood pieces like trunks, moss canopy, a fine carpet, often a sand path.
2. A Composition dropdown under Start from: Any (default), centred mound, one side (triangular), U / concave, V / two
   islands, scattered. It plugs into Style.foci and works with every style (iwagumi, nature, dutch, jungle, forest,
   reef...). Shuffle keeps style, composition and density stops; SD's hand-edit warning still applies.
3. Each style at Sparse / Medium / Packed should still read as that style; animals follow SD's bioload cap.
Pictures before shipping: every new style x three compositions at Medium, front view, plus one Sparse and one Packed
each; send them with SendUserFile and ask Nathan for a verdict per style.
Optional, ask Nathan first: biotopes (Amazon blackwater, Malawi rockwork, SE Asian stream) and marine sub-styles (wall
reef, arch, mixed reef, soft-coral garden, lagoon / seagrass, FOWLR) as a second batch.

Files you own: scene/items.ts starter section, scene/starter.ts (STYLES, layer branches, Style.foci), the layout picker
in ui/panels.ts / index.html, new tests (each style + composition generates within bounds, same seed = same layout,
density stops behave like SD's).
Running at the same time: lane PL (progressive first load: render/viewer.ts first-picture path, render/build.ts
buildTank order, a load hint in index.html / style.css), lane SG (stone grain: render/items.ts solidMaterial / GRIT)
and lane LA (leaf algae: render/algae.ts, render/plant3d.ts). Your "Tube lights" neighbour works in the main checkout
on render/lighting.ts. Keep out of all of those; merge origin/main often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
