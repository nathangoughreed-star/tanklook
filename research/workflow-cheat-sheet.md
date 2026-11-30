# Glass Box workflow: Nathan's cheat sheet (v2, 2026-11-30, after the Fable review)

One page: only what YOU own. Model choice, worktree vs shared folder, lane count, file overlap, turn counting and
usage arithmetic are handled by the coordinator, the hooks and `check`.

## How work reaches tanklook.com
You ask the **coordinator** -> it logs the ask and starts a **lane** -> the lane commits and queues -> GitHub tests it ->
**lands on main only if green** -> deploys -> you review on **tanklook.com**.
"Merged" is not "live": the build number in the app header (or "Build N" at the end of a reply) tells you what is live.

## Your four jobs
1. **Send every ask to the coordinator**: bugs, features, fixes, even one you spot inside a lane chat.
2. **Answer what's waiting on you.** Say "check"; it lists questions and reviews, with pictures.
   **More than 8 items waiting on your review: no new lanes. Review first.**
3. **Review on the live site**: approve or list fixes. Fish: approve, fix or hold, per fish.
4. **Stop when the day's share is spent.** The first chat of each day tells you the share; after that, no new chats.

## Don't
- Ask a chat to push to main or skip the tests. (It will refuse.)
- Keep chatting in a chat that tells you to hand off. Start the fresh chat with its one-line prompt.
- Ask for fish colour variants before every base model is approved, or a new look without reference photos.

## When something looks wrong
**A change isn't live an hour after it was "queued"?** Say "check". It names the failed entry and who is fixing it.

## Say this
| You say | What happens |
|---|---|
| "check" | Landed, waiting on you, failed or unshipped work, what can start |
| "paul revere" | Wakes every chat stuck after a reboot or network drop |
| "hand off" | Writes the handoff and gives you the paste prompts |
| "show me the fish" | 4-view sheet per fish plus a tank shot, for your verdict |

## Guardrails (what pushes back)
| If... | You get |
|---|---|
| A chat runs on Opus or Fable | A one-line warning at the top of its reply |
| A chat passes ~120 prompts | A handoff reminder, repeated every 20 prompts |
| You ask for a push to main or skipped tests | Refused; the change goes through the queue |
| A shared-folder chat tries to ship code | Refused; code goes in a worktree chat |
| Waiting reviews pass 8 | "check" proposes no new lanes until you review |
| A change breaks main after landing | The queue reverts it automatically |

**The one number to watch:** hours per week the live site is behind main (`node scripts/red-hours.mjs`).
Last week: 98.9 h. Target: under 2 h.
