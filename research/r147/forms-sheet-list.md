# R147: colour forms still needing their own build-B sheet (2026-11-25)

One sheet = one model run (`scripts/fish-new.py` -> `scripts/fish-build.py`, method in `research/fish-model-sheet-method.md`).
A form goes live by adding `"look": "<row id>", "approved": "<date>"` under its species in `src/data/formLooks.json`.
Until then it keeps today's repaint of the old procedural model. `*` = est form (breeder / retailer listing, no single source).

**104 colour forms still need a sheet** (2 have one: discus red-turquoise = discusc, swordtail green = swordtailb, both waiting on Nathan's OK).
Fin forms (25, on betta, guppy, platy, molly, swordtail, angel, danio, black skirt) are not counted: a fin form still repaints,
and a sheet per colour x fin pair would multiply the count.

## Do first: species already live on a build-B look (their forms repaint the OLD model, so they no longer match the default)
| species | need | forms |
|---|---|---|
| angel | 9 | zebra, marble, gold, koi, black, platinum, smokey*, blushing*, albino |
| guppy | 12 | full-red, japan-blue, moscow-blue, moscow-green, moscow-purple*, black-moscow, tuxedo, cobra, gold*, white*, blue-grass*, leopard* |
| platy | 8 | red*, sunburst*, gold, mickey, tuxedo, blue*, calico, salt-pepper* |
| threespot | 3 | blue, gold, opaline |
| subtotal | 32 | |

## The rest
| species | need | forms |
|---|---|---|
| discus | 8 | pigeon-blood, snakeskin, cobalt, checkerboard*, red*, golden*, white*, brown |
| swordtail | 5 | wag*, tuxedo*, pineapple*, lemon*, black* |
| betta | 14 | red*, blue*, turquoise*, black-orchid, koi, marble*, mustard-gas, white-platinum*, yellow*, cambodian*, cellophane*, dragon*, butterfly*, copper* |
| molly | 5 | dalmatian, gold*, silver*, orange*, chocolate* |
| danio | 7 | glo-red, glo-green, glo-orange, glo-blue, glo-purple, leopard, gold* |
| tigerbarb | 6 | green, glo-red, glo-green, glo-orange, glo-purple, albino |
| goldfish | 6 | red*, sarasa*, calico*, white*, black*, lemon* |
| blackskirt | 8 | glo-red*, glo-green*, glo-orange*, glo-blue*, glo-purple*, glo-pink*, white*, gold* |
| oscar | 1 | albino |
| bronzecory | 1 | albino |
| pepperedcory | 1 | albino |
| bristlenose | 1 | albino |
| rainbowshark | 1 | albino |
| cherryshrimp | 8 | fire-red, orange, yellow, green*, blue, chocolate, snowball*, rili* (a 3D shrimp model, not a fish sheet: the fish method does not apply as is) |
| subtotal | 72 | (64 fish sheets + 8 shrimp) |

Pictures for the first two: `research/r147/r147-discus.jpg`, `research/r147/r147-swordtail.jpg` (old default, today's repaint, new sheet; tank light).
