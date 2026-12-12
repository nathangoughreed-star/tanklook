# QA26: screenshot scripts leaked Chrome profiles and filled the disk (2026-12-11)

## Problem
Browser screenshot and bench scripts create a throwaway Chrome/Edge profile per run (`--user-data-dir=<TEMP>/...`, about 120 MB each)
and never deleted it. 1151 stale `%TEMP%\fishshot-*` profiles (plus others) filled C: to 0 bytes on 2026-12-11 (about 136 GB cleared by hand).
QA22 block 2 fixed only `scripts/fish-autoshot.mjs`; roughly 215 other scripts leaked the same way.

## Helper: `scripts/lib/temp-profile.mjs`
- `tempProfile(prefix)` creates `<tmpdir>/<prefix>XXXXXX` and registers it for removal. Pass the returned path as `--user-data-dir`.
  Removal runs on normal exit, an uncaught exception, SIGINT/SIGTERM/SIGHUP, and after the browser closes (rm retries 4 x 250 ms because Chrome
  holds file locks briefly on Windows). If the browser still holds locks at exit, a detached node helper keeps retrying for about a minute.
- `removeProfile(dir)`: one dir, retrying; refuses anything that is not a direct child of `os.tmpdir()`.
- `sweepStaleProfiles(maxAgeHours = 2, { dryRun, budgetMs = 15000 })`: deletes stale profiles in `os.tmpdir()`. Called automatically when the module is
  imported (set `GB_NO_PROFILE_SWEEP=1` to skip), so a crashed or killed run is cleaned up by the next run. Safety rules: direct children of
  `os.tmpdir()` only; name must start with one of the 180 known prefixes in `KNOWN_PREFIXES`; the dir must look like a browser profile (empty, or has
  `Local State` / `Default` / `DevToolsActivePort` / `First Run`); newest mtime of the dir and its top-level entries must be older than the threshold
  (live runs keep touching it); never a dir this process owns. The 15 s budget means a large backlog is cleared over a few runs instead of blocking one.
- Limit: a script killed with a hard `taskkill /F` (no signal handler runs) leaves its dir until the next sweep (2 h later at the earliest).
  Edge-based scripts that use `edge-reap.mjs` keep that as well.

## Conversion
Mechanical, via a scratch script (not committed): `mkdtempSync(join(tmpdir(), 'x-'))` and `process.env.TEMP + '/x-chrome-' + Date.now()` both became
`tempProfile('x-...')`, plus one `import { tempProfile } from './lib/temp-profile.mjs'` line (`../lib/` from `scripts/review/` and `scripts/invert-lab/`).
Nothing else in the scripts changed; existing `rmSync(profile)` calls stay (harmless). No script deleted.
- **215 scripts converted** (all `.mjs` in `scripts/` that created a browser profile), plus the new helper. The five `ta1`/`ui1`-style scripts that used a fixed
  profile name now get a fresh unique one (previously the same dir was reused and also never removed).
- Not converted: `scripts/fish-autoshot.mjs` (already fixed by QA22; its `fishshot-` prefix is in the sweep list), `scripts/edge-reap.mjs` (kills browsers by
  profile, creates none), `scripts/pa1-shots.mjs` and `pa1-shots4.mjs` (the match is only a usage comment), `scripts/lib/bundle-src.mjs`, `scripts/state-set.mjs`,
  `scripts/vitest-report-selftest.mjs` (their `mkdtemp` dirs are not browser profiles), `scripts/fish-gate-test.py` (Python tempfile, not a browser).

## Verification
- `node --check` on all 216 changed files plus the helper: all pass except `scripts/dx3-shots.mjs` and `scripts/s10-undo.mjs`, which already fail at HEAD
  (a bad regex literal and a duplicate `const errors`); they are converted but were broken before this change and are left as they were.
- Dry run of `sweepStaleProfiles(2)` on the real %TEMP% found about 2400 stale profile dirs from earlier runs (these are what filled the disk).
- Real Chrome runs under the browser lock `%TEMP%\gb-browser-c38.lock` (taken and released in `finally`); each case compares the temp dir list before and after:
  - Synthetic script using the helper with a real headless Chrome, normal exit: 0 dirs left.
  - Same, uncaught throw with Chrome still running: dir removed a few seconds later by the detached reaper (it first ends only the Chrome launched on that exact profile).
  - Same, `process.kill(pid,'SIGTERM')`: on Windows this is a hard kill and no handler can run, so the dir stays until the next sweep (deleted by hand in the test). This is the documented limit above.
  - Real converted `scripts/bh5-scen.mjs` (no dev server; it errors out on its own): 0 dirs left.
  - Real converted `scripts/s2-shots.mjs` (no dev server; throws at page setup with Chrome running): its `s2-chrome-*` dir was left for a moment, then removed by the reaper (checked a minute later: gone).
  - Net temp dir count after the runs equals the count before.

## Not run
- The other ~213 converted scripts were not executed (they need dev servers or minutes of GPU-bound rendering); they share one mechanical edit pattern and pass the syntax check.
- No full vitest, no build (scripts only, nothing under `src/`).

## Block 2 (ChatGPT review of PR #3: the first helper could delete profiles it did not own)
The "Helper" section above describes block 1 and is superseded by this section. Findings addressed:
High: the import-time sweep used broad name prefixes, counted an empty dir as a profile, and protected only the current process's own dirs, so a quiet long run in
another process (old top-level mtimes) could be swept. Medium: the Windows reaper matched command lines by substring; the non-Windows `pkill` call had an option-like
pattern, no `--`, and ignored the exit status.

- **One app-owned root**: profiles are now `<tmpdir>/gb-profiles/<prefix>XXXXXX` (override: `GB_PROFILE_ROOT`, must stay inside tmpdir). Each has `.gb-owner.json` (pid, start time, host).
  The marker's mtime is the cross-process lease, refreshed every 60 s by an unref'd timer.
- **Sweep on import only touches that root**, only entries whose marker is on this host, whose lease is older than 10 min AND whose owner pid is dead. A live owner is never swept however old
  its files are; a dir with no readable marker is never swept; a lease older than 24 h counts as pid reuse. No legacy-prefix sweeping on import any more.
- **Legacy cleanup is explicit**: `scripts/sweep-legacy-profiles.mjs` (prefix list in `scripts/lib/legacy-prefixes.mjs`) is dry-run by default, needs `--apply`, also skips any dir a running chrome/msedge references,
  and refuses `--apply` if it cannot list running browsers. Dry run on this PC just now: 0 matched (earlier sweeps already cleared them).
- **Reaper**: no substring matching. It lists processes (PowerShell on Windows, `ps` elsewhere), requires the exact token `--user-data-dir=<dir>` followed by end, space or quote, and kills a pid only if it is
  a browser image (chrome/msedge/chromium) or was registered via the new `adoptBrowser(dir, child)`. `taskkill` / `kill` exit statuses are checked; every failure and every refusal is logged to `<root>/reaper.log` and stderr.
  Browsers are ended first, then the dir is deleted. No `pkill`.
- **API for the 215 converted scripts is unchanged** (`tempProfile(prefix)`); no call site was edited. New exports: `adoptBrowser`, `isStaleProfile`, `reapProfiles`, `cleanupAll`, `profileRoot`.
  Module state lives on `globalThis`, so duplicate or nested imports share one registry and one set of hooks.
- **Tests** `test/tempProfile.test.ts` (7, pass in about 13 s, no browser needed):
  1. sweep keeps a quiet live run (3 h old lease, owner alive), a fresh lease with a dead owner, another host's dir and an unmarked dir; removes only the dead-owner, old-lease dir.
  2. nothing outside the root is touched (a legacy `%TEMP%\fishshot-*` style dir survives import sweep and `removeProfile`).
  3. two concurrent processes: job B (sweep on import) cannot clean quiet job A, which then removes its own dir on exit.
  4. launch failure (missing browser exe, uncaught error) leaves nothing.
  5. setup failure after the browser started: dir removed and the adopted browser pid ended.
  6. reaper: ends only the adopted pid; a process on a longer similar path and a non-browser stranger on the same dir are left alone and the refusal is logged.
  7. nested and duplicate (`?dup`) imports: one exit hook, one SIGINT hook, each dir removed once, no stderr.
- `tsc --noEmit` clean (the test file carries `// @ts-nocheck`; the repo has no `@types/node`).
- Not done / limits: a hard kill on Windows (`taskkill /F`, `process.kill(pid,'SIGTERM')`) runs no handler, so that dir waits for the next sweep (10 min lease + dead pid). Command lines with non-ASCII characters
  are compared after replacing them with spaces, so a browser on such a path is not killed (fails safe, with a log line). The browser-launching scripts were not re-run for block 2 (tests use no browser).
