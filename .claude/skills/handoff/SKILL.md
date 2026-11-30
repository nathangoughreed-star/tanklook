---
name: handoff
description: End a Glass Box work unit or coordinator chat cleanly - write the HANDOFF section, archive finished lanes, write lane or coordinator briefs, and hand Nathan the folder plus one-line paste prompt per new chat. Use at a handoff point, when starting lanes, or at ~12% context / ~120 turns.
---

# Handoff

## When
At a work-unit boundary: the unit landed and its decisions are recorded, and the next task is a different subsystem or a
long mechanical build. Also at about 12 % context or about 120 turns. Not mid-debug or mid-design. Once you call the
handoff point, repeat the "start a new chat" reminder at the end of every reply until Nathan does.

## Write
1. **Your lane section** in `HANDOFF.md` under "Lane sections (current)": heading
   `## <ID>: <title> (<date>; lane <ID>; request R###; branch <b>, base <sha>)`, then state, decisions (dated),
   open items, gaps. Short: a new chat reads only "Start here" plus its own section.
2. **Archive finished lanes.** A lane that is done moves verbatim to the top block of `HANDOFF-archive.md`.
   Keep `HANDOFF.md` under about 80 KB; never read either file whole, grep by heading.
3. **Briefs.** A new lane gets `prompts/lane-<ID>.md`; a new coordinator gets `prompts/coordinator-<n>.md`. A brief holds:
   goal, files it owns, what done looks like, what was ruled out, the coordinator's session id to report to ONCE
   (ready result or a question), "commit and queue with the gb-ship skill (never push main)", and "when done, preview_stop your dev servers".
4. Project state goes in HANDOFF.md; working preferences go in memory; procedures go in skills.
5. Commit with the `gb-ship` skill.

## Hand Nathan the paste prompts (same reply, unasked)
For each new chat: the folder to open it in (a fetched checkout such as `C:/Users/nreed/Glass-Box-coord` when the shared
folder is behind origin/main), then the one-line prompt in its own code block:
`You are lane <ID>. Read prompts/lane-<ID>.md and follow it.`
The coordinator assigns IDs (`ID: Short Title`, never reused; registry in HANDOFF "Start here", Chat IDs).
