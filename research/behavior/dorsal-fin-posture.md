# Dorsal / anal fin posture: when folded flat, when erect (R254, FN2, 2026-12-01)

Feeds the ethogram (BH2) and the shader channel `pose.dorsalFold` (0 erect .. 1 folded; swim.ts uDFold). The species default is `DORSAL_REST` in src/scene/fishBehavior.ts.

## Photo evidence (seen, not recalled)
- Oscar, dorsal folded while cruising: Wikimedia Commons "2013. Крым 928.jpg" and "2013. Крым 931.jpg" (Category:Astronotus_ocellatus). Folded fin = a LOW RIDGE along the back (spiny part about 10-15 % of its erect height) rising into a ROUNDED soft-ray lobe at the rear that stays up (roughly a third to half of erect) and merges into the caudal peduncle; it does not become a separate wedge. The anal fin does the same on the belly.
- Kribensis (seen 2026-12-01): Commons Cichlidae_Pelvicachromis_pulcher_4.jpg: a relaxed, hovering male holds the dorsal raised and fanned with its rear filaments trailing; Barwniak_i_narybek.JPG: a krib under driftwood, dorsal raised at moderate height. Neither is clamped. Clamped = stress, submission, illness; folded = darting, hiding, squeezing through cover. DORSAL_REST therefore defaults every species to relaxed (raised) except the oscar (0.5).
- Page text only, posture not yet seen (open the images before relying on them): seriouslyfish.com/species/astronotus-ocellatus/ (12 photos), Commons Category:Pelvicachromis_pulcher (kribensis, 22 files).
- DONE 2026-12-06 (AX1): erect vs folded photo pairs for kribensis, convict, clownfish, blue tang, pea puffer are in research/bio/fin-erect-folded-pairs.md (seen, eyeballed fractions, single photos). Defaults unchanged.

## General pattern (from fish-behaviour knowledge; verify per species)
| Situation | Dorsal |
|---|---|
| Fast dart, escape, burst | clamped flat (drag) |
| Steady cruising | folded in spiny-rayed perch-likes (cichlids, puffers, marine perches); up in sail or soft-finned fish |
| Slow hover, grazing, resting, night | folded or low |
| Hiding in a cave | folded |
| Display, threat, rival face-off, courtship | erect and spread, colour intensified |
| Startle | brief erect snap, then clamped |
| Alarm in spined defenders (lionfish, scorpionfish, some cichlids) | erect and locked |
| Feeding strike | flat in the lunge |
| Sick or chronically stressed | clamped |
Species that keep it up while cruising: betta, angelfish, discus, tetras, livebearers, gouramis, danios (not in DORSAL_REST: default erect).
