# Reconciliation of legacy packets QA24, QA25, QA28, QA31 (2026-12-16)

ChatGPT via Nathan: "Reconcile the remaining QA24, QA25, QA28 and QA31 against current evidence and review requirements. Do not blindly resend obsolete work."
Nothing was submitted to PR #3 and nothing was resent. Basis: `git log`, `git merge-base --is-ancestor <sha> origin/main`, `node scripts/live-status.mjs`
(live build 5926 = origin/main ebc951479, "everything on main is live"), the four 12-11 writeups, the four 12-11 packets
(`git show <packet-sha>:research/chatgpt/<id>-review-packet-2026-12-11.md`; they live on the review branch, not this tree), `research/chatgpt/current.json`
(no entry for QA24/25/28/31 or R351; R353 only, "unverified"), `research/evidence-standard.md`, `research/workflow.md`.

| Id | Real code commits (all 12-11, all ancestors of origin/main) | Landed / live | Superseded? | Typed result review needed? | Disposition |
|---|---|---|---|---|---|
| QA24 | `8b8f9b67b` (src/demand/engine.ts); `4230be6b1` is tests + writeup only (the packet's "implementation SHA" has no src file); merged by `799f20c7c`, queued as `590d9b634` | Yes, live. QA32 live capture confirmed $136 skimmer / $498 setup (`26e0540ed`, SPRINT2 writeup `8fc1669b4`) | No. The skimmer line is intact; the only later engine commit, R389 `f5a79356f` (bundle pricing), does not touch skimmer code | No for the fix: it is a correctness fix with a failing test now passing (evidence-standard exception) plus a live check. The questions ChatGPT was asked are owner decisions, not result gates | Ask Nathan (see below), then close |
| QA25 | `09a315835` (equipment.tsx, logic/equipment.ts), `f6cbe2a5a` (logic/equipment.ts; the packet SHA and a real code commit). Both are ancestors of main | Yes, live (`pickOwned` / `pickLock` present on main) | No. Later R392 `7c8d02b54` edited the same files for bubblers only | No: behavior fix with unit tests (reload, undo, cancel) passing; no live click of the confirm was done (writeup "NOT validated") | Ask Nathan the one open question (stale Must-use lock after leaving a kit), then close; a live click check is optional, not a resend |
| QA28 | `847ba48bf` (App.tsx, logic/propCost.ts, shell.css); `0e674fa28` (the packet SHA) only fixes a test import | Yes, live but behind `?propcost` (default OFF, so users see nothing by default) | No. Flag still wired in App.tsx (`ideaUpdate`, `propCostOn`) | No: visual change shipped behind a default-off flag with before/after pictures in `research/screens/QA28/`; pictures are the evidence-standard item. No React header test exists (stated) | Close as landed (flag-gated); open questions (is "$80 -> $886" enough, labelled row) fold into Nathan's own look when `?propcost` is considered for default |
| QA31 | `fc7859e91` (src/scene/techEdit.ts `pickFilterProduct`) | Yes, live (fix still present on main; R392 touched the file later for bubblers) | No | No: correctness fix, failing test now passes, tsc clean; "Open questions: none". Only Fluval Flex 9 was tested | Close as landed; no resend |

## Evidence notes
- Real code vs packet SHA: QA24 and QA28 packets name test/docs-only commits (`4230be6b1`, `0e674fa28`); the code is in `8b8f9b67b` and `847ba48bf`. A corrected packet, if ever sent, should name those. QA25 and QA31 packets already name real code commits.
- Review gate: `research/workflow.md` makes packets routine for perf, benchmark and evidence-gated work. These four are correctness fixes or a flag-gated visual change, covered by tests plus (QA24) a live capture. Under QA-16 independent review is advisory, so no review is mandatory. The 12-15 dispositions file called them "still owed" only if the profile's result gate applies; this reconciliation finds no gate that requires one.
- Open owner questions, with numbering as in the writeups (the 12-15 file's "QA24 open owner question 1: skimmer default" is Q2 in the writeup; Q1 there is filter/heater):
  1. QA24 Q2: is a hang-on skimmer at 90 gal ($329) the right default, or canister plus sump skimmer above 60 gal on salt? (Nathan's product call.)
  2. QA24 Q1: should flag-off filter and heater move to the Tech option path (16 gal filter $66 vs $30)? Known remaining gap: filter, heater and lid still differ between flag off and flag on. Needs its own tests first.
  3. QA25: after leaving a kit, drop the Must-use lock on the old kit filter? Also, "Own on a kit tank asks" was relaxed in block 2 (I have this is record-only).
  4. QA28: phone chip enough, or show the delta? Labelled drawer row?
- Not independently re-verified here: no test or build was run (docs-only task); statements about liveness come from `live-status.mjs` and git ancestry.

## Recommended total
Resend corrected packet: 0. Close as superseded: 0 (none is superseded; all landed and live). Close as landed: QA28, QA31. Ask Nathan then close: QA24 (Q1, Q2), QA25 (stale lock). This updates the 12-15 table, where all four read "still owed".
