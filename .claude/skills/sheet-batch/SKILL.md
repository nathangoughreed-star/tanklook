---
name: sheet-batch
description: The ChatGPT image creation process for fish models, start to finish - decide what needs a picture, write the look from photos, hand Nathan one button, file the sheets, scan them for accuracy, redo the bad ones, build, review, go live. Use for missing models, female / male / albino / form looks, "the batch", checking whether generated sheets are right, or any question about making images with ChatGPT.
---
# ChatGPT sheets, start to finish

Details of the tool: `research/fish-sheets/BATCH.md`. Belly views (pleco, oto, sae) use real photos, not this. One fish at a time or ventral runs: `sheet-queue` skill.

1. **Decide if a picture is needed.** A new sheet only for a difference in body / fin SHAPE or COLORATION. Size only = scale the existing model, no sheet. Behavior = R415, no sheet. Record it in `research/fish-sheets/sex-looks.json` with the source.
   Open the current model's sheet and `species.txt` first and check WHICH sex it shows; draw the other one (golden mbuna: the model was already the female). Albino only if commonly sold (R397 doc). No colour forms until every base model is approved.
2. **Write the look** from two or more real photos of that sex plus a text source, URLs recorded (`research/species-art-method.md`). File: `C:/Users/nreed/fish-sheets/batch/looks/<key>.txt`.
   Plain statements of what to draw, fin by fin, including what is ABSENT ("anal fin clear to pale amber, no red edge"). Never comparisons ("males more colourful") and never a pasted research row: that gave a female clown killifish that was nearly the male.
   **Save those photos too: `batch/refs/<key>/` (2-4, that sex, side view, whole fish, fins visible; `sources.md` with the URLs). No photos = no prompt; the tool holds the item.** Nathan 2026-12-17, on a clown killifish female made from attached photos: "look how much better of a result we get ... use this method instead of blind generation". Open every photo: a wrong-sex photo now teaches the wrong fish.
3. **Give Nathan one button** (Run block, absolute path, from a worktree that has `node_modules`): `python -I "<worktree>\scripts\sheet_batch.py"`. Per fish: Ctrl+Alt+N, new chat, Ctrl+V (photos), beep, Ctrl+V (prompt), Enter; saves images in any order. Check `sheet_batch.py list` first: the count he will see.
4. **Scan for accuracy, always, before anyone builds on a sheet:** `python -I scripts/sheet_batch.py scan`, then OPEN every picture it writes. Check against the written look: right sex; each named difference visible; nothing from the other sex left; fins whole, nothing cropped; code gone; map (row 5) matches the side view.
   TOO SIMILAR = reject or explain. No flag is not a pass: the numbers miss a wrong fin colour.
5. **Redo** rejects: fix the look text and the photos, `sheet_batch.py redo <key> ...`, give the button again. A second miss on the same item: change the wording or go to photos, do not just retry.
6. **Build** runs by itself after filing (`status.md`). A female with a slimmer or deeper body: `fish-new.py` pulls depth to the species' measured range, so check the built depth kept the difference.
7. **Human checks, Nathan's approval, live:** `fish-build` skill (PIPELINE 7, 9), `fish-review` skill with both sexes side by side, then PIPELINE 13-14. Nothing is live or queued before his yes.
