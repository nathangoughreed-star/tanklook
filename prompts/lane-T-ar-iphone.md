Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section and its "Coordinator protocol" paragraph, the
"Lane Q: AR view, WebXR" section (top of the file), and the other top dated sections. Memory: shared-folder-commits.md,
push-live-is-fine.md, fish-art-not-cartoony.md.

You are lane T: AR view on iPhone. Lane Q shipped the Android version (WebXR immersive-ar, src/render/ar.ts), and
Nathan tested it on his S24+ on 2026-10-14: "it works flawlessly". iOS Safari has no WebXR, so iPhone needs Apple's AR
Quick Look: export the current tank as a .usdz and open it with an `<a rel="ar">` link. Quick Look then places it
in the room, with its own tap-to-place, real-size view and shadow. Worktree
C:\Users\nreed\Glass-Box-ar-ios, branch ar-ios, launch config `ar-ios`, port 5513 (npm ci is already done). First
`git fetch` + `git merge origin/main`.

Build:
1. Show the same "◱ AR" button (`#arView`) on iOS too. Detect AR Quick Look with
   `document.createElement('a').relList.supports('ar')`. WebXR support still takes the WebXR path. Desktop and Android
   without ARCore see no button.
2. On tap, export the CURRENT tank (the active viewport's tank in split view) with three r170's USDZExporter
   (three/examples/jsm/exporters/USDZExporter.js). Load it lazily (dynamic import), so the normal page doesn't grow.
   Then open the Blob URL through a temporary `<a rel="ar" href=…><img></a>`; Quick Look needs the img child. Show a
   short "Preparing AR…" state while it builds.
3. Export a simplified COPY of the scene. Never mutate or fork the viewer's build. Reuse lane Q's `prepScene` logic
   for what to drop: room floor, wall, person, terrain dots, reticle. Keep the stand and fixture. The custom shaders
   (lighting.ts patches, the water volume ShaderMaterial, fish3d outlines, frost transmission, beams) do not export to
   USD, so map each mesh to a plain MeshStandardMaterial: base colour, map, opacity. Use transparent glass at low
   opacity, a light water tint, and the frosted film as a translucent white sheet. Drop lines and outlines; USD has no
   line primitives. Check the fish still look like the crisp tank render, not cartoony (memory fish-art-not-cartoony.md).
4. Units: USD from USDZExporter is in metres. Scale the exported root by 0.001 (scene in mm) and put the origin at the
   base centre: lane Q's `baseCentre`, so Quick Look sets the stand bottom on the floor. True size only. If Quick Look
   allows pinch-scaling, say so in the hint; there is no way to lock it.
5. Size and cost: aim for a file under ~15 MB and an export under ~2 s on a mid-size tank (40-gallon breeder, 20 fish).
   Merge geometries per material if the mesh count is high. Downscale textures if needed. Measure on desktop and
   report numbers.
6. No animation (Quick Look shows a static model). The Size check line can be the link's title or a toast before opening.

Testing: AR Quick Look needs a real iPhone. Nathan's test phone is an iPhone [ASK HIM which model and iOS version, and
whether he has one at hand; if not, say so and ship it hidden behind a `?ar=ios` flag until someone can test].
- Desktop: unit tests for the pure parts (material mapping, what gets dropped, scale/origin). Download the .usdz from the
  dev page and check it: three's USDZLoader, or unzip it and read the .usda. Measure file size and export time on two
  examples. tsc + tests + browser check at desktop and 375 px (button hidden on desktop, no regression in lane Q's
  Android path).
- Phone: push (the button is invisible without AR support, so pushing is safe), then ask Nathan to open the live site on
  the iPhone. Checklist: button shows, Quick Look opens, tank stands on the floor at the right height, size right against
  a tape measure, glass / water / fish look right, the stand shows. He'll report back with screenshots; iterate from those.

Files: new src/render/arUsdz.ts + test. A small branch in src/render/ar.ts's attachAR to pick WebXR or Quick Look
(lane Q is done, ea46f6b, so ar.ts is yours; merge origin/main first). Don't touch build.ts / lighting.ts / fish3d.ts: read their materials, don't change
them. No scene version bump. Subagents run on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when your work is pushed to main, and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"). Include the commit hash, what landed, what's
still open, and which files are now free. Questions for Nathan stay in your own chat.
