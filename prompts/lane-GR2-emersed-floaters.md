Read HANDOFF.md first: "Plant growth" (top: decisions, GR1 landed, "For GR2"), the current-lanes table in "Parallel
lanes (2026-10-13)" (the GR2 row) and its "Coordinator protocol" paragraph, plus "Lane A2: plant library" and "Lane A:
3D plants". Memory: shared-folder-commits.md, perf-ab-alternate-frames.md.

You are lane GR2 (plant growth, part 2) in the worktree C:\Users\nreed\Glass-Box-plants3d, branch plants3d, launch
config `plants3d`, port 5283. First git fetch + merge origin/main (npm ci if package-lock.json changed).

Work unit: act on the `overflow` kinds GR1 stored but didn't use (GR1 trails everything that reaches the surface):
1. 'emerge' (sword, ozelot, stem, stemred, ludwigia): past the water line the plant keeps climbing into the air instead
   of lying over, with an emersed leaf form (stiffer, rounder, darker, upright stems; sword leaves on long stalks), as
   far as the room above the water allows (lid / glass top / light: check what's above the line and stop below it, or
   lie over if there's no room). No water haze / refraction on the emersed part.
2. 'spread' (carpet, floaters, sagittaria): grows sideways along the ground / surface with growth (runners), not up.
3. New floating / surface species, each with growth: frogbit, water lettuce, and a lily form (tiger lotus: lily pads
   on long stalks reaching the surface, red leaves below). Add them to the plant library (Lane A2's data path) and the
   species data. Duckweed waits for instancing (not this lane).
4. Keep GR1's guarantees: old files / starter sets draw exactly as before (the triangle-for-triangle test must stay
   green); a growth drag step stays near a yaw step (measure on the dense starter, alternate frames); bending / emerging
   rebuilds once per water level, not per drag frame.

Pictures before shipping: every changed species at growth 0, 0.5, 1 in a full tank and in a half-filled tank (front
and 3/4 view), plus each new species. Send them with SendUserFile and ask Nathan for a verdict per species. Every
question about a plant comes with its picture.

Files you own: art/plants.ts, render/plant3d.ts, the plant branch of render/items.ts, the plant entries of
scene/items.ts, new species data. Lane GR3 runs at the same time (growth timeline: new scene/growtime.ts, a tank
setting, timeline UI rows); it only READS PLANT3D[].grow.speed. Don't touch its files; if you change the grow data's
shape, tell the coordinator first. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Update the "Plant
growth" section of HANDOFF.md with what landed and what's left. When you finish, preview_stop your dev server (the app
allows only five preview servers per folder). Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
