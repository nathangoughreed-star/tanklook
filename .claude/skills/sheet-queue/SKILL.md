---
name: sheet-queue
description: Run Nathan's ChatGPT image queue (5-row fish sheets, or ventral/belly views that need the fish's sheet attached) with one command, clipboard loaded for him, a "queue complete" message box + beeps at the end, and the build chat starting as each image lands. Use whenever a batch of fish sheets or extra views must be generated in ChatGPT, or when he asks for "the queue", "the sheet script", "the start button".
---

# Sheet queue (scripts/sheet-queue.py)

Nathan makes the images in his own ChatGPT plan; the script does the clipboard, the new window, the filing and the signals.
He never types a path or a prompt. You hand him ONE command in its own ```powershell block (the app adds a Run button to single-line blocks).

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
**Ventral run:** (1) A new ChatGPT window opens with the fish's sheet picture on the clipboard: **Ctrl+V** (picture attaches). (2) About 2 s later the script puts the prompt on the clipboard
by itself (it sees the first Ctrl+V; if it misses, press `n` in the script window): **Ctrl+V**, **Enter**. (3) When the image is made, click **download**; the script files it as `ventral.webp`, says
`LANDED n of N done`, and opens the next fish. Keys in the script window: `n` load prompt now, `s` skip, `r` reopen this fish, `q` quit.
**5-row run:** Ctrl+V (prompt), Enter, wait, download. Same keys minus `n`.
Why two pastes: ChatGPT's box takes a picture or text from one paste, not both; the script times the swap so he never leaves the ChatGPT window.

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
Only one queue runs at a time (lock file `C:/Users/nreed/fish-sheets/sheet-queue.lock`); a second start says "another sheet queue is already running (PID n)". Close the first window with `q`, or:
```powershell
Get-CimInstance Win32_Process -Filter "Name like 'python%'" | Where-Object { $_.CommandLine -like '*sheet-queue*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```
(PIPELINE.md step 0.) Before saying an image did or did not arrive, read `<folder>/ventral.json` or `sheet.json` and the browser history, not only Downloads.

## 6. Troubleshooting
- **Prompt did not load after the picture paste:** press `n` in the script window (or Alt+Tab, `n`); the Ctrl+V sensing only watches the keyboard, so pasting with the mouse menu is not seen.
- **Picture did not attach:** ChatGPT page was not focused. Click the message box, press `r` in the script window (reopens the window and reloads the picture), Ctrl+V again.
- **Wrong image filed** (title shares no word with the fish: `NOTE` line and `title_match: false` in the json): look at it before building; redo with `--redo`.
- **Repeat download of the previous fish:** ignored by hash (`ignored ...: a repeat download`).
- **Nothing happens after download:** the browser must save to `C:\Users\nreed\Downloads` (or pass `--downloads`); a `.crdownload` file means it is not finished.
- **No toast but a message box:** fine; the message box is the signal, the toast is a bonus.
- **Test without ChatGPT:** `python -I scripts/sheet-queue.py --ventral --dry-run --sheets <fake sheets dir> --downloads <empty dir>` fakes the Ctrl+V, the clipboard check and the downloads and shows the final box for 4 s.
  It cannot prove: ChatGPT accepts the pasted picture, the Ctrl+V sensing with his keyboard layout, or that the image it makes is good.
