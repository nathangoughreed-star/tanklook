"""ChatGPT sheet queue (method row 59): Nathan makes the sheets on his own ChatGPT plan; this script does the copying and filing.
For each fish folder in the queue it:
  1. copies the folder's prompt.txt to the clipboard and opens a new ChatGPT chat in the default browser;
  2. waits for a new image in Downloads (the ChatGPT download button), then files it in the folder as sheet.webp (lossless) and
     keeps the download as sheet-download.<ext>, with sheet.json recording where it came from and when;
  3. moves on to the next fish.
Nathan's part per fish: Ctrl+V, Enter, wait, click download. One new chat per sheet (rule 2: earlier images steer the next one).
While waiting:  s = skip this fish,  r = copy the prompt and open a new chat again,  q = quit.
Usage: python scripts/sheet-queue.py --all              every C:/Users/nreed/fish-sheets/*-gen folder with prompt.txt and no sheet.webp
       python scripts/sheet-queue.py <folder> [<folder>...] [--redo] [--downloads DIR] [--no-open]
  --redo keeps an existing sheet.webp as sheet-prev-<n>.webp and asks again. Then tell the fish chat "sheets are in".

VENTRAL / belly run (R237, 2026-12-16): python scripts/sheet-queue.py --ventral [pleco,oto,sae] [--prompts FILE] [--redo] [--swap-seconds 12]
  Per fish, a NEW ChatGPT window opens with that fish's sheet IMAGE on the clipboard. Nathan's part: Ctrl+V (image attaches), WAIT FOR THE BEEP,
  Ctrl+V again (prompt), Enter, wait, click download. The script keeps the picture on the clipboard for --swap-seconds (default 12) after the window
  opens, then swaps the clipboard to the fish's ventral prompt and beeps twice. Optional earlier swaps: the global hotkey Ctrl+Alt+N (works from the
  ChatGPT window), a sensed Ctrl+V (swaps 2 s after it), or n in the script window. s / r / q as above.
  The download is filed as <fish folder>/ventral.webp (+ ventral.json, ventral-download.<ext>) and the next fish opens by itself.
  Progress is "n of N done", also written to C:/Users/nreed/fish-sheets/ventral-queue-status.json.  A message box + beeps say "queue complete"
  or "stopped early / error".  --dry-run: fake downloads, nothing opened (tests; see .claude/skills/sheet-queue/SKILL.md).
The 5-row run also ends with a message box now."""
import sys, os, re, time, glob, json, shutil, subprocess, webbrowser, atexit
from PIL import Image
SHEETS = 'C:/Users/nreed/fish-sheets'
EXT = ('.png', '.jpg', '.jpeg', '.webp')


def clip(text):
    p = os.path.join(os.environ.get('TEMP', '.'), 'sheet-queue-prompt.txt'); open(p, 'w', encoding='utf-8').write(text)
    subprocess.run(['powershell', '-NoProfile', '-Command', f"Set-Clipboard -Value (Get-Content -Raw -Encoding UTF8 '{p}')"], check=True)


def clip_image(path):
    """Put a picture (not text) on the clipboard so Ctrl+V in ChatGPT attaches it. .NET cannot read webp, so Pillow converts to a temp PNG first."""
    tmp = os.path.join(os.environ.get('TEMP', '.'), 'sheet-queue-image.png')
    Image.open(path).convert('RGB').save(tmp)
    ps = ("Add-Type -AssemblyName System.Windows.Forms,System.Drawing;"
          f"$i=[System.Drawing.Image]::FromFile('{tmp}');[System.Windows.Forms.Clipboard]::SetImage($i);$i.Dispose()")
    subprocess.run(['powershell', '-NoProfile', '-STA', '-Command', ps], check=True)


def clipboard_kind():
    """'image', 'text' or 'other' for what is on the clipboard now (used by the tests and the dry run's fake clipboard check)."""
    ps = ("Add-Type -AssemblyName System.Windows.Forms;"
          "if([System.Windows.Forms.Clipboard]::ContainsImage()){'image'}elseif([System.Windows.Forms.Clipboard]::ContainsText()){'text'}else{'other'}")
    return subprocess.run(['powershell', '-NoProfile', '-STA', '-Command', ps], capture_output=True, text=True).stdout.strip()


def clipboard_text():
    """The text now on the clipboard ('' if none), read back with Get-Clipboard."""
    r = subprocess.run(['powershell', '-NoProfile', '-STA', '-Command', "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw"], capture_output=True, text=True, encoding='utf-8')
    return (r.stdout or '').replace('\r\n', '\n').strip()


def load_picture(path):
    """Picture on the clipboard, and PROVEN to be there; otherwise stop loudly (never leave Nathan pasting the wrong thing)."""
    clip_image(path)
    for _ in range(10):
        if clipboard_kind() == 'image': return
        time.sleep(0.3)
    raise RuntimeError(f'the picture did not reach the clipboard ({path}); nothing was opened')


def load_prompt(prompt):
    """Prompt text on the clipboard, and PROVEN to be there (read back and compared). If the clipboard does not hold exactly the prompt, raise: the
    queue then stops with the error box instead of letting a second Ctrl+V paste the picture again (Nathan 2026-12-16: 'kept pasting the image over and over')."""
    clip(prompt)
    want = prompt.replace('\r\n', '\n').strip()
    for _ in range(10):
        if clipboard_kind() == 'text' and clipboard_text() == want: return
        time.sleep(0.3)
    raise RuntimeError('the prompt text did not reach the clipboard (the clipboard still holds the picture or something else). Nothing was pasted by the script; start the command again.')


_VDOWN = [False]


def ctrl_v_pressed():
    """True once per Ctrl+V press anywhere in Windows (GetAsyncKeyState: no hook, nothing recorded). Used only while waiting for the picture paste.
    Polled every 20 ms, so a normal key press (50-150 ms) is seen; the 'pressed since last call' bit catches a faster one."""
    try:
        import ctypes; u = ctypes.windll.user32
        v = u.GetAsyncKeyState(0x56); down = bool(v & 0x8000); ctrl = bool(u.GetAsyncKeyState(0x11) & 0x8000)
        rising = (down and not _VDOWN[0]) or bool(v & 1); _VDOWN[0] = down
        return bool(ctrl and rising)
    except Exception: return False


HOT = None   # threading.Event set by the Ctrl+Alt+N global hotkey


def start_hotkey():
    """Ctrl+Alt+N from anywhere (e.g. the ChatGPT window) forces the picture -> prompt swap. RegisterHotKey on a helper thread; no hook, nothing recorded."""
    global HOT
    import threading, ctypes
    from ctypes import wintypes
    HOT = threading.Event(); ok = threading.Event(); res = {}
    def loop():
        u = ctypes.windll.user32
        res['ok'] = bool(u.RegisterHotKey(None, 1, 0x1 | 0x2, 0x4E))   # MOD_ALT | MOD_CONTROL, N
        ok.set()
        if not res['ok']: return
        m = wintypes.MSG()
        while u.GetMessageW(ctypes.byref(m), None, 0, 0) > 0:
            if m.message == 0x312: HOT.set()
    threading.Thread(target=loop, daemon=True).start(); ok.wait(3)
    if not res.get('ok'): print('  (hotkey Ctrl+Alt+N unavailable: another program holds it; the timer still swaps)', flush=True)


def beep_swap():
    try:
        import winsound; winsound.Beep(1000, 200); time.sleep(0.1); winsound.Beep(1300, 300)
    except Exception: pass


def notify(kind, title, msg, dry=False, block=True):
    """The 'queue complete' signal: beeps + an always-on-top message box + a best-effort toast. kind: 'ok' | 'warn' | 'error'.
    ok = three rising beeps, information icon; warn (stopped early / skipped) and error (crash) = two low beeps, warning / stop icon."""
    print(f'\n*** {title}: {msg}', flush=True)
    try:
        import winsound
        for f, d in {'ok': [(660, 150), (880, 150), (1100, 300)], 'warn': [(440, 300), (330, 500)], 'error': [(330, 400), (220, 400), (220, 600)]}[kind]: winsound.Beep(f, d)
    except Exception: pass
    try:   # toast (works on Windows 10/11 PowerShell 5.1; harmless if it does not)
        t = title.replace("'", ''); m = msg.replace("'", '').replace('\n', ' ')[:200]
        ps = ("[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null;"
              "$x=[Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent('ToastText02');"
              f"$x.GetElementsByTagName('text')[0].AppendChild($x.CreateTextNode('{t}'))|Out-Null;$x.GetElementsByTagName('text')[1].AppendChild($x.CreateTextNode('{m}'))|Out-Null;"
              "[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show([Windows.UI.Notifications.ToastNotification]::new($x))")
        subprocess.Popen(['powershell', '-NoProfile', '-Command', ps], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception: pass
    try:
        import ctypes
        flags = {'ok': 0x40, 'warn': 0x30, 'error': 0x10}[kind] | 0x40000 | 0x10000   # icon | TOPMOST | SETFOREGROUND
        box = (lambda: ctypes.windll.user32.MessageBoxTimeoutW(0, msg, title, flags, 0, 4000)) if dry else (lambda: ctypes.windll.user32.MessageBoxW(0, msg, title, flags))   # tests: auto-closes after 4 s
        if block: box()
        else:
            import threading; threading.Thread(target=box, daemon=True).start()
    except Exception: pass


def write_status(path, state, done, total, detail=None):
    """ventral-queue-status.json: state running | complete | stopped | error, plus the fish done so far (the build chat reads this)."""
    try: json.dump({'state': state, 'done': done, 'total': total, 'updated': time.strftime('%Y-%m-%d %H:%M:%S'), 'detail': detail or ''}, open(path, 'w'), indent=1)
    except OSError: pass


def images(d):
    out = {}
    for f in os.listdir(d):
        if f.lower().endswith(EXT):
            try: st = os.stat(os.path.join(d, f)); out[f] = (st.st_mtime, st.st_size)
            except OSError: pass
    return out


def key():
    try:
        import msvcrt
        return msvcrt.getwch().lower() if msvcrt.kbhit() else None
    except ImportError: return None


def digest(p):
    import hashlib
    return hashlib.md5(open(p, 'rb').read()).hexdigest()


FILED = set()   # hashes of the sheets filed this run: a repeat download of the previous fish (Nathan, 2026-11-24) is not the next fish's sheet


def wait_download(dl, before, ask, tick=None):
    """Returns the path of the first new, finished image in dl, or 's' / 'q'. Skips exact copies of a sheet already filed."""
    seen = {}; last = 0
    while True:
        k = key()
        if k in ('s', 'q'): return k
        if k == 'r': ask(); print('  prompt copied again, new chat opened')
        if tick: tick(k)
        time.sleep(0.02)
        if time.time() - last < 1: continue   # scan Downloads once a second; keys and Ctrl+V are polled fifty times a second
        last = time.time()
        now = images(dl)
        for f, (mt, sz) in now.items():
            if f in before and before[f] == (mt, sz): continue
            if os.path.exists(os.path.join(dl, f + '.crdownload')) or sz == 0: continue
            if seen.get(f) == sz:   # same size two polls running: the download is complete
                p = os.path.join(dl, f)
                try: Image.open(p).verify()
                except Exception: seen[f] = sz; continue
                if digest(p) in FILED:
                    print(f'  ignored {f}: a repeat download of a sheet already filed', flush=True); before[f] = (mt, sz); continue
                return p
            seen[f] = sz


def expect_words(d):
    """Words the right download's title is likely to contain: the folder's species id, common name, genus and epithet (species.txt)."""
    w = {os.path.basename(d.rstrip(chr(47) + chr(92))).split('-')[0].lower()}
    try:
        for ln in open(os.path.join(d, 'species.txt'), encoding='utf-8'):
            if ln.startswith(('COMMON', 'SCI')): w |= {t.strip('.,()').lower() for t in ln.split('=', 1)[1].split()}
    except OSError: pass
    return {x for x in w if len(x) >= 4}


def title_matches(path, d):
    """ChatGPT titles the download from the picture ("Gourami Anatomy Reference Sheet"). A title sharing no word with the fish is suspect
    (the mismatch only warns: titles like "Orthographic Damselfish ..." for a chromis are fine only if the family word is in the name list)."""
    t = os.path.basename(path).lower(); return any(x in t for x in expect_words(d))


def single_instance(dry=False):
    """Only one queue at a time (2026-11-24: six copies ran at once, each overwrote the clipboard and grabbed the others' downloads).
    Starting the command IS the restart (Nathan 2026-12-16: "a single button"): any older sheet-queue run is stopped first (its lock and Ctrl+Alt+N hotkey die with it)."""
    lock = os.path.join(SHEETS, 'sheet-queue-dry.lock' if dry else 'sheet-queue.lock')
    if not dry:
        ps = ("Get-CimInstance Win32_Process -Filter \"Name like 'python%'\" | Where-Object { $_.CommandLine -like '*sheet-queue*' -and $_.CommandLine -notlike '*--dry-run*' "
              f"-and $_.ProcessId -ne {os.getpid()} }} | ForEach-Object {{ Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }}")
        killed = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True).stdout.split()
        if killed: print(f'stopped the older sheet queue run (PID {", ".join(killed)}); starting fresh.', flush=True); time.sleep(0.5)
    else:
        try:
            pid = int(open(lock).read().strip())
            r = subprocess.run(['tasklist', '/FI', f'PID eq {pid}', '/NH'], capture_output=True, text=True)
            if str(pid) in r.stdout and 'python' in r.stdout.lower(): sys.exit(f'another dry run is already running (PID {pid}).')
        except (OSError, ValueError): pass
    open(lock, 'w').write(str(os.getpid()))
    def release():
        try:
            if open(lock).read().strip() == str(os.getpid()): os.remove(lock)
        except OSError: pass
    atexit.register(release)


STALL_S = 360   # minutes-ish a generation may take before the script says so (6 min)
DEFAULT_PROMPTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research', 'fish-sheets', 'prompts', 'ventral-r237-oto-sae-pleco.md')


def ventral_items(ids, prompts_file):
    """One item per fish id: its ventral prompt (the ```text block under the '## n. ... (id <id>, ...)' heading of the prompts file),
    its folder (<id>-<batch>-gen with a sheet.webp) and the picture to attach (the ChatGPT original sheet-download.*, else sheet.webp)."""
    md = open(prompts_file, encoding='utf-8').read()
    prompts = {m.group(1): m.group(2).strip() for m in re.finditer(r'^## [^\n]*?\(id (\w+)[,)][^\n]*\n.*?^```text\n(.*?)^```', md, re.S | re.M)}
    items = []
    for fid in ids:
        if fid not in prompts: sys.exit(f'no ventral prompt for "{fid}" in {prompts_file} (found: {sorted(prompts)})')
        dirs = [d for d in glob.glob(f'{SHEETS}/{fid}-*-gen') if re.fullmatch(fid + r'-[a-z0-9]+-gen', os.path.basename(d)) and os.path.exists(d + '/sheet.webp')]
        if len(dirs) != 1: sys.exit(f'expected one {fid}-<batch>-gen folder with sheet.webp under {SHEETS}, found {dirs}')
        d = dirs[0]; orig = sorted(glob.glob(d + '/sheet-download.*'))
        items.append({'name': os.path.basename(d), 'dir': d, 'prompt': prompts[fid], 'image': orig[0] if orig else d + '/sheet.webp', 'out': 'ventral'})
    return items


def main(argv):
    global SHEETS
    opt = {argv[i]: argv[i + 1] for i in range(len(argv) - 1) if argv[i] in ('--downloads', '--prompts', '--sheets', '--swap-seconds', '--fake-dl-seconds')}
    if '--sheets' in opt: SHEETS = opt['--sheets']
    dry = '--dry-run' in argv; ventral = '--ventral' in argv
    single_instance(dry); swap_s = float(opt.get('--swap-seconds', 12)); start_hotkey() if '--ventral' in argv else None
    dl = opt.get('--downloads', os.path.join(os.path.expanduser('~'), 'Downloads')); redo = '--redo' in argv; noopen = '--no-open' in argv or dry
    flagvals = {v for k, v in opt.items()}
    pos = [a for a in argv if not a.startswith('--') and a not in flagvals]
    status = os.path.join(SHEETS, 'ventral-queue-status.json' if ventral else 'sheet-queue-status.json')
    if ventral:
        items = ventral_items((pos[0].split(',') if pos else ['pleco', 'oto', 'sae']), opt.get('--prompts', DEFAULT_PROMPTS))
    else:
        # --all never takes the colour-form *-f1-gen folders (no colour forms until every base model is approved; PIPELINE step 1)
        if '--all' in argv: q = sorted(d for d in glob.glob(SHEETS + '/*-gen') if os.path.exists(d + '/prompt.txt') and not os.path.exists(d + '/sheet.webp') and not d.endswith('-f1-gen'))
        else: q = pos
        items = [{'name': os.path.basename(d.rstrip('/\\')), 'dir': d, 'prompt': open(os.path.join(d, 'prompt.txt'), encoding='utf-8').read(), 'image': None, 'out': 'sheet'}
                 for d in q if os.path.exists(os.path.join(d, 'prompt.txt'))]
    for p in glob.glob(SHEETS + '/*/sheet-download.*') + glob.glob(SHEETS + '/*/ventral-download.*'): FILED.add(digest(p))   # earlier runs' downloads count as repeats too
    if not items: sys.exit('nothing in the queue (folders need prompt.txt' + ('' if redo else ' and no sheet.webp') + ')')
    total = len(items); what = 'ventral view' if ventral else 'sheet'
    if ventral: print(f'{total} ventral view(s) to make: {[i["name"] for i in items]}.\nPer fish: Ctrl+V (picture), WAIT FOR THE BEEP (the prompt loads by itself {swap_s:g} s after the window opens), Ctrl+V (prompt), Enter, wait, click download.\n  Early swap: Ctrl+Alt+N anywhere, or n here.  s = skip, r = reopen, q = quit\n')
    else: print(f'{total} sheet(s) to make. Per fish: Ctrl+V, Enter, wait, click download.  s = skip, r = reopen, q = quit\n')
    done, skipped, landed, quit_early = [], [], [], False; state = {'stage': 0, 't': 0.0}
    write_status(status, 'running', 0, total)
    try:
        for n, it in enumerate(items, 1):
            d, name, prompt, out = it['dir'], it['name'], it['prompt'], it['out']; target = os.path.join(d, out + '.webp')
            if os.path.exists(target):
                if not redo: print(f'[{n}/{total}] {name}: already has {out}.webp, skipped'); done.append(name); continue
                k = 1
                while os.path.exists(os.path.join(d, f'{out}-prev-{k}.webp')): k += 1
                os.replace(target, os.path.join(d, f'{out}-prev-{k}.webp'))
            def ask():
                if ventral:
                    load_picture(it['image']); state['stage'] = 0; state['t0'] = time.time(); state['warned'] = False; ctrl_v_pressed(); HOT.clear()   # picture is on the clipboard now
                    if dry: print(f'  [dry-run] clipboard holds: {clipboard_kind()} (want image)', flush=True)
                else: clip(prompt)
                if not noopen: webbrowser.open('https://chatgpt.com/', new=1)
            def swap(why):
                load_prompt(prompt); state['stage'] = 2; state['t_swap'] = time.time(); beep_swap(); print(f'  PROMPT LOADED, checked on the clipboard ({why}): Ctrl+V once, Enter. Do not paste again.', flush=True)
                if dry: print(f'  [dry-run] clipboard holds: {clipboard_kind()} (want text)', flush=True)
            def tick(k):
                if not ventral: return
                if state['stage'] == 2:   # stall watchdog: the prompt is loaded but no image has come back
                    if not state['warned'] and time.time() - state['t_swap'] > (20 if dry else STALL_S):
                        state['warned'] = True
                        notify('warn', 'Sheet queue: still waiting for the image', f'{name}: the prompt has been on the clipboard for {int((time.time() - state["t_swap"]) / 60) or 1}+ min and no image has been downloaded. Did the prompt paste (Enter pressed, image finished, download clicked)? Press r in the script window to start this fish over.', dry, block=False)
                    return
                if k == 'n' or HOT.is_set(): swap('hotkey' if HOT.is_set() else 'n key')
                elif state['stage'] == 0 and ctrl_v_pressed(): state['stage'] = 1; state['t'] = time.time()   # optional extra: swap 2 s after a sensed Ctrl+V
                elif state['stage'] == 1 and time.time() - state['t'] >= 2: swap('after your Ctrl+V')
                elif time.time() - state['t0'] >= swap_s: swap(f'{swap_s:g} s timer')
            before = images(dl); ask()
            print(f'[{n}/{total}] {name}: ' + ('picture copied, new ChatGPT window opened. Ctrl+V it, then wait for the beep.' if ventral else 'prompt copied, new ChatGPT chat opened.') + ' Waiting for the download...', flush=True)
            if dry:   # fake the ChatGPT download: a picture named like ChatGPT titles it appears after 4 s
                import threading
                def fake(dd=dl, nm=name):
                    time.sleep(float(opt.get('--fake-dl-seconds', min(swap_s, 6) + 2))); Image.new('RGB', (300, 200), (n * 40 % 255, 90, 150)).save(os.path.join(dd, f'{nm.split("-")[0]} fake ventral view.png'))
                threading.Thread(target=fake, daemon=True).start()
            got = wait_download(dl, before, ask, tick)
            # Title check (2026-11-25: a gourami download from another chat was filed as the harlequin). It no longer stops the queue
            # (Nathan: "I would rather the queue keep going"): a mismatch is filed and flagged in sheet.json, and the build chat looks at
            # every sheet before building it (PIPELINE.md, sheet step), which is the real check.
            match = got in ('q', 's') or title_matches(got, d)
            if not match:
                print(f'  NOTE: the download is named "{os.path.basename(got)}", which shares no word with {name}; filed anyway, flagged for the visual check.', flush=True)
            if got == 'q':
                print('  quit'); quit_early = True; skipped += [x['name'] for x in items[n - 1:]]; break
            if got == 's': print('  skipped'); skipped.append(name); continue
            ext = os.path.splitext(got)[1].lower(); keep = os.path.join(d, out + '-download' + ext)
            FILED.add(digest(got)); shutil.move(got, keep)
            im = Image.open(keep); im.load(); im.convert('RGB').save(target, lossless=True)
            json.dump({'download': os.path.basename(got), 'filed': time.strftime('%Y-%m-%d %H:%M'), 'size_px': list(im.size), 'generator': 'ChatGPT (Nathan, web)',
                       'prompt_chars': len(prompt), 'title_match': match, **({'view': 'ventral', 'attached': os.path.basename(it['image'])} if ventral else {})},
                      open(os.path.join(d, out + '.json'), 'w'), indent=1)
            done.append(name); landed.append(target)
            print(f'  filed: {target} ({im.size[0]}x{im.size[1]})\n  LANDED {len(done)} of {total} done', flush=True)
            write_status(status, 'running', len(done), total, landed)
        if quit_early:
            write_status(status, 'stopped', len(done), total, landed)
            notify('warn', 'Sheet queue STOPPED EARLY', f'You quit (q): {len(done)} of {total} {what}(s) filed. Not made: {", ".join(skipped)}.', dry)
        elif skipped:
            write_status(status, 'complete-with-skips', len(done), total, landed)
            notify('warn', 'Sheet queue finished, with skips', f'{len(done)} of {total} {what}(s) filed. Skipped: {", ".join(skipped)}.', dry)
        else:
            write_status(status, 'complete', len(done), total, landed)
            notify('ok', 'Sheet queue COMPLETE', f'All {total} {what}(s) filed ({", ".join(done)}). Nothing more to download.', dry)
        print(f'\ndone: {len(done)} of {total} {done}' + (f'\nskipped: {skipped}' if skipped else '') + ('\nNext: the build chat starts on its own as each ventral.webp lands (or tell it "ventral views are in").' if ventral else '\nNext: tell the fish chat "sheets are in".'))
    except BaseException as e:   # a crash or Ctrl+C is "stopped early", never silence
        import traceback; traceback.print_exc()
        write_status(status, 'error', len(done), total, f'{type(e).__name__}: {e}')
        notify('error', 'Sheet queue STOPPED: error (a bug, not the end)', f'{len(done)} of {total} filed. {type(e).__name__}: {e}'[:300], dry)
        raise


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1:])
