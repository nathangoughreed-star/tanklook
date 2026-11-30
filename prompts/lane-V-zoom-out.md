Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with its current-lanes table (the V row) and the
"Coordinator protocol" paragraph, then the "Pan stays put (2026-10-13)" section and any framing / camera notes (#29
stand framing, "zooming in crops the room first", lights only show once zoomed out). Memory: shared-folder-commits.md,
push-live-is-fine.md.

You are lane V: let the user zoom out further (Nathan 2026-10-14: "can we also allow farther zooming out?"). Worktree
C:\Users\nreed\Glass-Box-zoom-out, branch zoom-out, launch config `zoom-out`, port 5523 (npm ci is already done).

Today: LIMITS.zoom is [0.5, 12] (src/scene/validate.ts), the Zoom slider is 0.5-12 (index.html #cZoom), and wheel /
pinch clamp to LIMITS (src/interact/pointer.ts). Zoom is a field-of-view change at a FIXED eye distance
(render/camera.ts fovFor: fov = 2 atan(tan * 1.06 / zoom)). The fixed eye is deliberate (like-for-like tank comparison,
see "Pan stays put"). Below 0.5 a wider field of view gets fish-eye-like and shows the room's edges.

Do:
1. Measure what Nathan would see at 0.5, 0.35 and 0.25 on a small tank (betta bowl) and a big one (Reef 72 gal), in
   single and split view, desktop and phone: the field of view in degrees, distortion, whether the room floor / wall /
   ceiling run out, and where the light fixture and person silhouette land.
2. Pick the approach and show Nathan pictures before building it (SendUserFile, one per option, same tank and angle):
   (a) just lower the limit (wider field of view), or (b) below 0.5, move the eye back instead (keeps perspective
   natural, but breaks the fixed eye distance for those zoom levels only; split views stay locked together), or
   anything better you find. Recommend one.
3. Build it. Lower LIMITS.zoom's minimum, the slider, wheel and pinch to match, and make sure the room is big enough
   that nothing runs out at the new minimum. Saved files with zoom in the old range must load unchanged (no scene
   version bump); older readers just clamp. Re-centre / Home and the eye map must still work at the new minimum.
   Add a test for the new limit and the load / clamp round trip.

Files: you own src/scene/validate.ts (LIMITS.zoom only), src/render/camera.ts, the zoom and framing parts of
src/render/viewer.ts, the #cZoom slider in index.html / src/ui/panels.ts, and the wheel / pinch zoom in
src/interact/pointer.ts. Lane T (iPhone AR) is in render/ar.ts and may hook viewer.ts: merge origin/main often and keep
viewer.ts edits small. Lanes S / S2 are in the fish files; don't touch them.

Check in the browser at desktop and 375 px (touch): wheel, pinch, slider, split view, Re-centre, the light fixture
appearing, and no console errors. Show Nathan before/after pictures and wait for his yes before pushing. Subagents run
on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
