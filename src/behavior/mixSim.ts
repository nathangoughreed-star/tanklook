// R208 BH-S2: one SwimSim over a tank where the pilot species run on the new brain (tailSim.ts) and every other animal keeps today's
// sim (scene/swimSim.ts) untouched. Only built when the behavior switch is on.
import { makeSwimSim } from '../scene/swimSim';
import type { SwimField, SwimSim, SwimmerSpec } from '../scene/swimTypes';
import type { Tank, TankSetup } from '../scene/types';
import { buildAffordance } from './affordance';
import { PILOTS, makeBehaviorSim } from './tailSim';

export const isPilot = (s: SwimmerSpec) => PILOTS.includes(s.kind ?? '');
export function makeMixedSim(specs: SwimmerSpec[], field: SwimField, seed: number, world: { S: TankSetup; T: Tank }): SwimSim {
  const mine = specs.filter(isPilot), rest = specs.filter(s => !isPilot(s));
  if (!mine.length) return makeSwimSim(specs, field, seed);
  const bh = makeBehaviorSim(mine, buildAffordance(world.S, world.T), seed), old = rest.length ? makeSwimSim(rest, field, seed) : null;
  const ids = new Set(mine.map(s => s.id)), pick = (id: number) => (ids.has(id) ? bh : old);
  return {
    act: id => pick(id)?.act(id) ?? -1,
    actTarget: id => pick(id)?.actTarget(id) ?? -1,
    setForaging: on => old?.setForaging?.(on),
    get events() { return old?.events ?? bh.events; },
    startle: (x, y, z, r) => { old?.startle(x, y, z, r); bh.startle(x, y, z, r); },
    setEvents: on => { old?.setEvents(on); bh.setEvents(on); },
    step: dt => { old?.step(dt); bh.step(dt); },
    pose: id => pick(id)?.pose(id) ?? null,
    reset: ids2 => { old?.reset(ids2); bh.reset(ids2); },
    gulp: id => (ids.has(id) ? false : old?.gulp?.(id) ?? false),
  };
}
