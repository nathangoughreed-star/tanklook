# Stock photo shots: record (R269, lane SP1)

Taken 2026-12-02 on worktree code at Build 3878 (origin/main was 3888 by the end). None of OM1 / FA1 / SD2 / SQ1 / TV1 had landed in this code, so redo the shots after they land.
Reproduce: dev server, then `powershell -File scripts/lowprio.ps1 node scripts/sp1-shots.mjs url=http://localhost:PORT/ ids=01,02` (specs: `scripts/sp1-specs.mjs`; contact sheet: `python scripts/sp1-sheet.py`).
Equipment (filter, heater, CO2, air) is hidden on purpose in every shot; redo with it shown once SQ1 lands if wanted.
Known leftovers: 01 still holds one nerite and 07 was not re-rendered after its brightness bump (a later run saved only 02); 02 may still show an otocinclus in the scene JSON of the older render.

## Tool bugs hit (not fixed here, for the coordinator)
1. The first scene built after a page load draws blank; needs a throwaway warm-up build (the script does it).
2. The canvas takes ~9 s to redraw after `store.replace` on this machine; a shorter wait screenshots the previous scene.
3. `applyCount` puts a nerite snail and an otocinclus mid-water / at the surface (not on the floor or glass) in a static headless scene.
4. Quick-aquascape `iwagumi` stones come out small (needed a 2x size pass); planted layouts all share one palette (red rotala + green stems), so planted shots look alike unless the layout changes.
5. Export PNG crops to content, so a whole-room shot needs a full-viewport screenshot instead (the script hides the UI with injected CSS).
6. Moonlight: `light.bright` 0.22 vs 0.38 showed no clear difference on a led-reef 20000 K light; brightness looks capped.
7. Some species end up stuck at the surface edge in starter layouts (hatchetfish clump in shot 05).
