# QA31: leaving a kit for a different-kind filter survives reload (2026-12-11)

## Asked vs done
Asked: on a kit tank (Fluval Flex 9, internal filter), installing a filter of another kind (aquaclear-30, hang-on) came back from save/parse as the generic filter while the gear model still said aquaclear-30.
Done: root cause was `pickFilterProduct` (src/scene/techEdit.ts) keeping the old unit's `kind` (internal) and only swapping `product`, so the row option stayed on the kit's kind and reload re-derived from it. It now takes the product's own kind. One place, used by pickItem (Use -> Yes), pickLock (Must use -> Yes) and the Tech menu. Undo is unchanged (the same single `store.edit`).

## Cases
| Case | Result |
|---|---|
| Flex 9 -> pickItem filter aquaclear-30 (yes): design and gear model say aquaclear-30, unit kind hob, kit gone, before and after serialize+parseScene | pass (failed before the fix: kind stayed internal) |
| Same through pickLock (Must use, yes) | pass (failed before) |
| One undo restores the exact prior design JSON | pass |
| Set-up cost (demandFor setupUsd) equal before and after reload, filter and heater paths | pass |
| Heater leaving the kit, first 6 catalogue heaters: gear item and unit count survive reload | pass (already fine before the change) |
| Light | not changed; no kind-per-row split on the light |

## Files
src/scene/techEdit.ts (pickFilterProduct); test/qa31-kit-leave-reload.test.ts (new); test/p4-tech.test.ts (line 84 mirrored the old kind-keeping; now expects the product's kind).

## Verified
vitest: qa31, qa25, qa19, qa19b, ch2b-challenge, eq2-equipment-tree, s6-equipment, myEquipment, p4-tech, ev2honestlist, il1, pb1, pb2, pl2, qa9 all pass; `npx tsc --noEmit` clean. No qa24-skimmer test exists.

## NOT validated
No browser check on screen; no kit model other than Flex 9; sump/skimmer rows untouched.

## Open questions
None. The Tech menu only offers products of the unit's own kind, so the kind change should be invisible there.
