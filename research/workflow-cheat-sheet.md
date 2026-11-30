# Glass Box workflow: Nathan's cheat sheet (2026-11-30)

One page: only what YOU are responsible for. Chats handle the rest (skills, hooks, merge queue).

## How work flows
You ask the **coordinator** -> it logs the ask (requests.md) and starts a **lane** -> the lane commits and queues ->
GitHub tests it -> **lands on main only if green** -> deploys -> you review on **tanklook.com**.
"Merged" is not "live": the build number in the app header (or "Build N" at the end of a reply) tells you what is live.

## Do
1. **Check usage once at the start of the day.** Daily share = weekly limit / workdays left. When it's spent, start no new chats.
2. **Start chats right.** Sonnet by default. Opus only for design / judgment you start on purpose. Fable only in a fresh
   chat with one question and a brief file. Code work goes in a **worktree** chat; the shared folder is for docs,
   questions and the coordinator.
3. **Send every new ask to the coordinator** (bug, feature, fix), even one you notice in a lane chat.
4. **Say "check"** to the coordinator to see what landed, what's waiting on you (with pictures) and what can start.
   **Answer waiting questions promptly**: they block lanes.
5. **Hand off long chats.** At a work-unit boundary, around 120 turns: open a fresh chat with the one-line paste prompt.
6. **Keep the crowd small.** About 3 to 6 active lanes. Archive finished chats when offered.
7. **Review on the live site** and approve or list fixes. For fish: approve, fix (list) or hold, per fish.

## Don't
- Ask a chat to **push to main**, skip the queue or skip tests. Everything goes through the queue.
- Leave **Opus or Fable** doing routine work, or keep a chat going long past its handoff point.
- Start several chats on the **same files** at once.
- Ask for **fish colour variants** before every base model is approved, or a new look without reference photos.
- Paste long prompts into new chats: the coordinator gives you one-liners.

## Words that start a procedure
| You say | What happens |
|---|---|
| "check" | Coordinator sweep: landed, waiting on you, unshipped work, chats to start, dev servers |
| "paul revere" | Wakes every chat stuck after a reboot or network drop, then reports |
| "hand off" | Writes the handoff and gives you the paste prompts |
| "show me the fish" / "review" | Per-fish 4-view sheets plus a tank shot, for your verdict |

## Guardrails (what pushes back when the workflow is skipped)
| If you... | You get |
|---|---|
| Run routine work on Opus or Fable | A one-line warning at the top of the chat's reply (once per chat) |
| Keep a chat going past ~120 prompts | A handoff reminder, repeated every 20 prompts |
| Start a chat while 6+ others are busy | A one-line "can this wait?" note |
| Start a code chat in the shared folder | A note to use a worktree chat instead |
| Ask for a direct push / skipping tests | A warning, and the push itself is refused (git_guard) |
| Finish with uncommitted edits | The chat is stopped once and told to commit (commit_check) |
| Push while main is red and frozen | Refused; only the fix lane can push (freeze file, set by the coordinator) |
