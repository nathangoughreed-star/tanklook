# Plant response matrix: light, CO2, liquid ferts, root tabs, substrate (2026-11-30)

Nathan's ask (2026-11-30): learn what each library plant needs to thrive, gate plants as "fits this tank" with
toggles in the plants menu (open to CO2? open to ferts?), drive generation from the same gate, and show plants doing
badly in the wrong tank. This file is the per-plant table that gate will read.

**Status: first draft, from general hobby consensus** (Tropica growing guides, Aquarium Co-Op and Buce Plant care
pages, Barr / Walstad low-tech notes, the CL1 difficulty sources in `research/sourcing/cl1/`). These rows were
NOT re-sourced page by page this pass. Next step: check each row against two or more pages and record the URLs,
the same way CL1 did. `conf` says how sure the draft is.

## 1. The model: one tank-level balance plus per-plant positions

**The balance is the same for every plant (it's set by the tank).** Light sets how fast the plants *try* to grow.
CO2 and nutrients have to keep up with that, or the shortfall goes to algae. So the guidance scales
the same way for any planting:

| PAR at the substrate | CO2 | Liquid ferts | What to tell the keeper |
|---|---|---|---|
| under 30 (low) | optional; small gain | light dose, weekly, or none (fish waste covers it) | "Low tech works. CO2 would add little; your light is the limit." |
| 30-50 (medium) | helps a lot; liquid carbon is the middle step | recommended | "Works without CO2 if you dose ferts. CO2 makes it denser and keeps algae down." |
| over 50 (high) | **needed** | **needed**, scaled to growth | "With a light this strong you'll want CO2 and full ferts, or dim the light / shorten the photoperiod." |

Both messages Nathan asked about follow from this table:
- High light, no CO2: "with a light that strong you'll want CO2 and ferts" (otherwise algae risk for the whole tank).
- CO2 on, low light: "CO2 is fine, but your light is holding you back". The plants are light-limited, so the CO2 only
  buys a little more growth.

Fert demand rises with light × CO2. A CO2 tank burns through nutrients several times faster than a low-tech one, so
"ferts" is not a fixed amount. It's tied to the tank's tier.

**What differs per plant is its position on that scale, not the ratio:**
1. **Floor**: below this light the plant declines (code: `MIN_PAR`).
2. **Thrive range**: the light where it looks its best (code: `par` / band).
3. **Saturation**: above this light it gains nothing. Slow plants (anubias, fern, buce, crypts) top out around
   40-50 PAR, so more light only feeds algae on their leaves.
4. **Feeding route**: from the water (liquid ferts), from the roots (root tabs / soil), or both.
5. **Carbon source**: most plants need dissolved CO2. Exceptions: floaters take CO2 from the air, so injection does nothing;
   vallisneria, hornwort and anacharis can also use carbonate (KH), so CO2 matters less to them.
6. **Sensitivities**: liquid carbon (glutaraldehyde) melts vals and is reported to harm anacharis and hornwort; marimo
   browns in bright or warm water; floaters rot under condensation or a lid.

## 2. Inputs the gate reads

| Input | Values | Where it comes from |
|---|---|---|
| Light | PAR at the substrate | the chosen light + tank depth (already computed: `demand/needs.ts`, `plantfit.ts`) |
| CO2 | none / liquid carbon / injected | plants-menu toggle "Open to CO2" (+ Tech menu row) |
| Liquid ferts | none / weekly / full dosing | plants-menu toggle "Open to liquid ferts" |
| Root tabs | no / yes | plants-menu toggle "Open to root tabs" (separate: cheap, monthly, many low-tech keepers use them) |
| Substrate | plain gravel / sand / aqua soil | the scape's substrate (aqua soil counts as root tabs for its first ~12 months) |

Light is not a toggle. It's derived from the light the keeper picked. The UI explains it instead ("your light
gives about 25 PAR; these 4 plants want 50+").

## 3. Per-plant table (aquatic library plants)

Key: **—** no effect · **helps** = faster, denser or more color, fine without · **needed** = declines without it ·
**harm** = hurts the plant. PAR = µmol/m²/s at the plant. "Algae over" = the light above which, without CO2, this
plant's leaves collect algae.

| id | plant (typical species) | thrives PAR | survives from | algae over (no CO2) | CO2 inj. | liquid ferts | root tabs | substrate | wrong-tank look | conf |
|---|---|---|---|---|---|---|---|---|---|---|
| anubias | Anubias barteri / nana | 10-40 | 0 | 40 | helps (a little) | helps | — (epiphyte) | n/a: tied to wood/rock; rhizome never buried | bright: dark algae spots on leaf edges, green spot algae; buried rhizome rots | high |
| fern | Java fern | 10-40 | 0 | 40 | helps (a little) | helps (brown patches when lean) | — (epiphyte) | n/a: tied on | bright: brown/see-through patches, algae; lean: black spots, plantlets all over leaves | high |
| buce | Bucephalandra | 10-40 | 5 | 40 | helps | recommended | — (epiphyte) | n/a: tied on | algae film on leaves; melts after moves / water changes | medium |
| moss | Java / Christmas moss | 10-50 | 5 | 50 | helps (denser, brighter) | helps | — | n/a: tied on | hair algae and debris matted in; brown, thin in warm water | high |
| marimo | Marimo ball | 5-30 | 5 | 30 | — | — | — | n/a | **harm from bright light / water over ~77 °F**: browns, goes white, falls apart | medium |
| crypt | Cryptocoryne wendtii | 10-50 | 5 | 50 | helps | helps | **needed in plain gravel** | gravel + tabs, sand, soil | melt: leaves go see-through and collapse after changes (regrows); lean: small, few leaves; bright: compact, browner | high |
| balansae | Cryptocoryne crispatula var. balansae | 15-60 | 8 | 60 | helps (longer leaves) | helps | **needed in plain gravel** | gravel + tabs, soil | melt after planting; lean: short, pale strap leaves | medium |
| sword | Amazon sword | 20-60 | 8 | 60 | helps | helps (iron) | **needed in plain gravel** | gravel + tabs, soil | lean roots: yellowing old leaves, pinholes; low light: few, long-stalked leaves; outgrows small tanks | high |
| ozelot | Ozelot sword | 20-60 | 10 | 60 | helps | helps | **needed in plain gravel** | gravel + tabs, soil | as sword; red spots fade in low light | high |
| grass | Vallisneria | 15-80 | 10 | 80 | — (uses carbonate) | helps | helps | any | **liquid carbon melts it**; soft water (low KH): pale, stunted; low light: thin, few runners | high |
| sagittaria | Dwarf sagittaria | 20-80 | 10 | 70 | helps (spreads into a carpet) | helps (iron) | helps | sand, gravel, soil | low light: grows tall and sparse, no runners; pale leaves | high |
| lotus | Tiger lotus | 20-90 | 12 | 80 | — | helps | **needed in plain gravel** | gravel + tabs, soil | lean: small, green leaves; sends pads to the surface (trim to keep submersed); more light = redder | medium |
| hornwort | Hornwort | 10-80 | 0 | — (fast, outcompetes algae) | — (uses carbonate) | helps | — (no real roots) | none: floats or weighted | sheds needles after changes or over ~82 °F; reported to melt with liquid carbon | high |
| anacharis | Egeria densa | 10-80 | 0 | — (fast) | helps (a little) | helps | — | anchored or floating | sheds and goes leggy in warm water (over ~80 °F); reported liquid-carbon sensitive | medium |
| stem | plain green stems (Hygrophila, Bacopa) | 30-100 | 15 | 60 | helps (compact, bushy) | recommended (feeds from the water) | helps (small) | any | low light: leggy, wide gaps between leaves, lower leaves drop; lean: pale tips | high |
| ludwigia | Ludwigia repens | 30-120 | 25 | 70 | helps | helps (iron = redder) | helps | any | low light: green, leggy; red only from ~40 PAR | medium |
| rotala | Rotala rotundifolia | 35-150 | 20 | 60 | helps (pink tops, bushy) | recommended | helps | any | low light: green, thin, leggy; no pink tops without strong light | medium |
| stemred | red stems (Alternanthera reineckii, Rotala macrandra, Ludwigia 'Super Red') | 50-150 | 35 | 50 | **needed** | **needed** (iron; lean nitrate deepens red) | helps | soil best | low light: green/brown, leggy, melts; high light without CO2: stunted tips, hair algae | medium |
| carpet | HC Cuba (Monte Carlo: easier) | 50-150 | 40 | 50 | **needed** (HC); strongly helps (Monte Carlo) | **needed** | helps | **fine soil needed**: can't root in coarse gravel | lifts off the bottom and floats away; yellows; hair algae through the mat | medium |
| hairgrass | Eleocharis acicularis / parvula | 30-150 | 20 | 70 | helps (needed for a dense lawn) | helps | **needed in plain gravel** | **fine sand or soil** | low light / no CO2: few blades, no runners, brown tips; never closes into a lawn | high |
| redroot | Red root floater | surface | 0 | — | **— (CO2 from the air)** | **needed** (feeds only from the water; iron + lean nitrate = red roots and leaves) | — | n/a | lean: small, green, shrinking; condensation/lid: rots; strong surface flow: pushed under | medium |
| salvinia | Salvinia minima | surface | 0 | — | — (air) | helps | — | n/a | lean tank: small leaves, yellows; wet leaves / strong flow: rots | high |
| frogbit | Amazon frogbit | surface | 0 | — | — (air) | helps | — | n/a | wet leaves under a lid: rots; lean: small leaves, long roots | high |
| lettuce | Water lettuce | surface | 0 | — | — (air) | helps | — | n/a | close lamp / condensation: burnt, melting leaves; dwindles in closed tanks | medium |

Land plants (pothos, peace lily, terrarium plants) and succulents are outside this gate: they sit above the water,
so CO2 and aquarium ferts don't apply.

## 4. Gate states (proposal, from the 2026-11-30 chat)

Per plant, given the tank inputs in section 2:
- **Thrives**: PAR inside the thrive range; every **needed** input on; no **harm** present.
- **Grows, plainer**: PAR between the floor and the thrive range, OR a **helps** input missing where the
  plant would look clearly better with it (reds stay green, carpets stay patchy).
- **Struggles**: PAR under the floor, OR a **needed** input off (no root tabs in plain gravel, no CO2 for HC), OR the
  substrate is wrong (carpet / hairgrass in coarse gravel).
- **Algae risk**: PAR over the plant's "algae over" value while CO2 is off. Tank-wide rule: at over 50 PAR without CO2,
  every slow plant (anubias, fern, buce, moss, crypts) gets this state.
- **Harmed**: a **harm** input present (liquid carbon with vals; marimo in bright or warm water).

Plants-menu toggles (Nathan, 2026-11-30): "Open to CO2", "Open to liquid ferts", "Open to root tabs", plus "Show
plants that fit". Fit on = show Thrives and Grows-plainer (with a note) and hide the rest; each hidden plant says
which toggle or light change would bring it back. The generator uses the same states: Thrives by default,
Grows-plainer only when the style needs it, and says so.

## 5. Differences from the current code (`src/scene/lightneeds.ts`)

To apply once the rows are sourced; nothing changed yet.
- `ferts` is one field. Split it into `liquid` and `root` (each `none | helps | needed`), add `substrate`
  (`any | tabs-in-gravel | fine`), `algaeOver` (PAR), `carbon` (`co2 | carbonate | air`) and `harm` (`liquidCarbon`, `warm`, `bright`, `wetLeaves`).
- `rotala`: ferts `required` here vs **recommended** above (it grows low-tech green).
- `hairgrass`: root feeding **needed** in plain gravel, and needs a fine substrate; the code has no substrate check.
- `sword`, `ozelot`, `crypt`, `balansae`, `lotus`: the code says ferts `recommended`. Above: root tabs **needed**
  in plain gravel, liquid only helps.
- `redroot`: code says ferts `recommended`; above, liquid **needed** (it only feeds from the water). The code already
  gives floaters `co2: 'none'`; make it explicit that injection does nothing for them (`carbon: 'air'`).
- `plantfit.ts` `whyNot` only lets low-band plants run over their range (to 80). The tank-wide
  "over 50 PAR without CO2" algae rule is new.
