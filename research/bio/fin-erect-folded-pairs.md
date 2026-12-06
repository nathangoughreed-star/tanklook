# Dorsal fin: erect vs folded photo pairs (AX1, R328, 2026-12-06)

Closes the five open items in `research/behavior/dorsal-fin-posture.md` (kribensis, convict, clownfish, blue tang, pea puffer). RESEARCH AND DATA ONLY: no defaults, no code, no species change. Feeds the `dorsalFold` channel and `DORSAL_REST` (src/scene/fishBehavior.ts) when a later objective needs per-species values.

## Method and limits (read first)
- Images are Wikimedia Commons files (URL pattern `https://commons.wikimedia.org/wiki/File:<name>`), looked at as 480 px thumbnails on a contact sheet, one species at a time, 2026-12-06. Posture was SEEN in each file listed; nothing is recalled.
- Fractions are eyeballed from a thumbnail (fin height relative to the body, 1 = fully erect and spread, 0 = lying flat along the back). Class: **estimated parameter** from a single photo, so range-level only (plus or minus 0.2). The situation of each photo (cruising, resting, handled, cave) is what the caption and scene show; behavior cause is **inferred**.
- A single frame cannot tell erect-by-display from erect-by-cruising; use the situation table in `dorsal-fin-posture.md` for causes. Request RR-AX-4 asks for measured values and timings.

## Pairs
| Species | Erect (file) | Seen state | Folded or low (file) | Seen state |
|---|---|---|---|---|
| Kribensis, Pelvicachromis pulcher | `Manlijkkersenbuikje.JPG` | male resting on a cave, dorsal fully raised, long rear filament (about 1.0) | `Kersenbuik5.JPG` (upper fish) | female or subordinate near plants, dorsal low (about 0.3) |
| | `Hallo to ja.JPG` | male at a cave, dorsal raised and tall with a trailing filament (about 0.9) | `Barwniak i narybek.JPG` | small fish under wood, dorsal low ridge (about 0.3) |
| Convict, Amatitlania nigrofasciata | `Archocentrus nigrofasciatus female.jpg` | cruising over sand, spines splayed, soft rear lobe up (about 0.9) | `A fish in a fish tang water.jpg` | swimming mid-water, dorsal lies low, soft lobe only (about 0.3) |
| | `Amatitlania nigrofasciata 344412441.jpg` | held in a hand, every spine splayed (stress or handling, about 1.0) | `Archocentrus nigrofasciatus2.JPG` | swimming, dorsal streamlined low (about 0.3) |
| Ocellaris clownfish, Amphiprion ocellaris | `Amphiprion ocellaris (Clown anemonefish) by Nick Hobgood.jpg` | both fish in the anemone, dorsal erect with the notch between spiny and soft part visible (about 1.0) | `Amphiprion ocellaris 5.JPG` | two fish above an anemone, dorsal low (about 0.4) |
| | `A. ocellaris y C. jardinei.jpg` | resting on rock near an anemone, dorsal raised (about 0.8) | none good (low-quality shots) | |
| Blue tang, Paracanthurus hepatus | `Blue Hippo Tang 2.jpg` | slow swim, whole long dorsal raised in an arc (about 0.8) | `Aquarium 4.jpg`, `Aquarium at the Royal Ontario Museum (5784273311).jpg` | cruising near coral, dorsal flat along the back (about 0.1) |
| | `Aquarium (176665833).jpeg` | the dorsal edge raised as a thin blade (about 0.6) | `Aquarium (176665835).jpeg` | dorsal flat (about 0.1) |
| Pea puffer, Carinotetraodon travancoricus | `Carinotetraodon travancoricus hi res.jpg` | swimming, small rear dorsal fanned (about 1.0) | `Carinotetraodon travancoricus Seitenansicht.jpg` | swimming, dorsal folded against the body (about 0.2) |
| | `Carinotetraodon travancoricus by OpenCage.jpg` | specimen on white, dorsal raised (about 0.9) | `Carinotetraodon travancoricus by Parazelsus (cropped).jpg` | hovering front-on, dorsal low (about 0.3) |

## What the pairs say (per species, usable for `DORSAL_REST` later)
- **Kribensis:** relaxed males carry the dorsal erect, females low. Matches the existing note (raised unless clamped). Default erect stays right; folded for hiding or darting.
- **Convict:** the dorsal is a long spiny fin that is splayed when the fish is excited or handled and low when cruising; the soft rear lobe stays up in both. Cruising fold of about 0.3 is the observed low state. (**estimated parameter**, one or two photos.)
- **Clownfish:** erect inside the anemone (display and settled), low when moving above it. A low of about 0.4 is the observed minimum; no photo of a fully flat dorsal.
- **Blue tang:** the long dorsal lies almost flat while swimming (about 0.1) and is raised slowly as a blade; the pectoral-driven swimmer rarely clamps hard. The existing "cruising: folded in spiny-rayed perch-likes" holds, tang should rest near 0.1, not the oscar 0.5.
- **Pea puffer:** the dorsal is small and rear-set; it fans when the fish is hovering and is folded in a dash. The look difference is small at normal zoom.

## Not validated
- No frame sequences: erection and folding speeds are unknown (RR-AX-4 asks).
- One or two photos per state per species; individual and sex variation not covered; no female or juvenile pairs except where noted.
- Image licences were not recorded here; the files are for look comparison only, nothing is copied into the repo.
- The model sheets for these species were not changed; `fishLive.json` and the default fold look are untouched.
