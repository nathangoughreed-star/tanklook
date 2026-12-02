# Stock photo booklet: one page per tank, full-res picture with its details below. python scripts/sp1-pdf.py
# Writes research/stock-photos/stock-photos.html, then prints it to PDF with headless Edge.
import html, os, subprocess, pathlib
D = pathlib.Path('research/stock-photos').resolve()
T = [
 ('01', 'nano-cube-macro', 'Shrimp and neon nano cube', 'Freshwater, 10 gal (20 x 10 x 12 in)', 'Macro: fish and carpet fill the frame, low front view',
  [('Plants', 'Heavy and lush: carpet, stem plants, moss, buce, crypts'), ('Hardscape', 'Seiryu-style stone and branch wood, moss-covered'), ('Stocking', '10 green neon tetras, 8 cherry shrimp, 1 nerite snail'), ('Bottom / sucker', 'Cherry shrimp, nerite'), ('Light', '6500 K white LED, bright'), ('Algae', 'None'), ('Substrate', 'Black')]),
 ('02', 'iwagumi-20-long', 'Iwagumi 20 long', 'Freshwater, 20 gal long (30 x 12 x 12 in), rimless', 'Close-medium on the stone group, slightly above, rule of thirds',
  [('Plants', 'Dwarf carpet and a little hairgrass'), ('Hardscape', 'Three-stone triangle, tall main stone at the right third'), ('Stocking', '15 ember tetras (open-water school)'), ('Bottom / sucker', 'None in the shot'), ('Light', '6500 K white LED, high'), ('Algae', 'None'), ('Substrate', 'Pale sand')]),
 ('03', 'community-75-school', '75 gal community with a school', 'Freshwater, 75 gal (48 x 18 x 21 in) on a cabinet stand', 'Full tank, glass to glass, front view with the stand just visible',
  [('Plants', 'Medium: background stems, swords, carpet'), ('Hardscape', 'Driftwood'), ('Stocking', '18 cardinal tetras, 3 angelfish, 6 Sterba\'s corydoras, 1 bristlenose pleco'), ('Bottom / sucker', 'Corydoras, bristlenose pleco'), ('Light', '5000 K LED, medium'), ('Algae', 'Trace'), ('Substrate', 'Dark gravel')]),
 ('04', 'oscar-125-room', '125 gal big-fish tank', 'Freshwater, 125 gal (72 x 18 x 22 in) on a steel frame stand', 'Whole room: tank, stand, wall and floor, three-quarter angle',
  [('Plants', 'Almost none (an anubias and a stem plant)'), ('Hardscape', 'Large porous wood and driftwood limbs'), ('Stocking', '2 oscars, 1 common pleco (8 in)'), ('Bottom / sucker', 'Common pleco (sucker)'), ('Light', '4000 K LED, medium'), ('Algae', 'Light film'), ('Substrate', 'Sand')]),
 ('05', 'blackwater-29', 'Blackwater 29 gal', 'Freshwater, 29 gal (30 x 12 x 18 in)', 'Medium, camera slightly above, three-quarter left',
  [('Plants', 'Floaters and a few broadleaf plants on wood'), ('Hardscape', 'Tangled root wood, catappa leaf litter'), ('Stocking', '8 dwarf pencilfish, 12 ember tetras, 6 marbled hatchetfish, 4 kuhli loaches'), ('Bottom / sucker', 'Kuhli loaches'), ('Light', '3000 K warm, low'), ('Algae', 'None (tea-stained water)'), ('Substrate', 'Sand with leaf litter')]),
 ('06', 'reef-40-close', 'Reef 40 breeder', 'Saltwater, 40 gal breeder (36 x 18 x 16 in)', 'Close: the pair and the corals at the front glass',
  [('Plants / corals', 'Branching, plate, mushroom and leather corals'), ('Hardscape', 'Live rock stacks with coralline growth'), ('Stocking', '2 ocellaris clownfish, royal gramma, firefish, cleaner shrimp, 4 hermit crabs'), ('Bottom / sucker', 'Hermit crabs, cleaner shrimp'), ('Light', '14000 K reef LED, bright'), ('Algae', 'None'), ('Substrate', 'Aragonite sand')]),
 ('07', 'fowlr-90-moonlight-room', 'FOWLR 90 at night', 'Saltwater, 90 gal (48 x 18 x 25 in) on a cabinet stand', 'Tank and stand in a dark room, three-quarter left',
  [('Plants / corals', 'None (one blue coral accent)'), ('Hardscape', 'Live rock bridges and caves'), ('Stocking', 'Yellow tang, 2 ocellaris clownfish, tailspot blenny, firefish'), ('Bottom / sucker', 'Tailspot blenny'), ('Light', 'Moonlight: blue-only LED at low power'), ('Algae', 'Trace'), ('Substrate', 'Aragonite sand')]),
 ('08', 'betta-5gal-macro', 'Betta jewel', 'Freshwater, 5 gal (16 x 8 x 10 in)', 'Macro portrait: the betta fills the frame',
  [('Plants', 'Jungle style: swords, moss, rotala, carpet'), ('Hardscape', 'Driftwood branch, small stone'), ('Stocking', '1 betta'), ('Bottom / sucker', 'None'), ('Light', '2700 K warm lamp, low angle'), ('Algae', 'None'), ('Substrate', 'Black gravel')]),
 ('09', 'malawi-55-stand', 'Malawi rockscape 55', 'Freshwater, 55 gal (48 x 13 x 20 in) on a cabinet stand', 'Medium-wide with the stand, three-quarter right',
  [('Plants', 'None'), ('Hardscape', 'Tall stacked lava and red rock walls with caves'), ('Stocking', '6 demasoni, 4 yellow labs, 3 golden mbuna, 1 Malawi synodontis'), ('Bottom / sucker', 'Malawi synodontis'), ('Light', '8000 K LED, bright'), ('Algae', 'None'), ('Substrate', 'White sand')]),
 ('10', 'old-community-algae-40', 'Old established community', 'Freshwater, 40 gal breeder (36 x 18 x 16 in) on a cabinet stand', 'Full tank, straight on',
  [('Plants', 'Overgrown stems and swords'), ('Hardscape', 'River stone'), ('Stocking', '12 guppies, 8 platies, 6 peppered corydoras, 4 otocinclus, 1 Siamese algae eater, 1 bristlenose pleco'), ('Bottom / sucker', 'Corydoras, otocinclus, Siamese algae eater, bristlenose'), ('Light', '5000 K LED, aged'), ('Algae', 'Heavy on the glass and plants'), ('Substrate', 'Gravel')]),
]
h = ['<!doctype html><meta charset=utf-8><style>@page{size:11in 8.5in;margin:0.4in}body{font:11pt Segoe UI,Arial,sans-serif;color:#111;margin:0}'
     '.p{page-break-after:always;height:7.55in;overflow:hidden}img{width:92%;display:block;margin:0 auto}h2{margin:8px 0 0;font-size:17pt}.sub{color:#444;margin:2px 0 6px}'
     'dl{display:grid;grid-template-columns:1.2in 1fr;gap:2px 10px;margin:4px 0;font-size:10pt}dt{font-weight:600}dd{margin:0}</style>']
for n, slug, name, tank, cam, rows in T:
    assert (D / f'{n}-{slug}.png').exists(), n
    h.append(f'<div class=p><img src="{n}-{slug}.png"><h2>{n}. {html.escape(name)}</h2><div class=sub>{html.escape(tank)}. {html.escape(cam)}.</div><dl>' +
             ''.join(f'<dt>{html.escape(a)}</dt><dd>{html.escape(b)}</dd>' for a, b in rows) + '</dl></div>')
(D / 'stock-photos.html').write_text(''.join(h), encoding='utf-8')
edge = next(p for p in ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'] if os.path.exists(p))
subprocess.run([edge, '--headless=new', '--no-pdf-header-footer', f'--print-to-pdf={D / "stock-photos.pdf"}', (D / 'stock-photos.html').as_uri()], check=True)
print('ok', os.path.getsize(D / 'stock-photos.pdf') / 1e6, 'MB')
