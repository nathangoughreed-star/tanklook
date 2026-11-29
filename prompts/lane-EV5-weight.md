# Lane EV5: weight and 404s (request R226)

Model: Sonnet.
Coordinator: the chat that started you, named in your first message (today Coordinator 27). If none is named, report to Nathan.
Report ONCE: when ready to merge, done, or blocked.

**Worktree.** Use your own, never the shared folder: `git fetch`, then `git worktree add ../Glass-Box-ev5 -b ev5-weight origin/main`. Commit on your branch as each unit lands; send the coordinator the sha.

**Before every push:** `npm run build` plus only your own test files. No full vitest on this PC.

**Source:** the product evaluation of 2026-11-29 (`research/eval-2026-11-29/`). Where the code disagrees with the reports, the code wins; say so in your report.

**Size:** one work unit. Report its token cost.

## Read first
- `research/eval-2026-11-29/1-first-visit/REPORT.md`, the Numbers table.
- HANDOFF.md section "FD: front door", unit 1: the idle prefetch in `src/art/liveFish.ts`, `public/sw.js` serving cache-first, and `scripts/size-budget.mjs`.
- The PF1 frame-rate lane, if it is still open. Don't touch its files.

## Goal
A visit downloads what it shows, and the console stays clean.

1. **Missing thumbnails.** A clean visit logs 162 404s for `/gallery/<species>b.webp`, across about 60 species (neonb, platyb, pandacoryb, angelb, discusc...).
   - Either generate the missing gallery thumbnails in the build, or stop requesting them (fishLive.json says which exist).
   - Add a build check that fails when a referenced gallery file doesn't exist.
2. **Prefetch.** Once settled, a visit has made 250 requests and pulled 12.6 MB, about 600 of them background fish webp.
   - Prefetch only species likely to be shown next: the current tank and the open picker page, not the whole roster.
   - Measure before and after with the same method: warm and cold cache, at desktop size and 390x844.
3. **Large chunks** (encoded): boot 1.6 MB, build 1.1 MB, lighting 660 KB, photofish 650 KB, three.js 555 KB, herps 355 KB.
   - Herps load even for an aquarium visit. Lazy-load them.
   - Report what else could be split, but don't split it in this lane.

## Done when
- A clean visit logs zero 404s.
- Your report gives settled transfer size and request count, before and after.
- `size-budget` still passes.
