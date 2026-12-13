# RV2: live viewport review page (R377), 2026-12-13

Nathan: "give me a live viewport when I dogfood behavior changes".

## How to open it
- After the queue lands and deploys: **https://tanklook.com/review-live/** (a static page in `public/review-live/index.html`, shipped with the site; no app code changed, not in the app bundle, no effect on the 1350 KB first-tank budget). Works on a computer and over Remote Control on a phone, same link.
- Not hosted yet when this was written: open the same file from a local run (`node scripts/rv2-shots.mjs` serves it at `http://127.0.0.1:5791/review-live/` beside the live app).
- If opened from a plain file (file://), the viewports still show the real app but Pause and start-together are off (cross-origin frames); open the hosted link.

## What it does
- Nine sections: RV1's eight decisions plus the owed shoal A/B. Each has **baseline | variant** live app viewports (16:10, stacked on a phone), the flags, the 30-60 s watch script, the numbers, RV1's recommendation, a looks right / looks wrong / not sure choice and a notes box.
- Decisions with several variants (turning: pivot/pulse/cbend; beat: policy/legacy; breathe: oscar/betta/kribensis; small: strike/lips/finart/bhleaf) have a dropdown choosing the variant; baseline stays the same.
- **Play pair** loads both, waits until both tanks finished building (frame rate 20+ for 2 s), freezes both, then releases them together. Only one pair runs at a time (starting another unloads the first). Pause freezes both; a pair pauses by itself when scrolled off screen or the tab is hidden. The app UI (header, tabs, status strip) is hidden inside the viewport so the tank fills the 16:10 frame; you can still orbit or zoom with the mouse or fingers (useful for the head close-ups in the breathe and strike pairs).
- Notes save in the page's localStorage. **Copy all notes** builds one text block (verdict, variant viewed, his words, RV1's recommendation) to paste to Coordinator 41. If clipboard is blocked the text is selectable below.

## Feasibility
- tanklook.com is GitHub Pages: no X-Frame-Options or frame-ancestors (curl -sI checked), the app does not frame-bust, so iframes work. The page is same-origin with the app, which is what makes Pause and start-together possible.
- Two live WebGL viewports on this PC (headless Chrome, d3d11, 522x326 each, 1x pixel ratio): 42-60 frames/s per pair across all 17 pairs, no slowdown beyond two light pairs (levels 48, finart 42, glide 52). Phone-sized (412 px, dpr 2, 366x229 each): 44-53 frames/s. The measured rate is the frame loop (requestAnimationFrame) in each iframe; both loops share one display clock so the two numbers match. A phone GPU was not measured; hence play-per-pair, one pair at a time, pause off screen.
- Pause: verified, 0 frames in 1.5 s paused, ~90 resumed, both viewports, all 17 pairs.

## Verification of RV1's URLs
All 17 baseline/variant pairs (research/screens/RV2/verify.json) load in an iframe and render the intended scene (bh1 / lo2 / mouth1 tanks; sim present where the flag opens it). Note: RV1's "beatpolicy" URL is shown with `&beatb=1&beatamp=0.2`; all verified as written there. I did not judge behaviour; that is Nathan's watch.

## What does not work / limits
- No speed control: the app has no time-scale hook and I added none. The two tanks start together but drift (real-time sim), as RV1 said.
- Cbend needs a tap on the glass in the right viewport; not automatable honestly.
- In the mouth1 scenes (breathe, strike, lips) the fish is small at first; zoom in the viewport to see the head.
- Frame rates are from this PC with another lane's browser possibly running (the exclusive lock was not obtainable after 60 min: GC1 held slot 2), so treat them as "fine", not as a benchmark. No GPU benchmark claim.
- Hiding the app chrome uses the current app DOM class names (`.apphead`, `.checkstrip`, `.tabbar`, `.ov`, `.ui2app`, `.viewer`); a UI rename would show the chrome again (cosmetic, not breaking).
- Notes live on one device/browser; copy them out to keep.

## Raw data / reproduction
`research/screens/RV2/verify.json` (per-pair fps, canvas size, pause test), screenshots `desktop-*.png` and `mobile-*.png` (412 px) there. Commands: `node scripts/rv2-shots.mjs --verify --out research/screens/RV2` and `--shots --only pandacory,glide,beat,breathe,small`. Script uses the two-slot browser lock. Measured at the commit of this branch against live build on 2026-12-13.

Status: queued with this writeup.
