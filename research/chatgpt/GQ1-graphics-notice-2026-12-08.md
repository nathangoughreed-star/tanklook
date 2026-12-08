# GQ1 (R338): "graphics lowered" notice, 2026-12-08

Nathan's ask: a small popup saying graphics were lowered (and how) to keep the framerate up; "if fish stop moving I want it to say that and why".
Status: queued (see queue entry in the lane report). Default quality behavior is unchanged; only an announcement was added.

## Reduction map (default flags)

| # | What is lowered | Trigger | Auto or setting | Visible before | Notice now |
|---|---|---|---|---|---|
| 1 | Pixel ratio while the camera moves (floor 50%; `govScale` kept for the next orbit), full ratio redrawn ~150 ms after stopping (`govStep`, `govRest`, `applyRatio` in render/viewer.ts) | Smoothed frame gap over 26 ms (`PO1_GOV_MS`) for 8 frames during continuous camera motion | Automatic | Only as a softer picture while moving | YES, kind `motion`, with the scale reached |
| 2 | Fish animation held still for the visit (`swimAuto`) | 12 more slow than fast sway redraws, a slow one costing over 50 ms (`SWIM_SLOW_MS`) | Automatic | Settings toggle label "(paused: this machine is too slow)", View menu "Another moment" shows | YES, kind `fish` |
| 3 | Fish swim, plant sway and caustics stop redrawing | 60 s with no pointer, wheel or key input (`CAUS_IDLE_MS`, `swayDue`, `causticsDue`) | Automatic | No | YES, kind `idle`; clears itself on the next input |
| 4 | Plant/fish sway redraw cadence slows (interval = 3x the measured redraw cost, between 33 and 200 ms) | Continuous, scales with redraw cost; no engage point | Automatic | No | NO: no discrete moment to announce; a sustained slow case ends in row 2 |
| 5 | Water mirror not redrawn while the camera moves (redrawn at rest) | Every camera-motion frame | Always on | Slight | NO: not a quality reduction that depends on load |
| 6 | Pixel ratio cap of 2 (`fullRatio`) | Every device | Always on | No | NO: constant |
| 7 | Performance level 1-3 (75/50/35% ratio, plain film; also stops sway, swim and caustics at level above 0) | Person moves the slider | User setting | Slider | NO by design (user chose it). Auto step-down exists (`autoStep`) but `AUTO_QUALITY = false` (Nathan 2026-11-13), so it never fires |
| 8 | Caustics back-off (rate halves, then holds still) | Slow machine | Gated by `AUTO_QUALITY = false`: dormant | n/a | NO: never engages |
| 9 | Fish swim / plant sway off | Person turned it off, or the OS asks for reduced motion (initial value) | User / OS setting | Settings toggles | NO: no "lowered automatically" notice, as asked |
| 10 | Tab hidden: browser stops frames | Browser | Browser behavior | n/a | NO: not app code |

Flag-only (not in the default app, no notice): `?po1=gov20` (governor budget 20 ms instead of 26), `?detail=1` (fish articulation detail by on-screen size, render/detailAlloc.ts), `?pl1=...` plant detail with the size/count gate `pl1Gate` (art/plantPL1.ts). The first two only change how early row 1 engages, which the notice already reports.

## Wording per kind (matches the mechanism)

- `motion`: "Picture sharpness lowered while you move. The picture is drawn less sharp (about N% of full) while the camera moves, because frames were taking too long. It sharpens again a moment after you stop."
- `fish`: "Fish animation paused. Moving the fish was making the tank redraw too slowly on this device (over 50 ms a frame, again and again), so the fish hold still for this visit. Turn Fish swim and roam off and on in Settings to try again."
- `idle`: "Animation resting. Fish, plants and the water shimmer hold still after a minute with no mouse, touch or key, so a tank left open does not keep working. Move the mouse or press a key and they start again."

Behavior: each kind shows at most once per page visit (state in memory, not saved); "Got it" dismisses; Settings > Graphics shows a "Graphics notes (n)" button once something has engaged, which brings the list back. Bottom right of the tank, 320 px wide max (phone: lifted above the tab bar), does not cover the tank's middle or the top controls. Nothing shows when nothing was lowered.

## What changed

- `src/render/viewer.ts`: `tank:quality` CustomEvent (`QUALITY_EVENT`) emitted from `govStep` (when scale < 1), the `swimAuto` switch, and the idle branch of `swayDue` (and its end in `noteInput`). No behavior change.
- `src/shell/logic/qualityNotes.ts` (pure logic), `src/shell/qualityNotice.tsx` (component + Settings button), one-line mounts in `src/shell/App.tsx` (next to `BuildingBar`) and `src/shell/settings.tsx`, CSS appended to `src/shell/shell.css`.
- Test: `test/quality-notice.test.ts` (5 tests: once per kind, dismiss/reopen, idle clears on input, nothing/user-setting/junk shows nothing, wording).
- Script: `scripts/gq1-shots.mjs`.

## Verification

- `npx vitest run test/quality-notice.test.ts`: 5 passed. `npm run build`: passed, 1281 KB of the 1350 KB cold-load budget.
- Screenshots on the local production build (headless Chrome, software GL, fresh profile): `research/screens/GQ1/`. On desktop the real governor stepped the picture down to 80% during a scripted orbit and the notice appeared from the real event (not synthetic).

## NOT covered / not validated

- The fish-paused and idle notices were not triggered live (they need a slow machine / 60 s idle); they are covered by the logic test only.
- The heavy-scene seeding (a planted example via local storage) did not load, so the orbit ran on the default empty tank in software GL, which was already slow enough to trip the governor; there is therefore no true "light scene, no notice" capture on a fast GPU. The light capture is a short 4 s orbit with no event fired.
- Phone shot (390x844): the governor did not step in during 24 s of scripted orbiting, so the `motion` event was dispatched by hand (SYNTHETIC, scale 0.64); the shot proves layout only. Desktop (1400x1000) is the real trigger.
- Screenshots: `research/screens/GQ1/desktop-0-before-orbit.png`, `desktop-1-notice.png`, `phone-0-before-orbit.png`, `phone-1-notice.png`, `desktop-2-light-no-notice.png`.
- Row 4 (cadence slowing) and rows 5-6 have no notice by choice.
