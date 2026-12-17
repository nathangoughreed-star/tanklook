# Sheet batch: many ChatGPT chats at once, filed and built automatically (BATCH.md)

Tool: `scripts/sheet_batch.py` (tests: `python -I scripts/sheet_batch_test.py`). Made 2026-12-17 at Nathan's ask. It feeds the existing 5-row prompt
(`fish-prompt-fill.py` + the species block) for every missing model; it invents no new method. Not for the ventral (belly) views: those stay with
`sheet-queue.py --ventral` (real photos for pleco, oto, sae). Do not run it together with `sheet-queue.py` (both file from Downloads; the tool refuses to start).

## The one command (from a worktree checkout, never the shared folder; it refuses the shared folder)
```powershell
python -I "C:\Users\nreed\Glass-Box-sheetbatch\scripts\sheet_batch.py"
```
Starting it is also the restart: an older run is stopped first. Colour / fin forms (R414) are OFF; `--forms` turns them on, only after every base model is approved.

## What Nathan does
1. Run the command. A small always-on-top window opens ("Sheet feeder").
2. Open a NEW ChatGPT chat, press **Ctrl+Alt+N** (from any window; or the button). The fish's reference photos (one picture) are on the clipboard: Ctrl+V; two seconds later it beeps and the prompt has replaced them: Ctrl+V, Enter. Repeat in as many chats as he likes.
   Ctrl+Alt+M puts the prompt on the clipboard at once (if the beep never comes); "Photos again" re-copies the photos; "Skip next" drops one for now.
3. When an image finishes, click download (any file name). Nothing else.
4. If the tool cannot read a sheet's code, a picker pops up listing only the still-open codes (oldest preselected) and a small picture; pick one or "not a sheet".
5. `<SHEETS>/batch/status.md` is the table: item, code, prompt issued, sheet filed, built, checks. The chat that owns the build then does the human steps below.

## How a sheet is identified
Every prompt ends with a FILING CODE line: five capital letters (alphabet `CDEFHJKMNPRTUVWXY`, every pair of codes at least 3 edits apart) that ChatGPT must print small, white, top-left on the black
background. It is the only text allowed on the sheet (it overrides "no labels"); it is not "title the image" (that wording made ChatGPT refuse, 2026-11-25).
The watcher reads each new sheet-shaped image (portrait, about 2:3, black border; banners and other downloads are ignored) with Windows' built-in OCR (`scripts/sheet-batch-ocr.ps1`, Windows.Media.Ocr: no install, offline),
on the thresholded top strip, bottom strip and the whole picture, and takes the closest issued code (one wrong or missing letter is tolerated; a tie or no match is "unread"). The code is painted out of `sheet.webp`; the download keeps it.
Order of identification: code, then the picker. Issue time and order are recorded (`state.json`) and decide only the picker's preselection.
De-dup: the same bytes, or a picture that looks identical (16x16 average hash, 3 bits) to a filed sheet, is dropped; a different second sheet for a filed item is kept as `sheet-alt<n>-download.*`, unused.

## Where things go (`C:/Users/nreed/fish-sheets/batch/`)
`items/<key>/` sheet.webp, sheet.json (provenance: download name, time, code, how identified, look source), sheet-download.<ext>, build.log, build.json, fishshapes.json ... ; `inbox/` unread images + `INBOX.txt`;
`state.json`; `codes.json` (codes never change once made); `looks/<key>.txt` (written looks you add); `MISSING.md` (generated list); `status.md` / `status.json`.
Item keys: `<species>_female`, `<species>_albino`, `<species>_<colour|fin>_<form id>`; build id = key without underscores + `b` (e.g. `cpdfemaleb`). Item folders are not `*-gen`, so `sheet-queue.py --all` never sees them.

## The missing list (generated from the repo at each start: `python -I scripts/sheet_batch.py list`)
- A: fish species with no entry in `src/data/fishLive.json` (today 0: all 124 fish are live; the 43 non-fish have no build-B pipeline and are left out).
- B: separate female looks, fish only, no own female art: the R413 Gaps list, plus species `soldSex.ts` marks `sexed` that have a `female` field. The female description comes from the R413 table (`looks/<key>.txt` wins).
  A female with no written look is HELD (not fed): a look needs photos (species-art-method); drop `looks/<key>.txt` or ask a chat to write it.
- C: albino looks for the 7 species of R397 (generic albino clause: no melanin; needs the species' written look `species.txt`; oscar and peppered cory have none yet, so they are HELD).
- D: colour / fin forms from `forms.json` (R414). Off by default (rule: no colour forms until every base model is approved). Look = form name only until photos are written.
All prompts also need real reference photos in `batch/refs/<key>/` (Nathan 2026-12-17; pasted ahead of the prompt, whose first paragraph makes them the authority over the text); none = HELD.
All prompts need the species' `species.txt` (PIPELINE step 4); no `species.txt` = HELD with the reason in `MISSING.md`.

## Auto-build (background, below-normal priority, one at a time)
Per filed sheet: `fish-new.py <item folder> <id> ...` (FishShapes, audit, depth, fin cut, spec, build, mass, autosat), `fish-autoshot.mjs` side + top, then `fish-gate.py` (mass, tail, widths, eye, pectoral spread, root band; soft: fin class unconfirmed, no visual check).
Result in `build.json` and `status.md`. Outputs (specs, art, anatomy) are written into the checkout the tool runs from, uncommitted.
**Never automatic:** going live (`fishLive.json` is never written; the builder checks it is unchanged), queueing to main (a chat does it with `scripts/queue.sh` only when Nathan asks), adding the new look to `species.json`, any paid or outside service.
**Still human (fish-build / fish-review skills):** open every sheet and record `visual_check` in sheet.json, registration check (PIPELINE 7), fin class from photos (9), Nathan's approval, then PIPELINE 13-14.

## Which sexes get a sheet (Nathan 2026-12-17)
`sex-looks.json`, one row per species: class `look` (shape or colour differs: a sheet for the sex in `draw`, the one the current model does NOT show), `size` (only size differs: no sheet, the model is scaled by `female.tl`), `research` (held).
A written look in `batch/looks/<key>.txt` is required; research-table rows are no longer pasted into prompts. Behavior differences are R415, not sheets.

## Other commands
`scan` every filed sheet beside the current model's (pictures + `scan/scan.md`, flags look-alikes); `redo <key> ...` rejects sheets (kept in `rejected/`) and puts their prompts back.
Restarting the tool also puts back every prompt that brought no sheet.
`list [--forms]` counts + MISSING.md; `status`; `file <image> <key>` files an inbox image by hand; `ocr-check --n 30` stamps codes on real sheets and measures the reading; `dry-run` the whole flow on fake downloads.

## Verified on the first real run (2026-12-17, 12 sheets)
ChatGPT printed every code legibly and all 12 were read correctly. The first code eraser trusted the OCR box and was wrong on 3 of 12 (cut the albino rainbow shark's tail tip, left two codes in); it now removes only colourless marks wholly inside the corner, checked on all 12.
Not measured: whether the code line changes how ChatGPT draws the fish.
