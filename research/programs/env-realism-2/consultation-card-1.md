# Consultation card 1 (manual route): independent technical input on environmental realism

State: PLANNED, nothing sent. Route: manual card to Nathan (the automatic PR exchange is NOT expanded to environmental rendering; Nathan 12-16). Type: research (independent investigation and plan input), asked DURING the investigation. Review limit: one review plus one in-scope correction, then stop or ask Nathan.

## What to send ChatGPT (one new chat, or the Environmental Realism chat)
Attach, in this order:
1. The five reference images Nathan accepted. Local copies (not in git, third-party): `C:\Users\nreed\Glass-Box-refs\env-realism-2\ref-3.webp`, `ref-4.png`, `ref-5.png`, `ref-6.webp`, `ref-7.webp`.
2. `research/programs/env-realism-2/recon.md` (our current render, the gaps, the architecture constraints, seven approach families) and the two side-by-side pictures in `pics/`.
3. Paste the prompt below.

## Prompt to paste
You are giving independent technical input on the visual realism of the room, stand and tank in a three.js aquarium planner (YourArium). Attached: five reference images that I want our rendering to move toward (soft architectural / product render, not CAD/SketchUp), our recon document with side-by-side pictures of our current render, and our constraints. Please (a) say what properties of each reference make it read as a real photo or product render (light direction and softness, shadows through windows, wall gradients, wood grain variation, glass edge thickness and reflection, ambient occlusion, depth, grading); (b) challenge the recon's gap list and approach families A to G: what is missing, wrong or dominated; (c) recommend a technical strategy for a custom-patched three.js MeshBasicMaterial renderer with user-editable room/stand/tank layout and a 1350 KB first-tank budget, with Low/Medium/High tiers for Iris Xe, M1, Galaxy A54 and iPhone 11, naming the experiments that would decide between the best two or three options and what each would measure; (d) answer the ten numbered questions in section 6 of the recon (question 1 is answered by the attached images). Be explicit about what you are unsure of. Do not propose paid services.

## Claude's own read of the references (a hypothesis for ChatGPT to challenge, not a finding)
- Strong directional key light with soft shadow edges: window light casts frame-shaped light pools across wall, floor and even through the glass (ref-4), warm/cool contrast.
- Walls are not flat fills: gradients, falloff from the window, slight vignette; real materials: wood grain with large-scale variation (ref-3, ref-5, ref-7), slatted wood wall, concrete floor.
- Glass: thick polished edges with green body at corners and bright edge highlights; lid/hood is a dark mass; contents are dense (plants, rock, fish) against a dark back.
- Contact shadows and ambient occlusion at every joint (stand to floor, tank to stand, plant pots).
- Props and depth: plants, rug, curtains, sofa, art; depth cues and a soft focus feel.
