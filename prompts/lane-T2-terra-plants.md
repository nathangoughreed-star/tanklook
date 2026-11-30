Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the T2 row and the other running
rows) and its "Coordinator protocol" paragraph, "Lane A: 3D plants", "Lane A2: plant library" and "Plant growth"
(GR1-GR4: Growth slider, emersed forms, GPU reveal, worker prebuild). Then reference/roadmap/TankLook_Roadmap.txt
(Release 1, section 3 "First terrestrial asset batch", and the plant follow-ons in section 6). Memory:
shared-folder-commits.md, perf-ab-alternate-frames.md, push-live-is-fine.md.

You are lane T2: terrestrial plants. Worktree C:\Users\nreed\Glass-Box-terra-plants, branch terra-plants, launch config
`terra-plants`, port 5653 (npm ci is already done). First git fetch + merge origin/main.

Build, each with growth (Growth slider, GR3's timeline speed), working above water (no haze, upright, dry look) and
planted on any ground or tied to hardscape where it's an epiphyte:
Batch 1 (roadmap P0/P1, terrestrial): pothos (trailing / climbing, can run along branches and down the glass), bromeliad
(rosette, can sit on wood / cork like an epiphyte), tropical fern (fine fronds, midground mass), fittonia (compact,
patterned foreground), sphagnum moss (cushions / coverage, like java moss but dry), a flexible vine (connects branches
and climbs the back wall).
Batch 2 (roadmap section 6, aquatic follow-ons, only where existing assets don't already cover the growth form): Monte
Carlo carpet, dwarf hairgrass, hornwort, Anacharis.
Keep GR1's guarantees: old files / starter sets draw exactly as before (the triangle test stays green), a growth drag step
stays cheap on GR4's GPU reveal, the worker prebuild covers the new species. Add them to the plant library.
Pictures before shipping: each new species at growth 0 / 0.5 / 1 in a dry terrarium (batch 1) or a planted tank (batch 2),
front and 3/4. Wait for Nathan's verdict per species. Every question about a plant comes with its picture.

Files you own: art/plants.ts, render/plant3d.ts, the plant branch of render/items.ts, the plant entries of
scene/items.ts LIBRARY. Running at the same time: T1 (dry ground: substrate types, ground build in render/build.ts,
render/scatter.ts, the Substrate panel), T3 (dry hardscape + anchors: non-plant render/items.ts, stone / wood / cave
entries of scene/items.ts, scene/anchors.ts; if pothos / vines should follow branches, use T3's anchors once they land,
and ask the coordinator), T4 (aquatic roster), FM (fish mesh merge). Keep out of their files; merge origin/main often.
No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main (each batch) and when you are done, send_message to the
coordinator, session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed,
what's still open, and which files are now free. Questions for Nathan stay in your own chat.
