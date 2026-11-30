---
name: fish-review
description: Show Nathan fish models for approval in chat (per-fish 4-view sheet plus one tank shot), then record his verdicts. Use when fish models are built and need his approve / fix / hold, or when he asks to see a fish.
---

# Fish review in chat

Nathan prefers in-chat reviews over review.html (2026-11-26).

1. Render headless from a dev server on current main (never the Browser pane: it stalls WebGL when hidden).
   Run renders through `scripts/lowprio.ps1`, one browser, one page at a time.
   - Per fish: one sheet with side, 3/4, front and top views (`scripts/fishsheet.py`, which composites review.html's
     views), next to its reference photo or ChatGPT sheet.
   - One live-app shot with one of each fish together in a tank. `?photoart` does not swap looks in the new shell: add
     the fish to the dev copy's `src/data/fishLive.json` for the shot and never commit that change.
   - Plus the swim / fin-beat GIF and the translucency shot when PIPELINE steps 10-11 apply.
2. Send all images in ONE message with SendUserFile, grouped per fish, with the question in the same message:
   approve / fix (list) / hold, per fish. Label each image with the species and look id.
3. Record each verdict: `python -I scripts/fish-review-log.py ...` and PIPELINE step 15's sheet log. Every correction
   becomes a method row in `research/fish-model-sheet-method.md` (same commit as the fix).
4. Approved fish go live through PIPELINE step 14 and the `gb-ship` skill. Say merged vs live separately.
