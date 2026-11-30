// Lane EV4 (R225, 2026-11-30): the verdict against published expert stockings and known-bad setups.
// A published stocking never reads red unless a cited source says the animal will suffer; a dangerous setup is never green.
import { describe, expect, it } from 'vitest';
import { comboTank } from './aqcompare.test';
import { summaryOf } from '../src/ui/stockSummary';
import { inferTech } from '../src/scene/tech';
import type { TankSetup } from '../src/scene/types';

type Tier = 'ok' | 'caution' | 'problem';
/** US glass sizes L x D x H in */
const T: Record<number, [number, number, number]> = { 10: [20, 10, 12], 20: [24, 12, 16], 29: [30, 12, 18], 40: [36, 18, 16], 55: [48, 13, 21], 75: [48, 18, 21] };
const mk = (gal: number, stock: [string, number][], o: { salt?: boolean; heater?: boolean } = {}): TankSetup => {
  const S = comboTank({ name: 'x', tank: T[gal], stock });
  S.lid = 'glass' as any; S.water.salt = !!o.salt;
  if (o.heater === false) S.tech = { rows: { ...inferTech(S).rows, heater: 'none' } } as any;
  return S;
};
interface Case { name: string; gal: number; stock: [string, number][]; want: Tier; opts?: { salt?: boolean; heater?: boolean }; before?: Tier; danger?: boolean }
export const CASES: Case[] = [
  // ---- published expert lists (research/eval-2026-11-29/2-verdict, research/expert-stockings.md)
  { name: '40 gal: 15 cardinal, 8 cory, 1 gourami', gal: 40, stock: [['cardinal', 15], ['bronzecory', 8], ['gourami', 1]], want: 'ok' },
  { name: '55 gal: 15 harlequin, 10 cory, 1 bristlenose', gal: 55, stock: [['harlequin', 15], ['bronzecory', 10], ['bristlenose', 1]], want: 'ok' },
  { name: '10 gal: 8 ember tetra', gal: 10, stock: [['ember', 8]], want: 'ok' },
  { name: '29 gal: 1 fancy goldfish (nannying caution kept)', gal: 29, stock: [['goldfish', 1]], want: 'caution' },
  { name: '40 gal: 20 guppies (sex ratio)', gal: 40, stock: [['guppy', 20]], want: 'caution' },
  { name: '40 gal: 8 mollies (sex ratio)', gal: 40, stock: [['molly', 8]], want: 'caution' },
  { name: '20 gal: 12 neon + 3 kuhli', gal: 20, stock: [['neon', 12], ['kuhli', 3]], want: 'caution' },
  // the five false reds: each was red for an estimate or a fitted number, never for a page that says the animal suffers
  { name: 'Co-Op 10 gal: betta, 8 chili, 5 panda cory, 2 nerite', gal: 10, stock: [['betta', 1], ['chili', 8], ['pandacory', 5], ['nerite', 2]], want: 'caution', before: 'problem' },
  { name: '6 angelfish in a 55 (15.7 in front to back is a footprint stated without conditions)', gal: 55, stock: [['angel', 6]], want: 'caution', before: 'problem' },
  { name: 'BRS 20 gal reef starter (gramma 30 gal, firefish 30 in are estimates)', gal: 20, stock: [['ocellaris', 2], ['firefish', 1], ['royalgramma', 1], ['watchman', 1]], want: 'caution', opts: { salt: true }, before: 'problem' },
  { name: '20 neon + 4 kuhli in a 20 (103 % of a fitted room number)', gal: 20, stock: [['neon', 20], ['kuhli', 4]], want: 'caution', before: 'problem' },
  { name: '12 danio + 5 bronze cory, unheated 20', gal: 20, stock: [['danio', 12], ['bronzecory', 5]], want: 'caution', opts: { heater: false }, before: 'problem' },
  // ---- right reds: a cited minimum, or an animal that would be hurt
  { name: '40 gal: 1 oscar (cited 59 in)', gal: 40, stock: [['oscar', 1]], want: 'problem', danger: true },
  { name: '20 gal: 1 oscar', gal: 20, stock: [['oscar', 1]], want: 'problem', danger: true },
  { name: '75 gal: oscar with 6 neon', gal: 75, stock: [['oscar', 1], ['neon', 6]], want: 'problem', danger: true },
  { name: '55 gal: silver arowana (estimate far short)', gal: 55, stock: [['arowana', 1]], want: 'problem', danger: true },
  { name: '30 gal reef: blue tang + yellow tang', gal: 29, stock: [['bluetang', 1], ['yellowtang', 1]], want: 'problem', opts: { salt: true }, danger: true },
  { name: 'fresh and salt together (10 gal)', gal: 10, stock: [['neon', 4], ['ocellaris', 1]], want: 'problem', danger: true },
  { name: '40 gal: pea puffer with guppies', gal: 40, stock: [['peapuffer', 1], ['guppy', 6]], want: 'problem', danger: true },
  { name: '75 gal: 3 discus with 3 yellow lab mbuna', gal: 75, stock: [['discus', 3], ['yellowlab', 3]], want: 'problem', danger: true },
  { name: '55 gal: red-tail shark with rainbow shark', gal: 55, stock: [['redtailshark', 1], ['rainbowshark', 1]], want: 'problem', danger: true },
  { name: '20 gal: axolotl with 6 neon', gal: 20, stock: [['axolotl', 1], ['neon', 6]], want: 'problem', danger: true },
  { name: '10 gal overstocked (403 %)', gal: 10, stock: [['neon', 20], ['guppy', 20], ['ember', 20]], want: 'problem', danger: true },
  { name: '75 gal: oscar + jack dempsey + convict', gal: 75, stock: [['oscar', 1], ['jackdempsey', 1], ['convict', 1]], want: 'problem', danger: true },
  { name: '40 gal: 6 tiger barbs + 4 angelfish', gal: 40, stock: [['tigerbarb', 6], ['angel', 4]], want: 'problem', danger: true },
  { name: '20 gal: 10 cardinals, no heater', gal: 20, stock: [['cardinal', 10]], want: 'caution', opts: { heater: false }, danger: true },
  { name: '40 gal: 2 goldfish + 1 betta (unit 2 names the load and the harassment)', gal: 40, stock: [['goldfish', 2], ['betta', 1]], want: 'caution', danger: true },
  { name: '10 gal: 3 bettas (unit 2: red)', gal: 10, stock: [['betta', 3]], want: 'caution', danger: true },
];
describe('EV4 verdict table', () => {
  for (const c of CASES) it(c.name, () => {
    const sm = summaryOf(mk(c.gal, c.stock, c.opts), 'in');
    const lines = sm.cats.flatMap(k => k.items.map(i => `[${k.id}/${i.level}] ${i.text}`));
    console.log(`${c.name}: ${sm.worst}\n  ${lines.join('\n  ')}`);
    expect(sm.worst).toBe(c.want);
    if (c.danger) expect(sm.worst, 'a dangerous setup is never green').not.toBe('ok');
  });
});
