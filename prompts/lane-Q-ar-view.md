Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section and its "Coordinator protocol" paragraph, plus the
top dated sections. Memory: shared-folder-commits.md, push-live-is-fine.md, perf-ab-alternate-frames.md.

You are lane Q: AR view. This was Nathan's idea on 2026-10-14: show the current tank at real size in his room through the
phone camera. Worktree C:\Users\nreed\Glass-Box-ar, branch ar-view, launch config `ar-view`, port 5483 (npm ci is
already done). Test phone: Samsung Galaxy S24+ (Android, Chrome, ARCore), so this is WebXR `immersive-ar`. iPhone
(USDZ / AR Quick Look) is a later phase and NOT part of this lane.

Build:
1. An "AR" button (viewport toolbar or near the view controls). Show it only when
   `navigator.xr?.isSessionSupported('immersive-ar')` resolves true, so desktop and iOS never see it.
2. Start an `immersive-ar` session with `hit-test` required and `dom-overlay` optional (an overlay with a Close button
   and a one-line hint). Use three r170's WebXR support (`renderer.xr`, `setAnimationLoop`). The scene is in mm:
   1 mm = 0.001 m, so the tank appears at true size. Do not invent a separate scale.
3. Placement: a reticle on detected surfaces (floor or a table/stand top), tap to place the tank with its base on the
   surface, tap again to move it. One-finger drag on the screen rotates it about the vertical axis. No pinch-scale:
   the point is true size. A "Size check" line in the overlay reads L x D x H in the user's units.
4. It shows the CURRENT tank (the active viewport's tank in split view) with its fish/plants animating. Use the
   existing build; don't fork the scene. Hide what makes no sense in a room: the background colour or skybox, the
   eye map, the person silhouette, any floor/ground plane, and the DOM labels. Keep the stand and light fixture.
5. Looks: the glass and water must not read as a plastic box against the camera feed. Use an AR-only material tweak if
   needed (e.g. lower the water's opacity, thinner glass tint). Frosted-film transmission may be expensive or broken
   in XR; fall back to a plain translucent sheet in AR if so. Use a soft contact shadow under the tank (a shadow-catcher
   plane, or a blurred dark quad) so it sits on the floor instead of floating. Light estimation is optional.
6. Performance: the phone renders a full-res camera-composited frame each tick. Target 60 fps on a mid-size tank
   (e.g. a 40-gallon breeder with 20 fish). If it misses, reduce pixel ratio / level of detail in AR only.
7. Exiting the session restores the normal viewer exactly (camera, size, background, overlays). Test enter/exit twice.

Testing: WebXR AR needs a real phone on HTTPS, so the browser pane can't run it. Do this:
- Desktop: test that the button stays hidden, nothing regresses, and the scene-prep/restore code (hide/show, AR
  materials) works by calling it directly from the dev page (`window.__gb`). Add unit tests for the pure parts
  (mm to m, reticle-to-placement transform, units text).
- Optionally use the WebXR API Emulator extension's logic or a mock `navigator.xr` to smoke-test session start/end on
  desktop. Never install a browser extension without asking Nathan.
- Phone: the live site is HTTPS, and the button is invisible to anyone without AR support, so pushing is safe. Push,
  then ask Nathan to open the live site on the S24+ and try it. Give him a short checklist: button shows, reticle
  finds the floor, tap places, size looks right next to a tape measure, drag rotates, fish swim, Close restores the view.
  He'll report back with phone screenshots. Iterate from those. (USB `chrome://inspect` + `adb reverse tcp:5483`
  also gives a secure localhost, but only if Nathan has adb set up. Ask before relying on it.)

Files: create src/render/ar.ts (session, reticle, placement, AR material/visibility prep and restore) and its test.
Touch src/render/viewer.ts only for the minimal hooks (animation loop via renderer.setAnimationLoop, a way to get
the active tank group and to pause/resume normal rendering), plus one button in index.html / src/ui. Other lanes
are active in panels.ts / index.html / style.css (lane P, lane N): keep your edits there small, and merge origin/main
often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check at desktop and 375 px, commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md, and record in it the iPhone phase (USDZExporter + simplified
materials, AR Quick Look) as the next AR step. When done, preview_stop your dev server. Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
