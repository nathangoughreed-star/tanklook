# QA36 (R365): longer blend sliders, typed percents

Nathan 2026-12-13: "this slider is way too short. also everytime theres a slider with a percent, make the percent directly editable too."

## What changed
- Test dish blend sliders: at the dish's 390 px side panel (and a 412 px phone) the grain row now puts the slider on its own full-width line under the kind and the percent (CSS container query on `.blend2`, `src/shell/shell.css`). Share sliders went from about 31 px to about 347 px wide (desktop) and 28 px to 344 px (412 px viewport). Wide hosts keep the one-line row.
- One shared piece, `src/shell/pctEdit.tsx`: `PctEdit` (the readout turns into a number box on click or tap; Enter or leaving the box commits, Escape cancels, Up/Down arrows step, the % sign stays) and the pure rules `parsePct` (parse, clamp to min/max, snap to step) and `pctOf`. It calls the same setter a drag calls, so renormalizing is unchanged: typing 70 for Sand made Gravel 30 (checked in the page).
- Escape inside a percent box no longer closes the dish (`testDish.tsx` ignores it from a `.pctedit` target).

## Percent sliders made editable
See the report for file:line. Autodetect in `SliderRow` (scape.tsx): any row whose readout is exactly "N%" with N equal to the slider value is editable (covers Roughness, Flow, Amount, and the other scape rows that read that way).

## Left alone (follow-up, no percent shown or not a plain percent)
Fish stand out (settings, shows 0-100 without %), Water level (inches), Condition and Room light (words), Air valve (word), camera sliders, light layout, gear card stats, quick prefs, legacy ui/panels.ts (not mounted by the new shell).

## Verification
- `npx vitest run test/pct-edit.test.ts test/gb1-blend.test.ts test/s7-scape-plants.test.ts`: pass. `npm run build`: pass (cold-load 1296 KB of 1350 KB).
- Scripted headless Edge (`scripts/qa36-shots.mjs`, browser lock taken and released): before/after at 1400x900 and 412x860, typed 70, Escape cancel. Pictures in `research/screens/QA36/`.
- Not verified: real touch keyboard on a phone, screen reader output, the other editable sliders in the browser (build and types only).
