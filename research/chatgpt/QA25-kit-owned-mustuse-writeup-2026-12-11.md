# QA25: "I have this" / "Must use" on a kit tank (2026-12-11, R351)

## Asked vs done
Asked: close CH2 block 2 defect N1 (`setOwned(filter, aquaclear-30)` on a kit tank wrote `use: aquaclear-30` into the gear model while the design kept the kit's `generic` filter, silently). Done: both buttons now ask with QA19's existing break note; plus a floor so the plain `setOwned` can no longer split the model from the design.

## Behavior (cases)
| Case | Result |
|---|---|
| Own non-kit filter, Yes | kit released, filter in use on design AND model, owned; one undo restores the exact prior design |
| Own non-kit filter, Cancel | no change |
| Must-use non-kit filter, Yes | kit released, filter in use and locked; one undo |
| Must-use non-kit filter, Cancel | no change |
| Own / Must-use the kit's own item | silent, kit stays |
| Slot the kit does not supply (custom tank; air on a kit) | silent |
| Turning either off | silent |
| Light the kit supplies | asks (same as filter) |
| Plain `setOwned` on a kit tank (no UI) | owned list gains it, but in-use stays the kit's item (pinned CH2 test now plain `it`, passes) |

Wording: unchanged `breakNote` ("The <kit> comes with its own filter. Changing it makes this a custom tank, not that product. Continue?"), asked via `window.confirm` as for "Use".

## Files changed
- `src/shell/logic/equipment.ts`: `kitBreak` helper, `setOwned` floor, new `pickOwned` / `pickLock` (share one ask-then-release-then-use path).
- `src/shell/equipment.tsx`: Row's own / lock buttons call `pickOwned` / `pickLock`.
- `test/ch2b-challenge.test.ts`: pinned `it.fails` flipped to `it`.
- `test/qa25-kit-owned-mustuse.test.ts`: new (9 tests, table above).

## Verified
`npx vitest run` on qa25, qa19-*, ch2b-challenge (3 files, 29 passed + 1 unrelated expected fail), and eq2-equipment-tree, s6-equipment, myEquipment (33 passed). `tsc --noEmit` clean.

## NOT validated
No live browser click of the confirm; no full vitest run. Behavior of `confirm()` in a real tab is by analogy with QA19.

## Notes / open questions for ChatGPT
- Own on a kit tank asks even when the model already holds the kit item in use (so owning would not by itself have changed anything), per the brief. Could be relaxed to ask only when owning would change what is in use; say if wanted.
- Nathan's open question (after leaving a kit, drop the Must-use lock on the old kit filter?) is NOT decided. Interaction: "Yes" releases the kit and puts the new item in use; any existing lock on `generic` is left untouched (same as QA19's pick path), so a stale lock on the old kit filter can coexist with the new item in use.
- With Yes on Must-use, the item is both in use and locked, so a later lock on a different item in the same category would add a second lock; unchanged policy.

## Block 2 (ChatGPT review of CH2 N1: "I have this" must only record ownership)
Change: "I have this" is now ONLY a record. `pickOwned` is the plain silent `setOwned` edit: on a kit tank it never asks and never installs; the kit item stays in use on design and model (the `setOwned` floor). The confirm stays for "Must use" (turning on) of a non-kit item on a kit-supplied slot (`pickLock`): Yes = leave kit + install + lock in one undo step; Cancel = nothing. Turning Must use off, the kit own item, and slots the kit does not supply stay silent. Supersedes the block 1 rows "Own non-kit filter, Yes/Cancel" and "Light the kit supplies asks" (now Must-use on a light).

Tests (`test/qa25-kit-owned-mustuse.test.ts`, 8): owned non-kit never asks, kit stays, ownership recorded, then reload (serialize + `parseScene`) and undo each leave model use == design filter; Must-use Yes, then reload (kit gone, lock kept, model == design) and undo (exact prior design, kit back, model == design); Must-use Cancel; kit own item silent; non-kit slots silent; off silent; light Must-use asks. Run with qa19-*, ch2b-challenge: 28 passed + 1 unrelated expected fail; tsc clean.

Found, NOT fixed (out of lane, tech.ts is QA24): after leaving a kit, installing a filter whose kind differs from the kit filter row (e.g. a hang-on-back product on the Flex internal row) is not kept on reload: the design comes back with the generic filter while the gear model still says that product in use (a different-kind product does not retune the row option). The Must-use Yes test therefore uses an internal-kind filter. Worth a request row; it affects QA19 "Use" Yes path too.
Still not validated: no live click, no full vitest. Nathan open question (drop the old kit filter Must-use lock after leaving a kit) remains undecided; Yes leaves any lock on generic untouched.
