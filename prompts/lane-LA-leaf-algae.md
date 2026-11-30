Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the LA row) and its "Coordinator
protocol" paragraph, lane AL's section (Condition slider, render/algae.ts, its open items) and the "Plant growth"
section (GR4's GPU reveal: plant materials and the per-plant growth uniform). Memory: shared-folder-commits.md,
push-live-is-fine.md.

You are lane LA: lane AL's two open items. Worktree C:\Users\nreed\Glass-Box-leaf-algae, branch leaf-algae, launch
config `leaf-algae`, port 5673 (npm ci is already done). First git fetch + merge origin/main.

1. Algae on plant leaves, driven by the existing Condition slider (Pristine .. Neglected): diatom dust and brown film
   on older / lower leaves first, then green spot and hair algae on slow growers (anubias, buce, java fern) and on lit
   upper leaves, black beard on leaf edges at Neglected. Fast stem plants stay cleanest. Display only, all uniforms
   like AL (dragging never rebuilds), and it must work with GR4's GPU reveal (the per-plant growth uniform; prebuilt
   geometry). At Pristine the plants render exactly as before (pixel diff).
2. The glass film on bowl tanks: AL's glass blotches / spot algae don't show on bowls; make them follow the bowl's
   curved glass the same way they do on panes.
Pictures before shipping: the planted and betta-bowl examples at Pristine / Middle / Neglected, whole tank and a close
crop of the leaves / bowl glass; wait for Nathan's yes.

Files you own: render/algae.ts, the plant material hook in render/plant3d.ts (a uniform / shader chunk, not the
geometry), the bowl glass film. If you need a hook in render/lighting.ts (the Tube lights chat is there) or in
render/items.ts (lane SG), ask the coordinator first.
Running at the same time: lane PL (progressive first load: render/viewer.ts first-picture path, render/build.ts
buildTank order, a load hint in index.html / style.css), lane SG (stone grain: render/items.ts solidMaterial / GRIT)
and lane SS (scape styles: scene/items.ts starter section, scene/starter.ts, the layout picker). Keep out of those;
merge origin/main often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
