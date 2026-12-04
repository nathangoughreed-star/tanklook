# LM2 success criterion (predeclared 2026-12-04, before the finalist fit, leave-one-lamp-out check and any change to lightout.ts)

Honesty note: one coarse scan (LED efficiency x, wall-image weight, water absorption x, 84 combinations) had already been run when this was written; it showed the baseline and the direction, not a fitted answer.

Evidence tiers (`tier` in lm1-reference.json): primary = Seneye in-water, stated on the source page (5 lamps, 20 rows: centre readings at 6-15 in, 6/9/12/15 in); other-water-meter = JBL, Apogee in water, Finnex HLC, Hagen chart (11 rows, NEVER fitted: true held-out set); Gensou = cross-check (2); everything else = anecdotal / air / unstated, reported only.

Fit set: primary tier only. Parameters considered: LED efficiency multiplier, side-glass image weight, water absorption multiplier (the smallest subset that helps is kept).

Accepted only if ALL hold:
1. Primary: median |error| <= 20% and worst |error| <= 50% (baseline 29% / 53%).
2. Leave-one-lamp-out (fit on 4 lamps, score the 5th, 5 folds): median held-out |error| <= 25%.
3. Held-out other-water-meter tier: median |error| <= 20% and not worse than baseline (29%); worst-case reported.
4. Gensou cross-check: median |error| no worse than baseline (61%).
5. Anecdotal tier: reported; no gate. Per-lamp error spread is rated-watts noise (+-40%): a parameter that only moves one lamp is rejected.
6. Downstream (plant fit gate, products) changes are counted and reported; queue only if the change is clearly more accurate.
