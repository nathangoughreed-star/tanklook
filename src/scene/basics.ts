// Lane EV2 (request R223, Nathan 2026-11-30): the REQUIRED BASICS of a tank, from one table, and which of them the shopping list does not carry.
// The 2026-11-29 evaluation found a self-built 20 gal total ($201) with no heater, light, substrate or lid, and a marine nano ($486) with no salt mix, rock,
// sand, light or powerheads, and neither list said it was incomplete. The demand engine only prices what the scene HOLDS, so a basic that was never added is
// silently absent. This reads the same engine rows (demandOf) the list is made from, plus the one "missing life support" source (lifeSupport.ts) for the
// heater, and returns each absent basic with a sourced guess of what it costs (the same price rows the engine uses, never a second price book).
// Not-yet-chosen basics are NOT added to the total (a guess must not pose as a choice): the list labels itself "incomplete: N basics not chosen" and shows
// each as "Not chosen yet, about $X".
import { demandOf } from '../demand/engine';
import { interp, price } from '../demand/prices';
import { mean3 } from '../demand/range';
import type { UserProfile } from '../demand/types';
import { lidNeedOfSetup } from '../data/lidNeed';
import { volume } from './physics';
import { lifeSupportOf } from './lifeSupport';
import { techOf } from './tech';
import type { TankSetup } from './types';

export interface Basic { id: string; label: string; /** why this tank needs it */ why: string; /** a sourced default estimate, whole dollars (0 = priced with the water changes) */ usd: number }

const m = (key: string) => { const p = price(key); return p ? mean3(p) : 0; };
const L_PER_IN3 = 0.016387;

/** The basics a wet tank needs and the list does not carry; empty for a dry enclosure (not covered here). `now` is the price clock. */
export function basicsOf(S: TankSetup, P: UserProfile, now?: number): Basic[] {
  if (!S.water.on) return [];
  const D = demandOf(S, P, { now }), has = (k: string) => D.items.some(i => i.key === k);
  const kit = D.items.some(i => i.key === 'kit' && i.setup), gal = volume(S.tank).gallons, salt = !!S.water.salt, inch = S.tank.L / 25.4, t = techOf(S).rows;
  const out: Basic[] = [], add = (id: string, label: string, why: string, usd: number) => out.push({ id, label, why, usd: Math.round(usd) });
  const k = (parts: string[]) => kit && parts.length > 0; // a kit's one price stands in for tank, stand, lid, light, filter, heater

  // light: a hood with its light counts
  if (!k(['light']) && !D.items.some(i => i.key === 'light') && !D.items.some(i => i.key === 'lid' && /^Hood with light/.test(i.label)))
    add('light', 'Light', salt ? 'reef animals need reef light' : 'plants and a day/night rhythm need a light', salt ? m('gear:led-reef-24') * Math.max(0.6, inch / 24) : mean3(interp('gear:led-planted-', [24, 48], inch) ?? { lo: 0, mode: 0, hi: 0 }) * (inch > 48 ? inch / 48 : 1));
  // substrate (sand for salt): about 2 in deep over the floor
  if (!has('substrate')) add('substrate', salt ? 'Sand' : 'Substrate', salt ? 'a sand bed for the biology and the look' : 'a bed for plants and bottom feeders', (S.tank.L * S.tank.D / 645.16) * 2 * L_PER_IN3 * 1.2);
  // lid: only when an animal needs one
  const lid = lidNeedOfSetup(S);
  if (lid.need === 'required' && S.lid === 'open' && !has('lid') && !k(['lid'])) add('lid', 'Lid', `${lid.required.map(w => w.name).slice(0, 3).join(', ')} escape an open top`, m('gear:lid-glass') * Math.min(2.5, Math.max(0.6, Math.sqrt(gal / 25))));
  // stand: over about 20 gal the tank wants one (a table the owner has counts as chosen)
  if (gal > 20 && !S.stand.show && !k(['stand'])) add('stand', 'Stand', 'a filled tank this size weighs hundreds of pounds', mean3(interp('gear:stand-', [20, 55], gal) ?? { lo: 0, mode: 0, hi: 0 }));
  // heater: freshwater when an animal needs one (the one life-support source); marine always
  const heatMissing = salt ? !D.items.some(i => i.key === 'heater' || i.key === 'heater+') && !k(['heater']) : lifeSupportOf(S).some(x => x.kind === 'heater');
  if (heatMissing) add('heater', 'Heater', salt ? 'a reef is held at 76-78 F' : 'these animals want warmer water than the room', m(gal <= 30 ? 'gear:heater-small' : 'gear:heater-large'));
  if (salt) {
    if (!D.items.some(i => i.key.startsWith('hard:'))) add('rock', 'Rock', 'reef biofilter and shelter, about 1 lb a gallon', gal * m('hard:liverock'));
    if (t.saltmix === 'none') add('saltmix', 'Salt mix', 'saltwater cannot be made from tap water', gal * m('gear:salt-mix'));
    if (!P.waterSource.includes('ro') && !has('rounit')) add('rodi', 'RO/DI', 'tap water carries nitrate and copper', m('gear:ro-unit'));
    if (t.flow === 'none') add('flow', 'Powerheads', 'corals and the sand bed need strong, mixed flow', m('gear:powerhead'));
    if (!has('testkit')) add('testkit', 'Marine test kit', 'ammonia, nitrite and nitrate through the cycle, then weekly', m('gear:test-kit-salt'));
    if (t.salinity === 'none' || !D.items.some(i => i.key === 'salinity')) add('refractometer', 'Refractometer', 'salinity must be read, not guessed', m('gear:refractometer'));
  }
  return out;
}

/** The header the list and the cost drawer carry when basics are missing; undefined when complete. */
export const incompleteLine = (b: readonly Basic[]): string | undefined => b.length ? `Incomplete: ${b.length} basic${b.length === 1 ? '' : 's'} not chosen (${b.map(x => x.label.toLowerCase()).join(', ')})` : undefined;
