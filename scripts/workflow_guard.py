r"""UserPromptSubmit hook: push back on Nathan when a chat drifts from the agreed workflow (Nathan 2026-11-30: "We should
have guardrails built in so if I do something wrong and deviate from the decided optimal workflow, I get some kind of
pushback"). The one-page version is research/workflow-cheat-sheet.md.

It never blocks a prompt. When a rule trips it adds a note that the chat must relay to Nathan in one line at the top of
its reply, then carry on. Each rule fires once per chat (the turn-count rule repeats every 20 turns, as the standing
handoff reminder does). State is a small JSON file per session in %TEMP%.

Rules:
  model      chat runs on Opus or Fable (default is Sonnet; Opus only for design / judgment on purpose; Fable only in a
             fresh short chat with one question)
  long       chat has passed ~120 prompts or a ~12 MB transcript (hand off at a work-unit boundary)
  crowd      first prompt of a chat while 6+ other Glass Box chats were active in the last 10 minutes
  shared     first prompt of a chat started in the shared folder (code work belongs in a worktree)
  push       Nathan asks for a direct push to main / skipping the queue or the tests
"""
import json, os, re, sys, time, glob, tempfile

PROJECTS = os.path.expanduser(r"~\.claude\projects")
SHARED = os.path.normcase(os.path.normpath(r"C:\Users\nreed\Glass Box"))
LONG_TURNS, LONG_BYTES, REPEAT = 120, 12_000_000, 20
CROWD, CROWD_WINDOW = 6, 600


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
    sid, tp, cwd, prompt = d.get("session_id") or "x", d.get("transcript_path") or "", d.get("cwd") or "", d.get("prompt") or ""
    state_p = os.path.join(tempfile.gettempdir(), f"gb-workflow-guard-{sid}.json")
    try:
        st = json.load(open(state_p))
    except Exception:
        st = {}
    notes = []

    n, size, text = 0, 0, ""
    if tp and os.path.exists(tp):
        n = prompts(tp)
        text, size = tail(tp, 400_000)
    first = n <= 1

    # model: the latest assistant entry names the model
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

    # long chat
    if n >= LONG_TURNS or size >= LONG_BYTES:
        last = st.get("long", 0)
        if not last or n - last >= REPEAT:
            st["long"] = n
            notes.append(f"This chat is at {n} prompts (~{size // 1_000_000} MB transcript). Every turn re-reads all of it. "
                         "Hand off at the next work-unit boundary (handoff skill) and start a fresh chat.")

    # crowd + shared folder: only on a chat's first prompt
    if first and not st.get("first"):
        st["first"] = 1
        now, busy = time.time(), 0
        for f in glob.glob(os.path.join(PROJECTS, "C--Users-nreed-Glass-Box*", "*.jsonl")):
            if os.path.normcase(f) == os.path.normcase(tp):
                continue
            try:
                if now - os.path.getmtime(f) < CROWD_WINDOW:
                    busy += 1
            except OSError:
                pass
        if busy >= CROWD:
            notes.append(f"{busy} other Glass Box chats were active in the last 10 minutes. Each one costs tokens and "
                         "machine time; check whether this can wait or join an existing chat.")
        c = os.path.normcase(os.path.normpath(cwd))
        if c == SHARED:
            notes.append("This chat started in the shared folder. For code changes, a worktree chat is the default "
                         "(no collisions with other chats; queue.sh ships it). Docs, questions and coordinator work are fine here.")

    # asking to bypass the queue / tests
    if re.search(r"\b(push|force)\b[^.\n]{0,40}\b(to )?main\b|\bskip (the )?(queue|tests?)\b|\bno-verify\b|\bbypass (the )?(queue|guard)\b", prompt, re.I):
        notes.append("Nathan asked for something that skips the merge queue or the tests. Everything reaches main through "
                     "the queue (tested on GitHub, lands only if green); a direct push is refused by git_guard.py. "
                     "Offer the queue; only the freeze-exempt fix lane may push main directly.")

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
