# VL1: live verification of GQ1 (R338) and LI1 (R339), 2026-12-08

Site: https://tanklook.com/, live build 5228 (`node scripts/live-status.mjs`: live 5228, 1ccdda51). Headless Chrome over CDP, fresh profiles, scripts `scripts/vl1-gq1.mjs`, `vl1-gq1b.mjs`, `vl1-li1.mjs` (copies of the lane scripts pointed at live). Desktop 1400x1000; phone 375 or 390 wide (emulation).

## GQ1 graphics notice (R338)
- PASS motion: `desktop-1-notice`, `phone-1-notice`. REAL trigger: orbit drag on the default scene with 4x CPU throttle; the governor fired `tank:quality` itself (80%, phone 80% then 64%). Light/no-reduction control: `desktop-2-light-no-notice` (no event, no notice).
- PASS idle rest: `desktop-3-idle-notice`, `phone-3-idle-notice`. REAL trigger: an example tank opened via File > Open > Example tank, then 70 s with no input. Notice text matches. (It also shows in `d-7-rebuild-after-show-another-1`.)
- PASS Settings "Graphics notes (1)" button: `desktop-4-settings-graphics-notes`, click reopens the notice (`desktop-5-notes-reopened`). Phone: NOT CAPTURED (script could not reach Settings via More after the example loaded; `phone-4/5` show the wrong screen).
- NOT TRIGGERED fish-paused: 8x and 20x CPU throttle for 25 s on an example tank gave no `fish` event (`desktop-2-fish-paused-attempt`, `phone-2-...`); logic test only.

## LI1 loading indicators (R339)
Slow line (4.5 s latency, 20 KB/s) via CDP, cache disabled.
- PASS lazy loading: `d-1`, `m-1` (wave + "Loading Settings"); long-wait line `d-2`, `m-2`; loaded `d-3`, `m-3`. Chunk took 4.95 s on desktop.
- PASS failure + Retry: `d-4`, `m-4` (offline, "Could not load Constraints ... Retry"); after Retry `d-5`, `m-5` (1.0 s).
- PASS Discover "Looking for designs that fit": `d-6-*`, `m-6-*` (6x CPU throttle).
- Example chunk on slow line: `d-8`, `d-9`, `m-8`, `m-9`.
- "Updating the tank" bar: `app:busy` on/off events fired live for 8 full rebuilds (`data/timings-d.json`, `timings-m.json`), but the bar was not visibly captured: screenshots block during the stall (`d-7-*`, `m-7-*` show the post-stall state). Event-level PASS, visual NOT CAPTURED.
