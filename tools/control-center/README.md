# YourArium Control Center V1 (read-only, local)

Spec: GitHub issue #4 (owner-approved bounded V1, recorded as R291). Not approved: V2/V3, approval controls, automation.

## Launch
    node scripts/control-center.mjs            # refresh snapshot (git fetch + tanklook.com/version.json), serve http://127.0.0.1:4173
    node scripts/control-center.mjs --cached   # serve the last snapshot, no git or network (the Refresh button still works)
    node scripts/control-center.mjs --snapshot # only write the snapshot (add --offline to skip fetch)
Flags: `--no-open`, `--port N`, `--offline`. Snapshot: `tools/control-center/data/snapshot.json` (gitignored; local only).

## Design
- `scripts/ledger-lib.mjs`: pure parse + classify functions (no git/network/fs). Tests: `test/controlcenter.test.ts`
  (`npx vitest run test/controlcenter.test.ts`). The stage x next-actor mapping and source precedence are documented at the top of that file.
- `scripts/control-center.mjs`: injects git facts (ancestor checks, ready/ failed/ refs, `git cherry` for failed/ refs, live version) and writes the snapshot.
- `scripts/status.mjs` is unchanged (its logic was NOT merged into the lib, to avoid touching a working generator); the dashboard has no second ledger.
- UI is one static file; all ledger text is inserted escaped; links are limited to this repo's GitHub URLs.

## Not supported / unreliable (V1)
- Area, per-row last update: not recorded in the ledger (shown as unknown). Usage / token totals: unknown (no collector exists).
- research/requests.md has mixed row shapes, stray pipes, duplicate ids (R275, R282) and rows appended after the Closed table; these are parsed best-effort and flagged per row.
- Actor is only set from explicit words in the row (Nathan / ChatGPT / Claude-coordinator) or from git (merge/deploy system). Most old rows have no actor: unknown.
- "live-checked" rows are the ledger's own claim of a live check on a row never moved to the Closed table; not re-verified.
- Lanes come from hand-edited lanes.json (coordinator-reported); only shas named in the lane text are checked against git.
- A failed/ ref counts as recovered only when `git cherry` finds every commit patch-equivalent on main; squash merges look "unknown", never "lost".
