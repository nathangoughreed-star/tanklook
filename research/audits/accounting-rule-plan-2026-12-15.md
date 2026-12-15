# Plan: one accounting rule for every commitment (R391), revision 4

Status: **reviewed plan, corrected once, waiting for Nathan's authorization to build.** Nothing is implemented. Author: C42.
Reviewed: revision 2 (`0475b50eb`), by ChatGPT, verdict PROCEED WITH ACTION corrections (`R391-plan-2-review-2026-12-15.md`). Revision 3 split the list into groups at Nathan's instruction and was never sent. This revision is the one correction round. The next gate is the result review, after the build.

## Requirement (Nathan, 12-15)
"Prefer a general reconciliation rule using existing records over an expanding collection of special-case warnings. Unknown status must not imply completion." / "Ensure the proposed dashboard distinguishes confirmed neglected commitments, suspected discrepancies and historical records lacking sufficient evidence. ... unknown also must not imply confirmed failure." / "Keep the Command Center read-only, use existing records and refresh mechanisms, and avoid additional infrastructure. The objective is reliable commitment accounting and visibility, not another administrative system. Preserve legitimate prioritization and deferral without allowing authorized work to disappear."

## The rule
One pure, read-only function gives each known commitment a **disposition**, the **quality of its evidence**, a **reason** and a **reference to the existing record**. If the evidence does not support a disposition, the answer is "unaccounted". Silence is never completion and never failure.

| Disposition | Evidence needed |
|---|---|
| Completed | What he asked for, part by part, compared with what was shown to work. Built, landed, checked live and accepted by him stay separate facts |
| Cancelled or superseded | His words, or a link to the successor. The successor is accounted for on its own; superseded is not completed |
| Active | Observed work: a linked session, turn or worker, commits or not. A queued job or a watcher is "continues by itself". A recent code commit is "recent progress", not active |
| Waiting | A specific dependency or a question that is still unanswered and visible to him, with an owner and a next check |
| Deferred | Authorized, not started or not finished, with a credible reason and a place in the order. Re-confirmed within 14 days |
| Not authorized | A proposal. Never counted as neglected |
| Unaccounted | Anything else, including "cannot observe" |

An unreadable status entry decides nothing by itself: it stays visible with its id and what is wrong, and other evidence for that commitment still counts. Conflicting or reused ids are shown as conflicts, never attached by guess (R275 carries both the invertebrates and the bubblers).

A failed submission clears only when its content is on main, or it is explicitly superseded or abandoned. The same title on main is not proof. Other work shipped under the same id does not clear it. 48 hours and 14 days are settings, not proof of anything.

## What the dashboard shows
| Group | Meaning | Display |
|---|---|---|
| **Confirmed neglected** | authorized, checked as not delivered, not active, not waiting, no valid deferral | listed first |
| **Needs a check** | records contradict each other or git; or logged since 12-15 with no supported disposition | listed, never called failed |
| **Authorized, waiting its turn** | valid deferrals, in order, with reason and age | ordinary backlog, listed |
| **Not enough evidence** | logged before 12-15, nothing either way | one count, opens to a plain list |

"Confirmed" always needs a recorded check by a coordinator. A deferral whose reason goes stale moves to "needs a check", so capacity cannot become a permanent excuse. The start date is fixed, so a new request can never age into the last group.

Read-only: no new page, store, service, schedule or control. It reads the function's result and has no rules of its own. If a source cannot be read it keeps the last good copy with its age, marks that source unknown, and draws no conclusion from what is missing. It says which version of the records it read, because records not yet on main are invisible to it.

### Output the dashboard reads
One object: `{ sourceTime, sourceRevision, readErrors: [{ source, problem, lastGoodAt }], counts: { <group>: n }, items: [...] }`.
Each item: `{ id, disposition, group, evidence, reason, record, since }`.
- `disposition`: completed, cancelled, superseded, active, waiting, deferred, not-authorized, unaccounted.
- `group`: neglected, check, deferred, no-evidence, or null when nothing needs showing.
- `evidence`: verified (checked against what was asked), observed (measured by the refresh), reported (a record says so), none, conflicting.
- `reason`: one plain sentence. `record`: file and id of the existing record. `since`: when this disposition began, or null.
It is computed on each read and never stored as a record of its own.

## When it runs
- **On the dashboard's existing refresh**, which already watches the request and status files, so a logged commitment shows without any coordinator turn.
- At a coordinator's turn start and in `check`.
- **Before ending the turn** that logs or changes a commitment (existing same-turn logging rule): it must have an owner and an action, or a valid deferral. Approved work need not start at once.

R386 would have shown at the first successful refresh after its record could be read. No two-hour guarantee is claimed. The check cannot wake an idle chat.

## Coverage (read-only test; records at `63fdee957`)
| Set | Two warnings | This rule |
|---|---|---|
| 20 dropped or partly dropped requests from the audit | 5 | 17 |
| 6 found later | 1 | 5 |
| **All 26 known problems** | **6** | **22** |
| Of those, dropped work he authorized (20: without the 4 hidden questions, and R171 and R172, whose authorization is unconfirmed) | 6 | 16 |

Missed: R145, R190, R348 (partly done, with live evidence) and V18 (approval never written down).
The rule was shaped on these cases, so this describes known problems; it is not a success rate.

**False alarms.** Of 95 rows the audit called closed with evidence (81) or parked by him (14), the list would have named 3: R166 and R229 wrongly, and R296 because its entry really was unreadable. Another 23 would have been in the quiet count.
**The price of calm.** Before the audit, 11 of the 26 would have been only in that count: R98 R168 R180 R188 R189 R210 R142 R143 R171 R172 R272. Only working the count down finds such rows.
**Same-title matches.** 3 failed commits had been treated as landed because main has a commit with the same title (R265 once, R272 twice). They become "needs a check".

Where the records stand now, by the test script (it predates the deferral group): 35 need a check, 217 not enough evidence, 13 authorized and undelivered. Of those 13, R312 is a standing objective and R239 may be partly delivered; the rest have a place in the order set on 12-15.

Scripts and data: `data/accounting-backtest.py`, `data/accounting-groups.py`, `data/accounting-backtest.json`. They model the idea; they are not the implementation.

## What gets built, after authorization
1. `account(commitment, evidence)` in `scripts/ledger-lib.mjs`, with the dispositions above. Observed sessions are optional evidence; without them the answer about activity is "cannot observe", never "not active". The coordinator's recorded check behind "confirmed neglected" goes in an existing field of `current.json` (which one is settled in the build). C42.
2. One validator for saving and reading; `scripts/state-lib.mjs` uses it. Old shapes stay readable; one bad row never hides the rest. C42.
3. `scripts/status.mjs` prints the groups; `--json` gives the evidence gathered for each item. It cannot see sessions, so its counts may differ from the dashboard's, and its output says so. Flags in `scripts/current-sync.mjs` go only once the same cases are shown to be covered. C42.
4. Two lines in the existing rules: closing compares the request, part by part, with the evidence and links what is left; check before ending a turn that logs a commitment. C42.
5. Dashboard: on the existing refresh its adapter imports the same `account()`, adds its own session observations as evidence, and shows the result unchanged in the four groups. For a project that has no `account()`, any record of unknown state goes in "not enough evidence", never in history or finished. SWP coordinator.

## Acceptance checks
- R386 appears as authorized and not started, whatever section it is in and with no status entry.
- Unreadable entries and the R277 mismatch stay visible. An unanswered question to him shows; an answered or withdrawn one is not asked again.
- Partial delivery, a failed branch whose title is on main, and unrelated work under the same id do not clear a commitment.
- Real completion, cancellation, a valid deferral, linked work with no commit yet and a genuine automatic continuation are not called neglected.
- A missing or old source neither drops rows nor invents evidence.
- The dashboard's groups and counts equal the function's result for the same evidence, with nothing written.
- The 26 cases are replayed and reported, with the four known misses documented or shown resolved by evidence.
- A small sample of good and deferred rows (false alarms), and three of his recent messages not used here (one pasted instruction, one change or withdrawal, one with several requests), traced to their records by hand.

## Blind spots, documented and left open
1. **Partly finished requests.** The closing comparison reduces new cases. It does not find old ones.
2. **Requests never written down.** The same-turn rule and the small sample reduce them. No chat crawler.
3. **Work that shipped but is not what he meant.** Only his look or a live check against his words shows that.

Old records are settled in small batches inside normal `check` work, his quoted requests first, each with its evidence or left unknown. No bulk closing, and no duty to re-test every old feature. Newly surfaced work is not all started at once.

## Disposition of the review
| Finding | Disposition |
|---|---|
| P2-01 accounting, execution and disposition (ACTION) | Fixed: seven dispositions; valid deferral is its own group. Replaces revision 3's idea that a deferred item stays "neglected" |
| P2-02 movement and delivery evidence (ACTION) | Fixed: active needs observed work; same title is not landing. Confirmed on our data: 3 cases |
| P2-03 close the scope, not the row (ACTION) | Fixed: part-by-part comparison at closing. Old rows not reopened for it |
| P2-04 capture and read path (ACTION) | Fixed: existing refresh plus end-of-turn check; source age and coverage shown; small sample instead of a crawler |
| P2-05 one validator, one projection (ACTION) | Fixed: built steps 1, 2, 3 and 5; bad rows stay visible; id conflicts shown |
| P2-06 coverage is descriptive (INFO) | Adopted: 16 of 20 reported apart from 22 of 26; false alarms measured |

None declined, none open.

**What the reviewer did not see** (written after `0475b50eb`): the four display groups and their names, the fixed start date, the false-alarm and same-title measurements, the output format above, and the handling of observed sessions and of projects without `account()` in steps 1, 3 and 5. The groups come from Nathan's instruction and P2-01; the result review covers all of them.

The review had the full request text but did not open the repository or run anything; its verdict is on the design.
