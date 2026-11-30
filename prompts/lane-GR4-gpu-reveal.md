Read HANDOFF.md first: "Plant growth" (top), especially GR1 landed, GR2 landed and "Next (Nathan 2026-10-15): GPU
reveal + background prebuild"; the current-lanes table in "Parallel lanes (2026-10-13)" (the GR4 row) and its
"Coordinator protocol" paragraph. Memory: shared-folder-commits.md, perf-ab-alternate-frames.md.

You are lane GR4 (plant growth, part 4: speed) in the worktree C:\Users\nreed\Glass-Box-plants3d, branch plants3d,
launch config `plants3d`, port 5283. First git fetch + merge origin/main (npm ci if package-lock.json changed).

Nathan's decision: "Go with the GPU reveal plus background prebuild."
1. GPU reveal: move revealPlant into the vertex shader. Every vertex already carries its growth tag (a, w, anchor,
   piece, place); a per-plant growth uniform hides / shrinks what hasn't grown yet, and also carries GR2's per-vertex
   form switch (em + cut: which of a leaf and its emersed twin shows at a growth). Then a Time or Growth drag touches
   no geometry: aim for well under 1 ms per plant per step (today 1..5 ms, carpet 5 ms, ~80 ms a step on a 32-plant
   tank). The plant's lit material (lighting.ts patches) must keep working; bendPlant (once per water level) stays.
2. Background prebuild: build each plant's full-growth extras in idle time (requestIdleCallback / small time slices)
   after load and when the Plants panel opens, so the first drag is warm (today the first growth of a plant costs
   200..350 ms on the busy machine). Never block a frame by more than a few ms.
3. Then simplify GR3's growStep stagger in src/ui/panels.ts, which the prebuild makes unnecessary.
Guarantees: old files / starter sets draw exactly as before (the triangle-for-triangle test stays green; the shader
path must produce the same visible triangles as the CPU path at every growth); incrementalCheck 0 differ; AR export
(render/arUsdz.ts) and the PNG export still show the grown plant (they can't run your shader: give them the CPU
reveal). Measure growth drag, Time drag and first-drag cost on the 61-plant dense starter with alternate-frame A/B, and
show Nathan the before/after numbers.

Files you own: render/plant3d.ts, the plant branch of render/items.ts, the plant growth uniform in render/lighting.ts
(small hook only), and growStep in ui/panels.ts. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Update the "Plant
growth" section of HANDOFF.md. When you finish, preview_stop your dev server. Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
