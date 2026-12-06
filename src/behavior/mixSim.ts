// R208 BH-S2: one SwimSim over a tank where the pilot species run on the new brain (tailSim.ts) and every other animal keeps today's
// sim (scene/swimSim.ts) untouched. Only built when the behavior switch is on.
import { makeSwimSim } from '../scene/swimSim';
import type { SwimField, SwimSim, SwimmerSpec } from '../scene/swimTypes';
import type { Tank, TankSetup } from '../scene/types';
import { buildAffordance } from './affordance';
import { bodyOf } from './species';
import { sharedColony, type Colony, type Mind } from './mind';
import { makeBehaviorSim } from './tailSim';
import { makeUndulatorSim } from './undSim';
import { flexOld } from './schoolFlex';
import { makePulse } from './pulseTurn';
import { pulseOn, liveSimFlags, stressOn, stressForcedLevel } from './params';
import { setStress, stressOf } from './stress';
import { stockingMemo } from '../scene/stocking';
import type { SwimOpts } from '../scene/swimTypes';
const simOpts = (n: number): SwimOpts | undefined => (pulseOn() || liveSimFlags() ? { ...(pulseOn() ? { pulse: makePulse(n) } : {}), ...liveSimFlags() } : undefined); // flags, all off by default

export const isPilot = (s: SwimmerSpec) => { const b = bodyOf(s.kind); return b === 'tail' || b === 'und'; };
export type BhMixSim = SwimSim & { mind(id: number): Mind | null; behavior(id: number): string; map: ReturnType<typeof buildAffordance> | null; /** dev / tests: who is where and the encounter scripts */ colony: Colony | null };
export function makeMixedSim(specs: SwimmerSpec[], field: SwimField, seed: number, world: { S: TankSetup; T: Tank }, gate: (kind: string | undefined) => boolean = () => true): BhMixSim {
  const mine = specs.filter(s => bodyOf(s.kind) === 'tail' && gate(s.kind)), eels = specs.filter(s => bodyOf(s.kind) === 'und' && gate(s.kind)), rest = specs.filter(s => !mine.includes(s) && !eels.includes(s)); // R322: `gate` (roam.ts passes bhOnFor, the behaviorLive.json gate): a pilot species not yet live keeps the old sim
  if (!mine.length && !eels.length) return Object.assign(flexOld(makeSwimSim(specs, field, seed, simOpts(specs.length)), specs), { mind: () => null, behavior: () => '', map: null, colony: null });
  setStress(stressOn() ? stressForcedLevel() ?? stressOf(stockingMemo(world.S).percent) : 0); // L4-R7 (`?stress`, default off): the stocking verdict as a 0..1 stress level
  const map = buildAffordance(world.S, world.T);
  const colony = sharedColony(world.S); colony.reset(e => e.kind === 'bristlenose'); // the pleco (cling sim) stays; the bodies built here replace the rest
  const bh = mine.length ? makeBehaviorSim(mine, map, seed, colony) : null, und = eels.length ? makeUndulatorSim(eels, map, seed, colony) : null, old = rest.length ? flexOld(makeSwimSim(rest, field, seed, simOpts(rest.length)), rest) : null;
  const ownB = new Set(mine.map(s => s.id)), ownU = new Set(eels.map(s => s.id)), pick = (id: number): SwimSim | null => (ownB.has(id) ? bh : ownU.has(id) ? und : old);
  const all = [old, bh, und].filter((q): q is SwimSim => !!q);
  return {
    act: id => pick(id)?.act(id) ?? -1,
    actTarget: id => pick(id)?.actTarget(id) ?? -1,
    setForaging: on => old?.setForaging?.(on),
    get events() { return (old ?? bh ?? und)!.events; },
    mind: id => (ownB.has(id) ? bh?.mind(id) : ownU.has(id) ? und?.mind(id) : null) ?? null,
    behavior: id => (ownB.has(id) ? bh?.behavior(id) : ownU.has(id) ? und?.behavior(id) : '') ?? '',
    map, colony,
    startle: (x, y, z, r) => { for (const q of all) q.startle(x, y, z, r); },
    setEvents: on => { for (const q of all) q.setEvents(on); },
    step: dt => { map.stepFood(dt); for (const q of all) q.step(dt); },
    pose: id => pick(id)?.pose(id) ?? null,
    reset: ids2 => { for (const q of all) q.reset(ids2); },
    gulp: id => (ownB.has(id) || ownU.has(id) ? false : old?.gulp?.(id) ?? false),
  };
}
