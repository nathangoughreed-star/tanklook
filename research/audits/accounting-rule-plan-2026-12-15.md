# Plan: one accounting rule for every commitment (R391)

Status: PLAN, revision 2 (adds one validator and the dashboard half; revision 1 was never reviewed). Nothing implemented. Needs independent plan review first (Nathan 12-15). Author: C42.

## Requirement (Nathan, 12-15, exact words)
"Both proposed warnings are useful, but would they have caught R386 before I asked about it? R386 was authorized, never started, absent from current.json and incorrectly filed under closed work. The correction must also account for authorized commitments without execution records, missing status entries, incorrectly closed work and failed submissions without exact branch references. Use the existing reconciliation results to evaluate detection coverage. I want to know which genuinely dropped commitments the proposed correction would and would not detect. Prefer a general reconciliation rule using existing records over an expanding collection of special-case warnings. Unknown status must not imply completion. Obtain independent review of the proposed approach before implementation, under our established workflow."

## Answer to his question
No. The two warnings first proposed (finished work not merged; "executing" with nobody on it) would not have caught R386. It had no failed branch and no status entry, so neither had anything to look at.

## The rule
**Every commitment is either accounted for by evidence, or it is listed as unaccounted.** There is no third state, and silence is never completion.

Accounted for means exactly one of:
1. **Closed with evidence:** a live build or screenshot on record, or Nathan's own words parking or superseding it.
2. **Moving, observed:** a commit that touches something other than records and names the request, in the last 48 h, or a live lane session linked to it. A field that says "executing" is a claim, not evidence. A commit that only logs the request does not count.
3. **Waiting, with a named reason and a date:** a question actually put to Nathan, in an entry he can see, or a capacity or dependency reason, re-confirmed within 14 days.

It runs in both directions over records that exist today:
- every row of `research/requests.md`, **whatever section it sits in**;
- every entry of `research/chatgpt/current.json`; **an entry the reader cannot read counts as no entry**, so it is unaccounted whatever it says;
- every line of `research/decisions.md` (a line with no request id is unaccounted until it gets one or is marked as a policy or an answer);
- every commit on a `failed/` ref that is not on main by patch id or subject (matched to a request by the id in its subject; with no id it is listed on its own).

Any item that does not map to an accounted request is in the list. So a missing entry, a wrong section, a stale "executing" and a stranded branch are not separate warnings; they are all "no evidence".

## Coverage test
Both approaches were run read-only over the records as they stood at `63fdee957` (12-15, before any audit correction). Script and per-row output: `data/accounting-backtest.py`, `data/accounting-backtest.json`. Test set: the 20 requests the audit found dropped or partly dropped and C42 kept after checking.

| Group | Requests | Two warnings | Accounting rule |
|---|---|---|---|
| Never started (8) | R386 R98 R168 R180 R188 R189 R210 R273 | 1 (R273) | 8 |
| Built, never merged (4) | R267 R268 R318 R369 | 4 | 4 |
| Partly done, the rest dropped (8) | R142 R143 R145 R171 R172 R190 R272 R348 | 0 | 5 |
| **Total (20)** | | **5** | **17** |

R386 would have been listed from the commit that logged it (13:50 ET), at the next run of the check. Nathan asked about two hours later. That holds only if the check runs in between, so when it runs is part of the plan.

### Six more, found after the first version of this plan
A second reader (his chat messages since 12-01, and the dashboard's own code) found six the audit had missed. They are the only items here that were not used to design the rule.

| Item | What happened | Two warnings | Rule, first version | Rule, this revision |
|---|---|---|---|---|
| R322 R326 R327 R328 | questions for Nathan the dashboard could not show, because the entries were invalid for its reader | 0 of 4 | 0 of 4 (counted as "waiting on Nathan") | 4 of 4 |
| Bubblers (12-02; now R392) | built, stranded on a failed branch, no row of its own | 1 | 1, under the wrong id (R275 was reused) | 1 |
| V18 water depth (12-03) | "i approved it" was never written down; later turned off as "no approval on record" | 0 | 0 | 0 |
| **Total (6)** | | **1** | **1** | **5** |

All 26 together: two warnings 6, this revision 22. The first version scored 17 of 20 on the set it was designed around and 1 of 6 on new items. That is the clearest sign that the 17 should not be read as a general rate.

Cause of the hidden questions: two validators. `state-lib.mjs validateCurrent` checks on saving, `ledger-lib.mjs validateEntry` on reading, and they disagree in both directions: eight entries passed the first and failed the second; R277 ("superseded") passes the second and fails the first. The eight were corrected on 12-15; the cause is still there.

### What it would NOT detect
1. **Partly finished work that has live evidence:** R145, R190, R348. One part went live, so the request looks closed. Proposed: closing a row requires a `remaining:` note (none, or the id that carries the rest). This relies on an honest note; no existing record proves it.
2. **Anything never written down:** a wish or an approval in a chat that nobody logged leaves no record. V18 is a real case. The rule cannot see it.
3. **Shipped but wrong or incomplete:** evidence shows that something landed, not that it does what he asked.
4. **False movement:** a code commit that merely mentions an id hides it for 48 h.
5. **Work in progress with no commit yet** is listed as unaccounted unless its session is linked. That is a false alarm, not a miss.

### Cost: the list starts long
It would list 276 of 390 requests on day one: 232 with no status and no evidence, 19 closed without evidence, 10 with built work not on main, 7 with an unreadable entry, 5 unverified, 2 "executing" with no work seen, 1 waiting without a current reason. About 198 of them are probably shipped, but nobody recorded proof. Also 25 of 82 decision lines have no request id. One of those, "approved, take both live" (12-02, the copperband and goby), was dropped and broke a saved tank on 12-15 (R388).
A list of 276 would be ignored. So: show one number plus the contradictions first (built but not on main, unreadable entry, "executing" with no work, closed without evidence: 38 rows), then rows carrying his own words, then the rest. Settle the rest once, in batches, by checking the live app. Never bulk-mark them finished.

## Smallest implementation (after review and Nathan's yes)
- One pure function, `account(commitment, evidence)`, in `scripts/current-sync-lib.mjs`, with the 26 cases above as its test, including the four it must be seen to miss.
- `scripts/status.mjs` calls it and prints the count and the list. The flags in `current-sync.mjs` that it makes redundant are removed, not kept beside it.
- It runs where a coordinator already runs something: at turn start and in `check`, and when a records change is queued, where a NEW unaccounted row is named so it is settled in the same turn.
- **One validator.** Saving and reading use the same function, so an entry that cannot be read is refused when saved, and counts as unaccounted if it exists anyway. The second copy is deleted.
- **Dashboard half** (built by the SWP coordinator, after this review and Nathan's yes): "Unknown state leaves history. The single classifier (lib/humanize.mjs) gives it its own group, State unknown, counted on the overview as one line per project with the coordinator responsible, expandable, with the reason (no entry, or what is invalid). It is never shown as finished, as history or as a question to Nathan. Once the accounting rule exists the dashboard reads its result and makes no judgment of its own. No new page, store, service or control."
- No service, no schedule, no new store.

## Limits of this evidence
The test set comes from an audit of the same records, so a drop that left no trace is missing from it by construction: 17 of 20 is coverage of KNOWN drops, not of all drops; the six later finds show it. The audit's class "shipped, never ticked" (229) was judged from text and commits, not by testing features. The live-evidence match is a text pattern and can be fooled. 48 h and 14 days are choices, not measurements. R171 and R172 came from a strategy review, and his explicit yes to them was not found.
