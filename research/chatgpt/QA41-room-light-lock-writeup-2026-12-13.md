# QA41: Room light asked to unlock the bundle's light (R374), 2026-12-13

**Asked (Nathan, 12-13):** "I get this warning when I tried to lower room lighting. Its a bug pls fix". Dragging View > Room light on a bundle tank opened "Unlock this locked item to continue ... the light".

## Cause
The bundle lock on `light` holds the whole `tank.light` object (`gearPart(t, 'light')` in `src/scene/locks.ts`). The Room light setting is stored in that same object (`light.room`, `light.roomAuto`, see `scene/roomlight.ts`), so the kit gate (`Store.update` -> `kitViolations` -> `lockViolations`) saw "the light changed" on every slider move. Room light is the room's lighting, not the fixture.

## Fix
`gearPart(t, 'light')` now leaves out `room` and `roomAuto` (the fixture's count, type, watts, kelvin, height, mount, product, ... still count). `copyGear(.., 'light')` (used when Discovery restores a held light) keeps the person's room light instead of overwriting it. No flag; correctness fix. Changing the light item itself still opens the unlock dialog.

## Audit of the View panel
Camera presets and sliders (`store.cam`, view-kind, never gated), Room light (fixed), Auto reset (same field, fixed), Condition slider and presets (`tank.condition`, not in any kit lock), Wall / ceiling / wall colour / You-for-scale (`wall`, `person`; the kit lock holds only `tank`, `stand`, `lid`, `light`, `filter`, `heater`), Show toggles and Viewpoint map (viewer-only). None had the wrong guard; the audit test runs them with every bundle part locked and asserts no question.

## Evidence
- `test/qa41-room-light-not-locked.test.ts` (4 tests: room light/Auto never ask and the lock survives; a fixture change still asks; no lock violation for a room-only change; the rest of the panel never asks). Failed before the fix (3 of 3), passes after. Related: kitLocks, kitlight, qa2-lock-validator, qa2-lock-reports, qa25-kit-owned-mustuse, qa19b-kit-ownership all pass.
- Pictures (headless Chrome, `scripts/qa41-shots.mjs`): `research/screens/QA41/before-*` and `after-*`, desktop and 412 px.
- Queue entry and status: see the report; merged / live to follow.
