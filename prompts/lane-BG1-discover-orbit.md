# Lane BG1: in Discover, pan works but zoom and orbit don't (Coordinator 23, 2026-11-12)

Follow `prompts/lane-common-c20.md`, including the visual proof rule. Your chat is titled "BG1: Discover Orbit / Zoom Bug". Bug fix, top priority.

## Nathan (2026-11-12)
"I'm getting the bug in Discover mode where I can pan but not zoom or orbit."

He is on the live site, build 1866-1868. Discover is now the in-editor card (DQ10, `ui/discover/inline.ts`, preview drawn through `viewer.setPreview`); the header Discover button opens it (DQ13). The old A/B screen had a similar bug once: AB12, "frozen orbit / zoom fix". Read that HANDOFF section first; the cause may be the same pattern coming back. If anything is unclear, ask Nathan in your own chat which state he was in (card open? a preview showing? after Apply? Compare open?).

## Task
1. Reproduce it in the real app (Chrome driven by a script, as in `scripts/au1-lib.mjs` / `fx1-lib.mjs`):
   - open Discover;
   - test wheel zoom, left-drag orbit and right/middle-drag pan, using real CDP `Input.dispatchMouseEvent` events, not synthetic DOM events;
   - check each state: card open with no preview, preview showing, after Regenerate, Compare open, after Apply, card closed again;
   - record the camera (distance, angles, target) before and after each gesture.
2. Find the cause; likely suspects:
   - a pointer / wheel handler on the card or its overlay that eats events;
   - `preventDefault` on the canvas;
   - a camera lock from the preview or from AB9 / PS1 isolation;
   - `Store.frozen` or a "view locked" flag left set;
   - the preview viewport not getting the controls.
   Explain it in your report.
3. Fix it. Add a test where possible, at least for any flag or state the fix depends on, and a script that asserts the camera changes for zoom, orbit and pan in every state above.
4. Save before/after screenshots or a short frame strip under `research/screens/BG1/`.

## Done
1. Run `npm run build` and the full vitest in the foreground with a 600 s timeout, re-running failing files alone.
2. Add your HANDOFF section "BG1: ...".
3. Commit on your branch and rebase on origin/main.
4. Report ONCE to the coordinator with the sha, the cause, and the per-state results.
5. Stop Chrome / vite. Never end a turn with anything running in the background.
