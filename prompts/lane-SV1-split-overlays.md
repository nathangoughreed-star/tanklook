# Lane SV1: split view: each side gets its own overlays (Coordinator 23, 2026-11-12)

Follow `prompts/lane-common-c20.md`, including the visual proof rule. Your chat is titled "SV1: Split View Overlays".

## Nathan (2026-11-12)
"In split view, each side should get its own habitat check window, budget/cost window, and 'water set to' windows."

## Today
- Split view: View menu → Compare → "Split tank" copies the tank into a second, independent one beside it.
- The view overlays are single and global: the **Habitat check** tile (`src/ui/fullnessTile.ts`; starts minimized as of 1868), the **cost / budget** pill at top right ("$1,264 ◂"), and the **"Water: Set to 75 °F, pH 6.7 · Agreement …"** chip at bottom right. Find each one's source. Also check the **Checks** button at bottom (FX1) and say whether it should split too: if it reports per tank, split it the same way and say so.

## Task
1. In split view, show one of each overlay per side, positioned inside that side's viewport and reading that side's tank: its habitat check, its cost / budget, its water settings and agreement.
2. With a single tank, nothing changes.
3. Minimized / open state and any expanded details are per side, in this session only (the tile still starts minimized).
4. No overlap with the Discover card / pill (bottom right), the Map card (bottom left) or the toolbar (top left). At narrow widths each side's overlays may stack or shrink; check desktop 1280-1920 px wide with the panel open and collapsed. On phone, say what you did.
5. Clicking an overlay that edits something (e.g. "Set my space", the water chip's details) acts on that side's tank.
6. Tests for the per-tank wiring (each overlay reads the right tank). Screenshots under `research/screens/SV1/`: split view at 1500 px with all overlays, one side changed so the values differ, panel collapsed, and narrow.

## Collisions
- BG1 is fixing Discover camera controls (`ui/discover/inline.ts`, viewer camera code): stay out.
- VF-C2 is on ground rendering; CB1 on gear / backdrops. Stay out of `render/`, except the viewport layout if you must.

## Done
1. Run `npm run build` and the full vitest in the foreground with a 600 s timeout, re-running failing files alone.
2. Add your HANDOFF section "SV1: ...".
3. Commit on your branch and rebase on origin/main.
4. Report ONCE to the coordinator with the sha and the screenshot paths.
5. Stop Chrome / vite. Never end a turn with anything running in the background.
