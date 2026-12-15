# ER1: writes research/visual/er1/scenes/fig1*.json from the 40 gal breeder scene (36 x 18 in): EMPTY, black trim, glass canopy, ~3 in gravel,
# dark back, no light fixture, oak table, wood floor, person on. Variants: fig1-low (lower angle, longer lens), fig1-noperson, fig1-low-noperson.
import json, copy, sys
src = json.load(open('research/visual/vf0/scenes/nathan-40g-breeder-2026-11-15.json'))
d = copy.deepcopy(src); d['name'] = 'ER1 fig1: empty 40 gal breeder on an oak table'
t = d['tanks'][0]
t['fish'] = []; t['items'] = []; t['layout'] = {'id': 'none', 'seed': 1, 'dens': {'hard': 0, 'plant': 0, 'animal': 0}}
t['terrain'] = {'on': False, 'cols': 6, 'rows': 4, 'h': [], 'pools': []}
t['substrate'] = {'show': True, 'type': 'gravel', 'fl': 76.2, 'fr': 76.2, 'bl': 76.2, 'br': 76.2}
t['backdrop'] = {'kind': 'none', 'depth': 25, 'seed': 1}
t['light']['type'] = 'flat'; t['light']['room'] = 0.15; t['light']['roomAuto'] = True; t['stockFirst'] = True; t.pop('tech', None)
t['lid'] = 'glass'
t['render']['bg'] = 'black'; t['render']['bgSides'] = ['back']; t['render']['rim'] = True; t['render']['edges'] = True
t['stand'] = {'show': True, 'height': 762, 'finish': 'oak', 'style': 'table', 'table': {'shape': 'rect', 'L': 943, 'D': 486, 'x': 0, 'z': 0}}
t['wall'] = {'show': True, 'side': 'back', 'color': '#dcd7cc'}
t['person'] = {'show': True, 'height': 1750, 'side': 'right'}
t['camera'] = {'dist': 2700, 'az': float(sys.argv[1]) if len(sys.argv) > 1 else -42.0, 'el': 22, 'zoom': 0.54}
json.dump(d, open('research/visual/er1/scenes/fig1.json', 'w'), indent=1)
lo = copy.deepcopy(d); lo['name'] += ' (low angle, long lens)'; lo['tanks'][0]['camera'] = {'dist': 5200, 'az': t['camera']['az'], 'el': 7, 'zoom': 0.54 * 5200 / 2700}
json.dump(lo, open('research/visual/er1/scenes/fig1-low.json', 'w'), indent=1)
for nm, base in (('fig1-noperson', d), ('fig1-low-noperson', lo)):
    x = copy.deepcopy(base); x['name'] += ', no person'; x['tanks'][0]['person']['show'] = False
    json.dump(x, open(f'research/visual/er1/scenes/{nm}.json', 'w'), indent=1)
