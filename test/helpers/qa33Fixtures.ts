// QA33: the Habitat drawer's DOM for three fixed tanks (planted freshwater, unplanted freshwater, marine), serialised, so "flag off is DOM-identical to before" is a real comparison.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { SCENES } from '../../src/examples/scenes';
import { parseScene } from '../../src/scene/validate';
import { habitatView } from '../../src/shell/logic/checks';
import { DrawerBody } from '../../src/shell/drawers';
import type { TankSetup } from '../../src/scene/types';
import { el, body, type MNode } from './miniDom';

const scene = (name: string) => { const sc = parseScene(JSON.parse(SCENES[name])).scene; return { S: sc.tanks[sc.active] as TankSetup, units: sc.units }; };
/** The fixed tanks: iwagumi (planted freshwater, modeled nitrate rise exactly 0), planted (planted, nonzero rise), betta with its plants removed (unplanted), reef (marine). */
export const FIXTURES: Record<string, () => { S: TankSetup; units: 'in' | 'cm' }> = {
  planted: () => scene('iwagumi'),
  plantedRise: () => scene('planted'),
  unplanted: () => { const x = scene('betta'); return { ...x, S: { ...x.S, items: x.S.items.filter(i => i.kind !== 'plant'), patches: [] } }; },
  marine: () => scene('reef'),
};
export const ser = (n: MNode): string => n.nodeType === 3 ? n.data : `<${n.nodeName}${[...n.attrs].sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => ` ${k}="${v}"`).join('')}>${n.childNodes.map(ser).join('')}</${n.nodeName}>`;
/** Mount the real drawer body (Habitat) for a tank and return its serialised DOM. */
export function habitatDom(S: TankSetup, units: 'in' | 'cm', opts: { stripNitrate?: boolean } = {}): string {
  const root = el('app'); const model = { habitat: habitatView(S, units) } as never;
  act(() => { render(h(DrawerBody as never, { id: 'habitat', model }), root as never); });
  if (opts.stripNitrate) { const walk = (n: MNode) => { for (const c of n.childNodes.slice()) { if (c.nodeType === 1 && c.attrs.has('data-nitrate')) n.removeChild(c); else walk(c); } }; walk(root); }
  const out = ser(root); act(() => { render(null, root as never); }); body.removeChild(root); return out;
}
/** the text of each part of the nitrate block, or null when the drawer has none (miniDom selects by class only, so attributes are walked by hand) */
export function nitrateBlock(S: TankSetup, units: 'in' | 'cm'): null | { label: string; value: string; note: string; rise: string; caveat: string; blocks: number } {
  const root = el('app'); const model = { habitat: habitatView(S, units) } as never;
  act(() => { render(h(DrawerBody as never, { id: 'habitat', model }), root as never); });
  const all: MNode[] = []; const walk = (n: MNode) => { for (const c of n.childNodes) if (c.nodeType === 1) { all.push(c); walk(c); } }; walk(root);
  const by = (attr: string) => all.filter(n => n.attrs.has(attr)), text = (attr: string) => by(attr)[0]?.textContent ?? '';
  const blocks = by('data-nitrate').length;
  const out = blocks ? { label: by('data-nitrate')[0].childNodes.filter(c => c.nodeType === 1 && c.hasClass('drow'))[0]?.childNodes[0]?.textContent ?? '', value: text('data-nitrate-value'), note: text('data-nitrate-note'), rise: text('data-nitrate-rise'), caveat: text('data-nitrate-caveat'), blocks } : null;
  act(() => { render(null, root as never); }); body.removeChild(root); return out;
}
