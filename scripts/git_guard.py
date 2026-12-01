r"""PreToolUse guard for Glass Box git commands.

1. Shared folder only (C:/Users/nreed/Glass Box; Nathan 2026-10-19): no git command that can lose another chat's
   uncommitted work. A `git pull --rebase --autostash` once lifted every chat's edits out and failed to put one back;
   a memory rule ("stage by path") did not prevent it, this hook does. Denied there, each with the safe way:
     - git stash (except list / show), any --autostash  -> moves everyone's edits out and back
     - git reset --hard, git checkout -- / ., git restore (without --staged), git clean -f  -> discards edits
     - git commit -a / --all, git add -A / --all / .     -> commits other chats' work
     - git push, git pull                                -> use scripts/ship.sh, which never touches the folder's edits
2. Every Glass Box checkout (shared folder and worktrees), merge queue (Nathan 2026-11-30):
     - git push to main  -> scripts/queue.sh (worktree) or scripts/ship.sh (shared folder); main only receives merges
                            the queue has tested. No exceptions: the push-freeze file was retired 2026-11-30 (the
                            queue's re-test and auto-revert do its job). Nathan can still push by hand from his own
                            terminal; this hook only governs Claude's tool calls.
Paths are compared as lowercase forward-slash strings so the merge queue's smoke test (Linux) exercises the same code.
"""
import json, re, sys

GIT = r"\bgit(?:\s+-[Cc]\s+(?:\"[^\"]*\"|'[^']*'|\S+))*\s+"   # git, optionally -C <path> / -c k=v, then the subcommand
ARGS = r"[^|;&\n]*"                                             # the rest of that one command
RULES = [
    (GIT + r"stash\b(?!\s+(list|show)\b)", "git stash lifts out every chat's uncommitted edits in this shared folder."),
    (GIT + ARGS + r"--autostash\b", "--autostash stashes every chat's uncommitted edits in this shared folder."),
    (GIT + r"reset\b" + ARGS + r"--hard\b", "git reset --hard discards other chats' edits."),
    (GIT + r"checkout\b" + ARGS + r"(\s--(\s|$)|\s\.(\s|$))", "git checkout -- <path> discards edits."),
    (GIT + r"restore\b(?!" + ARGS + r"--staged)", "git restore (without --staged) discards edits."),
    (GIT + r"clean\b" + ARGS + r"\s-\w*f", "git clean -f deletes other chats' new files."),
    (GIT + r"commit\b(?:\s+-[b-zB-Z]+\b)*\s+(-[a-zA-Z]*a[a-zA-Z]*\b|--all\b)", "git commit -a takes other chats' edits."),
    (GIT + r"add\b" + ARGS + r"(\s-A\b|\s--all\b|\s\.(\s|$))", "git add -A / . stages other chats' edits."),
    (GIT + r"(push|pull)\b", "Pushing or pulling here can collide with other chats' edits."),
]
HOW = ("To commit and queue: scripts/ship.sh -m \"message\" <your files>  (bash). It commits only the named files and "
       "queues them, and never stashes, rebases or resets this folder. To unstage use git restore --staged <file>. "
       "Anything else: ask Nathan.")
MAIN_PUSH = GIT + r"push\b" + ARGS + r"[\s:+](?:refs/heads/)?main(?=\s|$)"   # origin main, HEAD:main, :refs/heads/main
PATH = r"""("[^"]*"|'[^']*'|[^\s;&|]+)"""


def key(p):
    """Path as a lowercase forward-slash string, the same on Windows and Linux; Git Bash /c/... becomes c:/..."""
    p = (p or "").strip().strip("\"'").replace(chr(92), "/")
    m = re.match(r"^/([a-zA-Z])/(.*)$", p)
    if m:
        p = m.group(1) + ":/" + m.group(2)
    return re.sub(r"/+", "/", p).lower().rstrip("/")


def shared(p):
    k = key(p)
    return k.startswith("c:/users/nreed/glass box") and "/.claude/worktrees" not in k   # lane worktrees have one owner


def glassbox(p):
    """Any Glass Box checkout: the shared folder, its .claude/worktrees, ../Glass-Box-*, or a scratchpad worktree of a Glass Box chat."""
    k = key(p)
    return k.startswith("c:/users/nreed/glass box") or k.startswith("c:/users/nreed/glass-box-") or "glass-box" in k.replace(" ", "-")


def deny(reason):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                                             "permissionDecisionReason": reason}}))
    sys.exit(0)


def segments(cwd, cmd):
    """Each command in a chain with the folder it runs in: cd / Set-Location carry over, -C applies to its own git."""
    here = cwd
    for seg in re.split(r"&&|\|\||;|\||\n", cmd):
        m = re.match(r"\s*(?:cd|Set-Location)\s+" + PATH, seg)
        if m:
            here = m.group(1)
            continue
        c = re.search(r"\bgit\s+-C\s+" + PATH, seg)
        yield (c.group(1) if c else here), seg


def main():
    try:
        data = json.loads(sys.stdin.buffer.read().decode("utf-8-sig"))   # a PowerShell pipe adds a BOM
    except Exception:
        sys.exit(0)
    cmd = (data.get("tool_input") or {}).get("command") or ""
    if "git" not in cmd:
        sys.exit(0)
    cmd = re.sub(r"""\s-m\s+("(?:[^"\\]|\\.)*"|'[^']*')""", " -m MSG", cmd)   # commit messages may say anything
    for where, seg in segments(data.get("cwd") or "", cmd):
        if glassbox(where) and re.search(MAIN_PUSH, seg):
            deny("Merge queue: nothing is pushed to main directly (Nathan 2026-11-30). In a worktree run "
                 "`bash scripts/queue.sh` (pushes HEAD to ready/<name>; the Merge queue workflow tests it and lands it "
                 "only if green). In the shared folder use scripts/ship.sh (docs and tooling only). Pushing your own "
                 "branch (HEAD:refs/heads/<branch>) as a backup is fine. Do not look for another way onto main.")
        if shared(where):
            for pat, why in RULES:
                if re.search(pat, seg):
                    deny(f"Shared-folder git guard: {why} {HOW}")


if __name__ == "__main__":
    main()
