# QA29: zero modeled nitrate rise, wording (2026-12-11)

## Asked vs done
Finding: CH2 block 1 N3 (planted tank: modeled nitrate rise exactly 0, so the app seemed to show no water change). ChatGPT (PR #3 comment 7632011174): keep zero as a possible modeled result, label it nitrate-only, keep routine maintenance and ammonia guidance separate.
- Model unchanged: `nitrate = max(0, TAN - plant uptake)` still gives 0 (src/scene/nitrogen.ts untouched). No nitrate rise is faked.
- Wording fixed on the DEFAULT path (flag off). The display code (`waterChangeText`, `nitrogenRows`, fullnessTile) is not gated on `?nitrogen` (CH2 N7), so default and `?nitrogen` show the same words; only the numbers differ by flag. No flag needed: no number or behavior changed.

## Before / after (zero rise)
- Before: row "Nitrate-only water change: under 1% a week"; separate line "Nitrate rises about 0.0 mg N/L a week."
- After: row "Nitrate-only water change: none needed for nitrate"; note "nitrate only: the model has the plants taking up the fishes' nitrogen, so waste adds no nitrate to remove. The routine 10 % a week still applies (hardness, organics, phosphate), and ammonia is a separate line (see the filter load above)."; line "Modeled nitrate rise from the animals: 0 mg N/L a week (the plants take it)."
- Nonzero small rises keep "under 1% a week". The routine figure is the existing 10 % floor (`dd.time.waterChangeFraction.floor`); no new number invented. The schedule number (`waterChangeFraction`, stocking.ts) already floors at 10 %, untouched.

## Files
src/ui/logic/habitat.ts (`waterChangeText`), src/ui/fullnessTile.ts (rise line), test/qa29-nitrate-zero.test.ts (new; failed first on the old wording), research/screens/QA29/before-after-text.txt.

## Tests
vitest on qa29-nitrate-zero, nitrogen, nitrogenLabels, nitrogenV2, nitrogenPaired, ch2-challenge, habitat, fullnessTile, evidenceNotes: 9 files, 122 tests pass. Not run: full suite, build.

## NOT validated
- No screenshot: the Browser pane needed approval nobody gave (Remote Control), and the browser lock was held by other lanes (QA27, then QA26). Before/after is text from the code path only; the real tile on a planted fixture has not been seen rendered.
- The fixture is a synthetic zero rise on a 48 in tank, not the exact CH2 3-stem tank (CH2 test N3 still passes and proves that 0).
- stockSummary.ts has no zero-rise line to change (it warns only for high/failure).

## Open questions
- Whether the 10 % routine floor should be a headline figure beside the nitrate-only row rather than inside the note. Not done: it would be new UI.
