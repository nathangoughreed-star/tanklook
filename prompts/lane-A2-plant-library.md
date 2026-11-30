Read HANDOFF.md first, especially the "Lane A: 3D plants" section, the "Coordinator protocol" paragraph and the Roadmap.
You are lane A2 (plant library) in the worktree ../Glass-Box-plants3d on branch plants3d (fast-forward it to origin/main
first), launch config `plants3d`, port 5283.

Work unit: grow the plant library on the 3D plant generator that is now live (render/plant3d.ts, data PLANT3D in
art/plants.ts). Today there are seven types: java fern, Amazon sword, carpet, anubias, vallisneria (`grass`), stem,
red stem. Every one already gets per-plant variation from its seed (leaf count, width, length, rise, droop, stalk
thickness, tint) and a per-plant share of the water current (sway: straight up as likely as bent over, scaled by the
species' `sway`). Nathan approved all of that (2026-10-14). Every new plant must get the same treatment: new data, not
new code paths, unless a form truly needs one.

1. Crypts first (Cryptocoryne wendtii-like rosette: short, wavy, brown-green to bronze leaves). A new plant type is
   more than PLANT3D data: add the variant to the plant LIBRARY in scene/items.ts (label, hint, size range), to
   PlantType + PLANT_ASPECT, and give it a card drawing in drawPlantCard (the card stays the fallback and the picking
   size). Check that the Aquascape panel lists it and that it saves and loads (scene/validate.ts accepts it).
2. Then propose a short list of further species to Nathan, with pictures, before building them. Candidates: Monte
   Carlo / HC as a second carpet, dwarf sagittaria (grassy carpet), Bucephalandra, Java moss on wood/rock, Rotala
   (fine-leaved stem), Ludwigia (broad red stem), Cryptocoryne balansae (tall crinkled), Echinodorus 'Ozelot'
   (spotted sword), floating plants (red root floaters, salvinia) at the water line. Say which need a new form
   (moss, floaters) vs data only.
3. For each species: card vs 3D sheet at the default framing (shots/cap.js in the worktree does card-vs-3D pairs;
   rows of 10 with different seeds show the variation), and ask Nathan for a verdict WITH the pictures before rolling
   on. Every question about a plant comes with its picture.
4. Keep the starter sets in mind: once a species passes, ask whether it should appear in the Dense planted / other
   starter sets (scene/items.ts scatter mixes).

Files you own: art/plants.ts, render/plant3d.ts, the plant branch of render/items.ts, the plant entries and plant
scatter of scene/items.ts (lane E is done, so it is free; check HANDOFF for any lane that has since claimed it).
No scene version bump without asking Nathan.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, git push origin HEAD:main, then
git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Stage by path, never commit -a. Add your own dated
section at the top of HANDOFF.md (or extend the "Lane A: 3D plants" section).

Coordinator protocol: message the coordinator session local_e1923781-40bc-48d3-84f3-ed380e471779 (send_message)
whenever work lands on main and when you are done: commit hash, what's still open, which files are free. When you
finish, preview_stop your dev server (the app allows only five preview servers per folder). Questions for Nathan stay
in your own chat.
