Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the PL row) and its "Coordinator
protocol" paragraph, the "Efficiency review" section and lane EF1's section (startLinks, frostCull, the responsive-wait
attempt that changed ~950 crack-edge px on paludarium). Then research/efficiency/E1-perf-baseline.md. Memory:
shared-folder-commits.md, perf-ab-alternate-frames.md, push-live-is-fine.md.

You are lane PL: the progressive first load. Worktree C:\Users\nreed\Glass-Box-progressive-load, branch
progressive-load, launch config `progressive-load`, port 5633 (npm ci is already done). First git fetch + merge
origin/main.

Nathan (2026-10-15): "can we have the initial load up slowly build the tank piece by piece as it renders, to sort of
function like a progress bar but visually the tank being built?"

Today, after EF1, a cold first visit still blocks the page for ~10 s (fresh profile, Windows / D3D11) while shader
programs link, then shows the whole tank at once. Each part has its own programs: room / stand / glass / water /
substrate link fast, hardscape (solidMaterial + GRIT) is the slowest (3-14 s), then plants, fish, corals.

Build:
1. Never block the page: poll the programs' link status (KHR_parallel_shader_compile / three's compileAsync or
   renderer.properties program isReady) instead of waiting for all of them.
2. Reveal the tank part by part as each part's programs are ready, in a pleasing order: room + stand, glass + water,
   substrate, hardscape, plants, animals. Each part fades or grows in over ~200-300 ms (no pop), and a part never shows
   with a half-linked or fallback material. A small, unobtrusive hint ("Building the tank…") can show until the last
   part is in; it disappears for warm loads.
3. Warm loads (programs cached, ~0.6-3.4 s) must not get slower or show a needless animation: if everything is ready
   within ~150 ms, just show the tank.
4. The final picture must be identical to today's (pixel diff on every example + split after the reveal finishes).
   EF1's responsive-wait attempt changed ~950 crack-edge pixels on paludarium for an unknown reason; find the cause
   (likely the draw order or a program variant picked before its uniforms / defines were final) rather than accept it.
5. Applies to the first load and to opening an example / a file; ordinary edits stay as they are.

Measure with scripts/cold-ab.mjs (EF1's) and scripts/perf-baseline.mjs: time to first visible part, time to last part,
total, warm-load time, before / after, interleaved. Show Nathan a short screen recording or a strip of frames of the
reveal (SendUserFile) and wait for his yes on the look before pushing. Questions about how it looks come with pictures.

Files you own: the first-picture / startLinks path in render/viewer.ts, the part grouping in render/build.ts (buildTank
order / tagging only), a small load hint in index.html / style.css. No scene version bump. Your "Tube lights" chat
neighbour works in the main checkout on lights; keep out of render/lighting.ts.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
