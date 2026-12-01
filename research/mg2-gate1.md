# MG2 gate 1: oscar articulated mouth, jaw, gill cover (2026-12-01)

Review: `?scene=mouth1` (`&mouth=off` = layer off, `&mouthmode=breathe|strike|threat|mix|hold&g=&o=&p=&t=`; console `__mouthHold(g,o,protr,throat)`, `__mouthPhase(s)`). Stills/clip: `research/screens/MG2/` (oscar-sheet-*.png, oscar-mouth-clip.gif). Script `scripts/mg2-shots.mjs`.

## What exists
- `src/render/mouth.ts`: ONE generic shader function (jaw hinge rotation, protrusion, throat, gill-cover lift; mouth slit and gill slit discarded from the skin, lips tinted) + channels `gape, oper, protr, throat` read from `root.userData` in `hookCalm` (same style as flare/headWhip). 3 small hooks in swim.ts / lighting.ts.
- `src/data/mouthAnatomy.ts`: landmarks in sheet pixels (measured: lip line, gill edges; inferred: jaw hinge; configurable: max gape 34 deg, slit softness, lift), family defaults, `pack()`. Oscar marked on oscarb.webp. Separate from generated anatomy json.
- `src/render/mouthParts.ts`: two dark lining ellipsoids behind slit/gill (lazy). Review scene + controller lazy (`mouth1Scene.ts`).
- Breathing, strike, threat are channel mixes of the same anatomy.

## Verdict on the look (honest)
Works from side, 3/4, front: jaw drops, real aperture with dark interior, gill slit opens. Not shippable yet: slit edges are jagged (loft ring spacing), interior is flat black, gill slit is a straight-ish dark band, normals do not follow the jaw, below view framing not captured properly, no shadow-pass check. Closed (gape 0.001) shows hairline pink lips (not bit-identical to today).

## Open anomaly (needs an owner)
With all channels exactly 0 the oscar renders pink-washed in `mouth1` AND in `fins1` (identical with or without this layer; any gape/oper > 0.0005 renders normal grey/orange). Looks like a pre-existing art/material state difference; I could not find the cause. The controller floors gape at 0.001. Worth a look by whoever owns oscar art.

## Cost
- Size: first-tank TOTAL 1344 of 1350 KB (was 1339 per MG1; +5 KB, mostly GLSL; can be trimmed by lazy-loading the shader only for fish with anatomy, but swim shader is shared).
- Frame (16 oscars, alternating off/on, 3x60 pairs): GPU delta -0.03, +0.25, +0.11 ms on 9-10 ms frames (noise level); CPU +0.0 to 0.2 ms.

## Gate 2 go/no-go: GO, conditional
Shader approach holds on one fish; the generic function took only landmark changes. Before betta/neon: (1) smooth slit edges (finer head loft or mouth-region mesh, brief's fallback), (2) lining colour/shape, (3) resolve the K=0 pink anomaly, (4) agree channel names with FN1/BH2 (gape, oper, protr, throat, branchio).
