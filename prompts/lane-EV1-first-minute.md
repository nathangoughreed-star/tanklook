# Lane EV1: first minute: open on a living tank (request R214)

Model: Sonnet.
Coordinator: the chat that started you, named in your first message (today that is Coordinator 27). If none is named, report to Nathan.
Report ONCE: when ready to merge, done, or blocked.

**Worktree.** Work in your own worktree, never the shared folder: `git fetch`, then `git worktree add ../Glass-Box-ev1 -b ev1-first-minute origin/main`. Commit on your branch as each unit lands, and send the coordinator the sha.

**Before every push:** `npm run build`, plus only your own test files. No full vitest on this PC.

**Source:** the product evaluation of 2026-11-29, in `research/eval-2026-11-29/` (scorecard.html and reports 1-5). Agents produced it by driving the live site and the engine. Where the code disagrees with a report, the code wins; say so in your report.

**Size:** one work unit. Report its token cost with your result.

## Read first
1. `research/eval-2026-11-29/1-first-visit/REPORT.md`: the walkthroughs, problems 1-2 and the phone section.
2. `research/eval-2026-11-29/5-visual/REPORT.md`: the default scene graded D, and fix 1.
3. HANDOFF.md section "FD: front door". FD unit 2 is merged and has been live since build 3027: a docked landing, four doors, and the planted example behind the sheet on a first visit.

## Step 0: what does a stranger see? (before any code)
On the LIVE site, use a clean profile. Clear localStorage, including `tanklook.scene` and `tanklook.ui2.welcomed`. At desktop size and at 390x844, screenshot:
- the first frame
- the frame after each of the four doors

The two eval agents saw different things:
- **Visual agent:** a grey void with an empty tank, a heater and one angelfish.
- **First-visit agent:** doors that open a Tank settings form beside an empty box.

Work out:
- which of these is a true first visit, and which is a returning visitor with a saved scene;
- whether the planted-example landing shows up at all.

If FD unit 2 behaves as designed and the problem is only returning visitors, tell the coordinator before you go further.

## Goal
In the first 10 seconds, every visitor sees a finished, stocked, lit tank that passes its own check. One click puts them in the tank they want, and the tank fills the view, not a form.

1. **Doors land on the tank.** Blank, Example, animal-first and "I already have a tank" all open the tank view, with the panel closed or docked small. The settings form opens only when asked for. On a phone, the tank is never a strip 15% of the screen tall after a door.
2. **Returning visitors.** If the saved scene is near-empty (one fish, no scape), show the landing again rather than the bare box.
3. **Every house example passes its own check.**
   - Reef shows red "Problem": the royal gramma, firefish, watchman goby and turbo snails need a lid. Give it a lid.
   - Iwagumi shows amber Caution. Find the cause and fix the example, not the rule.
   - Add a test that fails if any house example is not green.
4. **Phone clipping.** "Notes" is clipped in the tab bar, and the Substrate/Objects and Stones/Wood tab rows are clipped.

## Done when
- Before and after screenshots, clean profile, desktop and phone, each door, saved in `research/screens/EV1/`.
- A test shows every house example green.
- All of it is seen on a named live build.
