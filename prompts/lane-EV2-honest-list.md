# Lane EV2: honest shopping list (request R215)

Model: Sonnet. Coordinator: the chat that started you, named in your first message (today Coordinator 27). If none is named, report to Nathan. Report ONCE: when ready to merge, done, or blocked.

**Where to work:** your own worktree, never the shared folder: `git fetch`, then `git worktree add ../Glass-Box-ev2 -b ev2-honest-list origin/main`. Commit on your branch as each unit lands, and send the coordinator the sha.

**Before every push:** `npm run build`, plus only your own test files. No full vitest on this PC.

**Source:** the product evaluation of 2026-11-29 (`research/eval-2026-11-29/`). Where the code disagrees with the reports, the code wins; say so in your report.

**Size:** one work unit. Report its token cost.

## Read first
- `research/eval-2026-11-29/1-first-visit/REPORT.md`: the persona (a) print list came to $201 and the persona (b) list to $486.
- HANDOFF.md section "HV: honest verdict". One "missing life support" source already feeds the chip, drawer, checklist and print list. Reuse it; don't add a second one.
- House rule: every price is a sourced default estimate AND has a field where the user can override it.

## Goal
A total never implies the tank can keep its animals alive when it can't.

1. **Required basics per tank type, from one table:**
   - **Freshwater:** heater if any animal needs one, light, substrate, lid if any animal needs one, stand for tanks over about 20 gal.
   - **Marine:** salt mix, rock, sand, RO/DI water (or a note about it), light, powerheads, heater, marine test kit, refractometer (once).

   Handle missing basics in one of two ways, and say in your report why you chose it:
   - (a) show each as a "Not chosen yet, about $X" line with a one-click add, or
   - (b) label the list and the header total "incomplete: N basics not chosen".
2. **Refractometer counted twice:** both Equipment and Salinity add $70. Count it once.
3. **Test kit:** it follows the water type. A saltwater tank gets a marine kit.
4. **One list:** the print list and the cost drawer read the same list.

## Done when
- **Freshwater test:** a beginner 20 gal (8 neons, 6 panda cory, HOB filter) shows a complete list or one labelled incomplete.
- **Marine test:** a 2-clownfish nano does the same.
- **Refractometer:** counted once.
- **Tests:** cover both setups.
- **Screenshots:** in `research/screens/EV2/`.
