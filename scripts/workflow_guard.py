r"""UserPromptSubmit hook: push back on Nathan when a chat drifts from the agreed workflow (Nathan 2026-11-30: "We should
have guardrails built in so if I do something wrong and deviate from the decided optimal workflow, I get some kind of
pushback"). Trimmed the same day after a Fable review: only warnings that stay meaningful at 15-25 parallel chats.
The one-page version is research/workflow-cheat-sheet.md.

It never blocks a prompt. When a rule trips it adds a note the chat must relay to Nathan in one line at the top of its
reply, then carry on.
  usage   first prompt of the day in any Glass Box chat: the chat reads the plan usage (get_usage) and tells Nathan
          the day's share (weekly % left / workdays to the reset) and how much of it is used.
  model   chat runs on Opus or Fable (default is Sonnet; Opus only for design / judgment on purpose; Fable only in a
          fresh short chat with one question). Once per chat.
  long    chat has passed ~120 prompts or a ~12 MB transcript; repeats every 20 prompts, like the standing handoff reminder.
(Removed after review: "6+ chats busy" fired constantly; shared-folder code is refused by ship.sh; a push to main is
refused by git_guard.py.)
"""
import json, os, re, sys, tempfile, datetime

LONG_TURNS, LONG_BYTES, REPEAT = 120, 12_000_000, 20
DAY_FILE = os.path.join(os.path.expanduser("~"), ".claude", "gb-usage-day.txt")


def tail(path, n):
    with open(path, "rb") as f:
        f.seek(0, 2)
        size = f.tell()
        f.seek(max(0, size - n))
        return f.read().decode("utf-8", "replace"), size


def prompts(path):
    k = 0
    with open(path, "rb") as f:
        for line in f:
            if b'"type":"user"' in line and b'"tool_result"' not in line and b'"isMeta":true' not in line:
                k += 1
    return k


def main():
    try:
        d = json.loads(sys.stdin.buffer.read().decode("utf-8-sig"))
    except Exception:
        return
    sid, tp = d.get("session_id") or "x", d.get("transcript_path") or ""
    state_p = os.path.join(tempfile.gettempdir(), f"gb-workflow-guard-{sid}.json")
    try:
        st = json.load(open(state_p))
    except Exception:
        st = {}
    notes = []

    today = datetime.date.today().isoformat()
    try:
        last = open(DAY_FILE).read().strip()
    except Exception:
        last = ""
    if last != today:
        try:
            open(DAY_FILE, "w").write(today)
        except Exception:
            pass
        notes.append("First Glass Box prompt today: call get_usage once and tell Nathan the day's share in one line: "
                     "weekly all-models % used, % left, workdays (Mon-Fri) until the weekly reset, and day's share = "
                     "% left / workdays left. If today's share already looks spent, say so: no new chats today.")

    n, size, text = 0, 0, ""
    if tp and os.path.exists(tp):
        n = prompts(tp)
        text, size = tail(tp, 400_000)

    models = re.findall(r'"model":"(claude-[a-z0-9-]+)"', text)
    m = models[-1] if models else ""
    if ("opus" in m or "fable" in m) and not st.get("model"):
        st["model"] = 1
        if "fable" in m:
            notes.append(f"This chat runs on {m}. Fable is for one judgment question in a FRESH short chat (brief in a "
                         "file, no tools, medium effort), never for working chats. Suggest moving this work to Sonnet.")
        else:
            notes.append(f"This chat runs on {m}. The default is Sonnet; Opus is only for design / judgment chats started "
                         "on purpose. If this is routine work, suggest switching to Sonnet (ask before switching).")

    if n >= LONG_TURNS or size >= LONG_BYTES:
        lastn = st.get("long", 0)
        if not lastn or n - lastn >= REPEAT:
            st["long"] = n
            notes.append(f"This chat is at {n} prompts (~{size // 1_000_000} MB transcript). Every turn re-reads all of it. "
                         "Hand off at the next work-unit boundary (handoff skill) and start a fresh chat.")

    try:
        json.dump(st, open(state_p, "w"))
    except Exception:
        pass
    if notes:
        msg = ("WORKFLOW GUARDRAIL (Nathan asked to be pushed back on): say this to Nathan in ONE short line at the top of "
               "your reply, then continue with his request unless he changes course: " + " | ".join(notes))
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "UserPromptSubmit", "additionalContext": msg}}))


if __name__ == "__main__":
    main()
