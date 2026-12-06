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

## Coordinator handoff: verify the successor before you stop (Nathan 2026-12-06)
"Going forward, a coordinator handoff must include verification that the successor is running and remotely accessible
before the predecessor stops." So the predecessor coordinator:
1. Launches the successor itself (`mcp__ccd_session__start_session`, folder = a fetched checkout at origin/main, prompt
   `You are Coordinator <n>. Read prompts/coordinator-<n>.md and follow it.`). A paste prompt alone is not a handoff.
   If the app refuses the start (e.g. this chat was itself started by another session and Nathan is on Remote Control),
   say so at once, hand Nathan the folder and paste prompt, and do NOT stop: keep checking with `list_sessions` until
   the successor exists, then do steps 2-3.
2. Confirms with `mcp__ccd_session_mgmt__get_session` that the successor exists and has run a turn on the brief.
3. Turns Remote Control on for it (`mcp__ccd_session_mgmt__set_remote_control`, enabled true) and confirms
   `remoteControlState` is "on".
4. Tells Nathan both facts (running, remote on, with the session link) in its last reply, and only then stops.
Program lanes are real sessions, not in-process subagents (subagents die with their coordinator chat); the coordinator
turns Remote Control on for each lane it starts.

## Hand Nathan the paste prompts (same reply, unasked)
For each new chat: the folder to open it in (a fetched checkout such as `C:/Users/nreed/Glass-Box-coord` when the shared
folder is behind origin/main), then the one-line prompt in its own code block:
`You are lane <ID>. Read prompts/lane-<ID>.md and follow it.`
The coordinator assigns IDs (`ID: Short Title`, never reused; registry in HANDOFF "Start here", Chat IDs).
