# Does tank tier change a patch's final density? (PD1 / R235, 2026-11-30)

Question (Nathan): does a low-tech patch end thinner than a CO2 patch, or reach the same density more slowly? Sonnet research pass, 4 tool calls; answer: **no source separates final density from speed; the evidence supports "slower".** Decision: end density is the same in every tank (`DENSITY_TIER_EFFECT = 0` in `src/scene/patch.ts`); feeding sets speed only (`GROW_RATE`).

- Vallisneria (the only species with peer-reviewed work found): McFarland, Barko & Smart 1991 (light x sediment fertility x inorganic carbon): biomass responded most to sediment fertility, and shoot density fell as biomass rose, so a richer patch has bigger, fewer shoots, not more stems. https://informahealthcare.com/doi/abs/10.1080/02705060.1991.9665294
- Titus & Wendlberger 2016: high CO2 gave 3.2x (small pots) to 8.1x (large pots) the dry-weight gain of low CO2, so the biomass difference depends on root space. https://agris.fao.org/search/en/records/65e0106b4c5aef494fe7ec20
- Cao & Ruan 2015 (V. natans): CO2 shifts allocation toward stolons, roots and buds. https://doaj.org/article/7b4f5c397f7d49d895bfc13cfa1a2e3f
- Hobbyist: low-tech carpets work but fill slowly; no density figures. https://www.practicalfishkeeping.co.uk/features/the-low-tech-planted-aquarium/ , https://www.fishforums.net/threads/low-tech-carpeting-plant.487564 , https://gensou.sg/vallisneria-care-guide/
- Crypts / balansae: retailer claims of 5-10x faster growth with CO2, no controlled study, no density data. https://www.2hraquarist.com/blogs/beginners-planted-tank-101/do-you-need-co2-planted-aquarium
- Stem plants: nothing found on final density; patches are capped by self-shading and trimming. Confidence very low.

If a sourced factor turns up, set `DENSITY_TIER_EFFECT` toward 1 (the full guess is sqrt of the growth-rate ratio).
