---
name: sheet-queue
description: Run Nathan's ChatGPT image queue (5-row fish sheets, or ventral/belly views that need the fish's sheet attached) with one command, clipboard loaded for him, a "queue complete" message box + beeps at the end, and the build chat starting as each image lands. Use whenever a batch of fish sheets or extra views must be generated in ChatGPT, or when he asks for "the queue", "the sheet script", "the start button".
---

# Sheet queue (scripts/sheet-queue.py)

**The one command Nathan runs (a single Run-button block; it is also the restart, because starting it stops any older sheet-queue run, frees its lock and Ctrl+Alt+N hotkey):**
```powershell
python -I "C:\Users\nreed\Glass Box\.claude\worktrees\vibrant-mcnulty-abf8d1\scripts\sheet-queue.py" --ventral
```
(Ventral views for pleco, oto, sae. Other runs: table below; in another checkout use that checkout's absolute path.)

**Rule for every future run (Nathan 2026-12-16: "always build me a script to click to do this kind of thing. I want a single button."):** every step Nathan must take is ONE Run-button command. No multi-step manual cleanup: never tell him to press q first, kill a process, delete a lock or edit a file. If a step needs cleanup, the script does it itself when started.

Nathan makes the images in his own ChatGPT plan; the script does the clipboard, the new window, the filing and the signals.
He never types a path or a prompt.

## 1. Pick the run
| Run | Command (repo root of a checkout that has the script; in a worktree use its full path) | Files |
|---|---|---|
| 5-row sheets, every folder with `prompt.txt` and no `sheet.webp` | `python -I scripts/sheet-queue.py --all` | `<fish>-gen/sheet.webp`, `sheet.json`, `sheet-download.<ext>` |
| 5-row sheets, chosen folders | `python -I scripts/sheet-queue.py C:/Users/nreed/fish-sheets/a-gen C:/Users/nreed/fish-sheets/b-gen` | same |
| Ventral (belly) views, default pleco, oto, sae | `python -I scripts/sheet-queue.py --ventral` | `<fish>-gen/ventral.webp`, `ventral.json`, `ventral-download.<ext>` |
| Ventral, other fish / prompts | `python -I scripts/sheet-queue.py --ventral id1,id2 --prompts research/fish-sheets/prompts/<file>.md` | same |
Flags: `--redo` (keep the old file as `<name>-prev-N.webp`, ask again), `--downloads DIR`. Always give Nathan the absolute path to the script
(`python -I "C:\Users\nreed\Glass Box\.claude\worktrees\<name>\scripts\sheet-queue.py" --ventral`) so it works from any folder.
A new ventral batch = a prompts file in the same shape as `research/fish-sheets/prompts/ventral-r237-oto-sae-pleco.md`: one `## n. Name (id <id>, sheet ...)` heading per fish, then one ```text block.
The fish folder is `<id>-<batch>-gen` with a `sheet.webp`; the picture attached is its ChatGPT original `sheet-download.*` (else `sheet.webp`).

## 2. What Nathan does per fish (tell him in these 3 lines)
**Ventral run:** (1) A new ChatGPT window opens with the fish's sheet picture on the clipboard: **Ctrl+V** (picture attaches). (2) **Wait for the beep** (two beeps, 12 s after the window opened; the script then swaps the clipboard to the ventral prompt by itself): **Ctrl+V** again, **Enter**.
(3) When the image is made, click **download**; the script files it as `ventral.webp`, says `LANDED n of N done`, and opens the next fish.
Early swap, only if he is faster than the timer: **Ctrl+Alt+N** from anywhere (global hotkey, no need to leave ChatGPT). Keys in the script window: `n` load prompt now, `s` skip, `r` reopen this fish, `q` quit. `--swap-seconds N` changes the 12 s.
**5-row run:** Ctrl+V (prompt), Enter, wait, download. Same keys minus `n`.
Why a timer: ChatGPT's box takes a picture or text per paste, not both, and a script cannot see that a paste happened (a keypress sensor for Ctrl+V did NOT fire in Nathan's first real run, 2026-12-16, so it is only an optional extra now). The timer needs nothing from him but the beep.

## 3. The done signal
- **Complete:** three rising beeps, a topmost message box "Sheet queue COMPLETE: All N ... filed", a toast, and the console line `done: N of N`.
- **Stopped early (he pressed q), finished with skips:** two low beeps, a warning box "STOPPED EARLY" / "finished, with skips" naming what was not made.
- **Crash:** three low beeps, a red stop box "STOPPED: error (a bug, not the end)" with the error text; the traceback stays in the window.
- Progress: `LANDED n of N done` after each fish; `C:/Users/nreed/fish-sheets/ventral-queue-status.json` (5-row: `sheet-queue-status.json`) holds `state` running | complete | stopped | complete-with-skips | error, `done`, `total`, and the landed paths.

## 4. Landing trigger (the chat that wants the images starts by itself)
Do not poll. After handing Nathan the command, start ONE background watcher per fish, in build order (its exit re-invokes you):
```
node ~/.claude/workflow/bin/swp-watch.mjs --label r237-pleco --check "node -e \"process.exit(require('fs').existsSync('C:/Users/nreed/fish-sheets/pleco-b8-gen/ventral.json')?0:1)\"" --timeout-min 480
```
(The check runs under cmd.exe, so use node, not `test`. `ventral.json` is written after `ventral.webp`, so the image is complete when it exists. 5-row: `.../sheet.json`.) When it exits, check `<folder>/ventral.json` (download name, title_match), LOOK at the image (is it the right fish, snout right, belly view, black background) and then start the build per the **fish-build** skill / `research/fish-sheets/PIPELINE.md`;
record corrections in `research/fish-model-sheet-method.md`; run **fish-checker**; queue with `scripts/queue.sh`; show Nathan with **fish-review**; a model goes live only through `src/data/fishLive.json` after his approval. One fish at a time, then start the next fish's watcher.
A submitted-but-not-landed queue is actionable work (QA-23): say what evidence you expect (`ventral.webp` in the folder) and that the watcher is running.

## 5. Stuck run
Run the same one command again: it stops the older run by itself (prints "stopped the older sheet queue run (PID n); starting fresh"). Nothing to close or kill by hand. A dry run (`--dry-run`) has its own lock and never stops a real run.
Before saying an image did or did not arrive, read `<folder>/ventral.json` or `sheet.json` and the browser history, not only Downloads.

## 6. Troubleshooting
- **Checked, not assumed:** the script puts the picture on the clipboard and reads back that it is a picture; at the swap it puts the prompt on the clipboard and reads it back, compared character for character. If either check fails it STOPS with the red "STOPPED: error" box (it never leaves a second Ctrl+V to paste the picture again). After the swap it prints `PROMPT LOADED, checked on the clipboard ... Ctrl+V once, Enter. Do not paste again.`
- **Stall warning:** 6 minutes after the prompt loaded with no download, a warning box says so ("still waiting for the image: did the prompt paste?"); press `r` in the script window to start that fish over.
- **Prompt did not load / no beep:** press **Ctrl+Alt+N** (works from the ChatGPT window; if the script says the hotkey is unavailable, another program holds it) or `n` in the script window. Beep too slow or too fast: `--swap-seconds 20`.
- **Second Ctrl+V pasted the picture again:** he pasted before the beep. Delete the extra attachment and paste again after the beep.
- **Picture did not attach:** ChatGPT page was not focused. Click the message box, press `r` in the script window (reopens the window and reloads the picture), Ctrl+V again.
- **Wrong image filed** (title shares no word with the fish: `NOTE` line and `title_match: false` in the json): look at it before building; redo with `--redo`.
- **Repeat download of the previous fish:** ignored by hash (`ignored ...: a repeat download`).
- **Nothing happens after download:** the browser must save to `C:\Users\nreed\Downloads` (or pass `--downloads`); a `.crdownload` file means it is not finished.
- **No toast but a message box:** fine; the message box is the signal, the toast is a bonus.
- **Test without ChatGPT:** `python -I scripts/sheet-queue.py --ventral --dry-run --sheets <fake sheets dir> --downloads <empty dir>` fakes the downloads, checks what is on the clipboard (image, then text) and shows the final box for 4 s.
  Add `--swap-seconds 3` to speed it up. It cannot prove that the image ChatGPT makes is good, nor drive the real ChatGPT page (the pasted picture was accepted on Nathan's first real run). (Proven on his real run: ChatGPT accepts the pasted picture.)
