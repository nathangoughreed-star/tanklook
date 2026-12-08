# LI1: loading indicators for every wait (R339, 2026-12-08)

Nathan's ask: "loading icons for everything that takes time ... we should show something loading rather than just a hung screen."

## What was built

- `src/shell/busy.tsx`: one shared indicator in the BuildingBar's hand-drawn wave style. `Busy` (role=status, aria-live, aria-busy, text label), `LoadFailed` (role=alert, text, Retry button, and "Reload the page" after a second failed Retry), and `runBusy(label, fn)` / `busyBegin(label)` for actions: they announce the wait, yield one painted frame, then run the work.
- Timing rule: nothing for the first 300 ms (a CSS `animation-delay`, so it also counts down while the main thread is stuck and a wait shorter than 300 ms never shows), then the wave and the label; after 3 s a second line "Still working. This is taking longer than usual." Reduced motion: the wave is still, the fade is instant. Styles live in `src/shell/shell.css` (end of file), not a separate CSS file: a separate file was code-split into a lazy chunk and was not loaded when a lazy panel needed it (found in the first screenshot run).
- A new class prefix `gbwait` is used because `.busy` is already the legacy full-screen scrim in `src/style.css`.
- `src/shell/lazy.tsx` `lazyC(load, pick, label, floating)`: draws the indicator while the chunk loads; on failure draws "Could not load X. Check your connection, then try again." with Retry; the rejected promise is no longer cached, so Retry fetches again. All 11 lazy screens in `App.tsx` carry a label; screens drawn over the page (Maker, workspaces, print preview, animal chooser, assistant) use the floating variant at the top of the window.
- `src/shell/loading.tsx`: `BusyBar` (draws the latest open wait from the `app:busy` event) is rendered inside `BuildingBar`, so `App.tsx` layout is untouched (one-line label edits only).
- `src/render/viewer.ts`: a FULL rebuild (not a patch, not the live ground swap, not the first reveal) now announces "Updating the tank" and waits one frame so it can paint before the stall. It only does this while the last full build took more than 150 ms (so a fast terrain drag does not lose a frame); the default assumes slow until one is measured. No pixel or quality change.
- Wired through `runBusy`/`Busy`: examples chunk fetch (Open > Example tanks, peek), Share link creation, Download picture (PNG export), Discover "Looking for designs that fit" and the pair view "Looking for two designs" (were plain text, now the wave plus a long-wait line).

## Inventory (typical durations are rough; "measured" = this lane, "PX2" = prior lane, others are estimates)

| Wait | Typical | Before | Now |
|---|---|---|---|
| Lazy screens (Maker, Print, Settings, Preferences, Constraints, Discover, workspaces, animal chooser) first open | under 100 ms on a good line; seconds on mobile/slow (measured on a 4.5 s-latency line: 4.9 s) | blank | indicator after 300 ms; long line after 3 s |
| Same, fetch fails (offline, flaky) | forever | blank panel with title | error + Retry (measured offline, Retry after reconnect 0.5 s) |
| Full viewer rebuild (edit that changes the scene key, Discover preview, preset) | 0.65-1.8 s (PX2); 4-25 s at 4-6x CPU throttle | frozen frame | "Updating the tank" painted first (event seen in the run; see limits) |
| First load / new tank reveal | seconds (shader links) | "Building the tank" after 1 s (existing) | unchanged |
| Discover / generated alternatives | 0.1-0.5 s normal; 10+ s at 6x CPU | plain "Looking for..." text | wave + text + long-wait line |
| Example scene open | fetch of scenes chunk 50-500 ms; slow line seconds | silent | indicator while the chunk loads; the old legacy dialog (panels.ts `whileOpening`) already says "Opening ..." |
| Open a saved tank / file / link | under 300 ms mostly | the reveal bar covers the rebuild | covered by the reveal bar and the full-rebuild line; not wrapped separately |
| Share link | 20-200 ms | silent | indicator if over 300 ms |
| Download picture (PNG) | 0.3-1.5 s | silent | "Preparing the picture" |
| Plant worker (items.ts) | 65-350 ms per build, background | invisible, no UI wait | not covered: it never blocks the UI |
| Species photo art (photofish.ts) | image decode, per picture | pictures pop in | not covered: pictures have placeholders already; no blocking wait |
| Price chart / history panels | not measured | n/a | not covered: not measured as slow; they are in lazy screens already covered by lazyC |
| Assistant (private, `?assistant` only) | model call, seconds | "Working..." in its own box | already says so; only its lazy load is now covered |
| AqAdvisor check | seconds | already says when it cannot check | unchanged |
| Print preview | lazy load plus layout | blank | lazy indicator; layout stall not separately covered |

## Not covered and why

- Main-thread stalls inside a single task (the rebuild itself): the page cannot paint during them. The wait line is painted one frame BEFORE the work and its 300 ms delay is a CSS animation, so the browser can show it even while the thread is busy where it composites opacity; the wave's own motion cannot run during the stall (the wave is still then). I did not capture a styled rebuild screenshot: the screenshot request itself blocks during the stall, so the capture only worked in an early run (before the stylesheet fix) and not after. The `app:busy` events are in the timings file (on/off pairs for each rebuild).
- Open saved / open file / import: no separate wrapper; the reveal bar and rebuild line cover the visible stall.
- Plant worker, photo art, assistant model call, AqAdvisor: see table.
- Not measured on a real phone; the 390x844 shots are emulation.

## Verification

- `npx vitest run test/li1-loading.test.ts`: 6 pass (lazyC loading to loaded; failure to error + Retry to loaded, load called twice; second failed Retry offers reload; thresholds; long-wait line only after 3 s; runBusy announces, runs after the yield, clears once). Not the full suite.
- `npm run build`: passes; cold-load total 1281 KB gzip, budget 1350 KB. I had no same-day main build to diff against (the only other dist on disk is from Nov 30 at 1304 KB, not comparable); the added code is about 3 KB source, estimated well under 1 KB gzip.
- Screenshots on a local production build (vite preview, headless Chrome over CDP, fresh temp profile, cache disabled; slow line = 4.5 s latency 20 KB/s; offline mode for the failure; CPU throttle 6x for Discover): `scripts/li1-shots.mjs`.

## Screenshots (`research/screens/LI1/`)

Desktop 1400x1000 (`d-`) and phone 390x844 (`m-`):
- `*-1-lazy-panel-loading.jpg`: Settings loading (wave + "Loading Settings")
- `*-2-lazy-panel-long-wait-line.jpg`: same after 3 s, with the still-working line
- `*-3-lazy-panel-loaded.jpg`, `*-5-lazy-panel-after-retry.jpg`: loaded
- `*-4-lazy-panel-failed-retry.jpg`: Constraints offline: error + Retry
- `*-6-discover-N.jpg`: Discover "Looking for designs that fit" (`d-6-discover-1` of the final run shows the waiting state in a different run than the others; later frames show the result)
- `*-7-rebuild-after-show-another-N.jpg` (desktop): Show another waiting
- `*-8-open-dialog.jpg`, `*-9-example-loading.jpg`: Open > Example tanks on the slow line (picture tiles still loading)

## Raw data

`research/chatgpt/data/LI1-loading-indicators/timings-d.json` and `timings-m.json` (watcher times, `app:busy` on/off events with page timestamps, chunk and retry timings). Not saved: per-frame timings of the rebuild stall at 1x CPU (PX2 has those).

## Measurement record

1. Commit: see the queue entry (branch `li1-loading-indicators`, based on origin/main 01a52963f); no baseline benchmark.
2. Config: local production build, headless Chrome (SwiftShader), 1400x1000 and 390x844, default quality.
3. Individual measurements: the two timings JSON files.
4. Reproduce: `npm run build; npx vite preview --port 4391; URL=http://localhost:4391/ node scripts/li1-shots.mjs [mobile]`.
5. Limits: single run each, no A/A; throttled network and CPU are emulation; rebuild indicator not captured styled; no cold-load A/B.
