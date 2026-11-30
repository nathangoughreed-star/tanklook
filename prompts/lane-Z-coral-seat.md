Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with its current-lanes table (the Z row) and the
"Coordinator protocol" paragraph, then lane E (live rock + corals), lane I (reef polish, example refresh: how the
example thumbnails are re-shot) and the commit ea2603a ("Snails stay off coral; generated reef corals seated on the
rock's real surface"). Memory: shared-folder-commits.md, push-live-is-fine.md.

You are lane Z: corals sit ON the rock, never floating over it (Nathan 2026-10-14: "tell it to go"). Worktree
C:\Users\nreed\Glass-Box-coral-seat, branch coral-seat, launch config `coral-seat`, port 5563 (npm ci is already done).

Background: ea2603a added seatCorals (render/items.ts, set as seatHook.corals in scene/items.ts). It drops each raised
coral onto the real top of the rock under it (a downward raycast), but only when a layout is GENERATED (the Reef
starter set). Two gaps:
1. src/examples/reef.json was saved before that fix: its 10 raised corals keep the old lift values guessed from the
   rock's bounding box, so they may float.
2. A coral the user drags / drops onto rock (src/interact/pointer.ts, the lift handling) isn't seated at all.

Do:
1. Measure first: open the Reef example, and for each raised coral report the gap between its base and the rock
   surface under it (the same raycast). Render close-ups of the worst ones and send Nathan before pictures.
2. Re-seat the example's corals (run the seating, save the example JSON with the new lifts), and re-shoot reef.jpg
   with lane I's thumbnail steps. No other example changes.
3. Seat on drop: when a coral is dropped (or moved) onto rock, its lift comes from the same raycast so it rests on the
   surface (slightly into it, as seatCorals does); off rock it goes to the ground. Snails still stay off coral (keep
   ea2603a's rule). Undo must restore the previous position in one step.
4. Tests: seating a coral over a tipped rock gives a base within a few mm of the surface; drop-on-rock / drop-on-sand.

Files: you own the coral seating in src/render/items.ts (seatCorals) and src/scene/items.ts (seatHook), the coral drop /
lift handling in src/interact/pointer.ts, and src/examples/reef.json + reef.jpg. Other running chats: lane X and lane
F2 (fish files), lane W (Android: style.css, ui/panels.ts, manifest), the African dwarf frog chat (herps files,
species.json). Keep out of those. No scene version bump.

Show Nathan before/after pictures (same view, close-up) and wait for his yes before pushing. Questions about a model or
view come with pictures (SendUserFile), per CLAUDE.md. Subagents run on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
