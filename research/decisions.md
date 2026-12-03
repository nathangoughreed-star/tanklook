# Nathan's decisions (newest first)

**Rule (2026-12-03): an AI's recommendation, review or "rec" is NOT Nathan's authorization.** Only his own words in chat (or a recorded standing yes) authorize work. The coordinator adds a row here when he decides; relayed ones are marked `relayed, unconfirmed` until he confirms in his own chat. Format: date | his exact words (quoted) or paraphrase marked "(paraphrase)" | scope | source chat | where recorded.

Seeded 2026-12-03 from HANDOFF.md, which records these second-hand (coordinator summaries), so quotes are only exact where shown in quotation marks. Source line numbers are HANDOFF.md as of 2026-12-03.

| Date | Nathan's words | Scope | Source | Status |
|---|---|---|---|---|
| 12-03 | via ChatGPT on gh#4: "I would like to have this dashboard be applicable to all the projects I have going on right now utilizing claude, principally right now the big ones are the yourarium and the engineering calc tool. Even though these are different projects I should still be able to have a tab for each in the same viewer." | Control Center V1 becomes multi-project (tabs); calc data local-only, never in the public repo; generic parts built now, calc adapter held | gh#4 comment 7390506467 | relayed by ChatGPT, unconfirmed by Nathan in chat |
| 12-03 | Nathan to coordinator 33: "I've approved the YourArium Control Center V1 in Issue #4. Proceed." (issue text quotes him: "can you give this to claude to get them started working on it? I like it") | bounded V1 only: local read-only dashboard per gh#4; no V2/V3, no automation, no app changes, no new service; stop at a usable V1 for his review (R291) | this chat + gh#4 | confirmed by Nathan in chat |
| 12-03 | communication/workflow development FROZEN; two bounded fixes (single review PR, inbox.mjs new-comment view) approved ("I approve the two bounded communication improvements. Complete them, then freeze workflow development.") | R289/R290 | this chat | confirmed by Nathan in chat |
| 12-03 | "Nathan 2026-12-03: first order of business; his yes is given" (archive finished chats; paraphrase of C32's handoff) | archive finished chats after confirming their work is on main or failed/ has an owner | C32 handoff, HANDOFF.md "Coordinator handoff 2026-12-03 (C32 -> C33)" | relayed, unconfirmed |
| 12-03 | Token tach 28.55M of a 65.52M day budget: do not act constrained, never turn down work unless very large, then ask first with a size warning (paraphrase) | pacing | memory `behind-pace-dont-ration` | recorded by C33 from Nathan's own chat |
| 12-03 | writeups for ChatGPT-originated lanes in `research/chatgpt/`, raw data committed (paraphrase) | ChatGPT loop | CLAUDE.md "ChatGPT writeups" | in CLAUDE.md |
| 12-02 | gill work for ALL fish; mouth work only for larger fish (about 2.5 in / 64 mm gate); oscar is the reference; betta gills-only; gate 2 (betta, neon) first pass NOT approved (paraphrase) | MG5/MG6 fish anatomy | HANDOFF.md:159, :446 (MG5 -> MG6 sections) | confirmed in lane chats |
| 12-02 | "approved, take both live" | copperband + goby models live | GB1's chat; HANDOFF.md:445 | confirmed in lane chat |
| 12-02 | "thats cool with me" | QU1 merge-queue fixes | HANDOFF.md:444 | relayed, unconfirmed (C31 recorded it) |
| 12-02 | "dont drop work that we finished" | nothing in ready/ or failed/ is deleted until its work is confirmed on main | HANDOFF.md:444 | recorded by C31 |
| 12-02 | keep 1352 KB first-tank budget; clownfish model fine; "delete all non-version-B" fish models (R267); oscar mouth approved; tang colour under blue light intended (R196); relief + sheen ON by default (R274); V17 held; VP 8-segment rhizome accepted (paraphrase) | visual review lanes | C31 handoff, HANDOFF.md:446 | relayed, unconfirmed |
| 12-02 | "yea do all of that ish" (lighter queue; he is the only user, a buggy push is cheap); plant variation default 2x; kuhli head "looks good"; invert gap A first ("rec": hermit crab, anemone, turbo); V31 school bend approved after pleco V05; substrate realism lane from the ChatGPT assessment; bubbles lane approved (CO2 dispenser, bubble filter, bubbler ends) | queue weight, lanes | C30 handoff, HANDOFF.md:433 | relayed, unconfirmed |
| 12-02 | Visual review: external review, Fable triage and ChatGPT Phase 2 cross-review agreed and CLOSED, no more report rounds; execute through normal lanes | visual review process | HANDOFF.md "Cross-review outcome (2026-12-02 ... Nathan accepted)" :147 | relayed, unconfirmed |
| 12-02 | A "render after" model if pour-brush lag stays bad (his fallback) | TV1 substrate pour | HANDOFF.md:455 | relayed, unconfirmed |
| 12-01 | "sharper rolled rim" try rejected (reverted); gill slit curve FINAL (his 19 clicks) | MG3/MG4 mouth | HANDOFF.md:167, :172 | relayed, unconfirmed |
| 12-01 | "explore/start X": start the work the same turn and present results; never gate on a go or file conflicts (paraphrase) | working rule | memory `start-work-then-present` | recorded |

Where an item above says "paraphrase", the exact words are in the named chat, not in git; fetch them with `search_session_transcripts` before relying on the wording.
