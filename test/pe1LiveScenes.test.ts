// @ts-nocheck (node only: fs, process). PE1 live check support (R296): writes the tank scenes that scripts/pe1-live-shots.mjs loads into the live site's autosave slot.
//   GEN_PE1_SCENES=1 npx vitest run test/pe1LiveScenes.test.ts      -> research/screens/PE1/scenes/*.json (the autosave text of each tank) + expected.json (what the Habitat check should say)
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Store as SceneStore } from '../src/scene/store';
import { habitatView } from '../src/shell/logic/checks';
import { itemLights } from '../src/scene/lightcheck';
import { fixtureSetup, type Fixture } from './fixtures/matrix/harness';

const OUT = 'research/screens/PE1/scenes';
const FX = (JSON.parse(fs.readFileSync('test/fixtures/matrix/fixtures.json', 'utf8')) as { fixtures: Fixture[] }).fixtures;
const byId = (id: string) => FX.find(f => f.id === id)!;
const mk = (id: string, over: Partial<Fixture> & { tank?: string }): Fixture => ({ ...byId(id), ...over, id: id + '-pe1' });

const SCENES: { name: string; fx: Fixture; edit?: (S: any) => void; want: string }[] = [
  { name: 'eater-goldfish', fx: byId('goldfish-rooted'), want: 'a Caution "will be eaten or uprooted" (goldfish with sword, grass, crypt)' },
  { name: 'eater-goldfish-safe', fx: mk('goldfish-rooted', { plants: ['anubias', 'fern', 'frogbit'] }), want: 'NO "will be eaten or uprooted" line (anubias, fern, frogbit only)' },
  { name: 'eater-oscar', fx: { id: 'oscar-pe1', group: 'problem', ref: 'PE1', tank: 'g75', animals: [{ species: 'oscar', n: 1 }], plants: ['sword', 'stem'] }, want: 'a Caution "will be eaten or uprooted" (oscar with sword, stem)' },
  { name: 'control-cpo', fx: byId('cpo-plants'), want: 'NO "will be eaten or uprooted" line (dwarf crayfish with sword, crypt)' },
  { name: 'control-mystery-molly', fx: byId('mystery-molly-plants'), want: 'NO "will be eaten or uprooted" line (mystery snail, mollies with plants)' },
  { name: 'gate-amazonia', fx: byId('carpet-amazonia'), edit: S => { S.layout.gateFit = true; S.layout.plantOpen = { co2: 'inject', liquid: true }; }, want: 'plants menu with "show plants that fit" on: Carpet is OFFERED on ADA Aqua Soil Amazonia' },
  { name: 'gate-pea', fx: byId('carpet-pea'), edit: S => { S.layout.gateFit = true; S.layout.plantOpen = { co2: 'inject', liquid: true }; }, want: 'plants menu with "show plants that fit" on: Carpet is HIDDEN ("needs sand, fine gravel or soil") on pea gravel' },
  { name: 'shade-bright', fx: { id: 'shade-pe1', group: 'problem', ref: 'PE1', tank: 'g20l', animals: [{ species: 'neon', n: 8 }], plants: ['anubias', 'fern', 'crypt'] }, edit: S => { S.light.watts = 80; }, want: 'NO "too bright" Caution for anubias, Java fern or Cryptocoryne at high light' },
];

describe('PE1 live scenes', () => {
  it.skipIf(process.env.GEN_PE1_SCENES !== '1')('writes the scenes', () => {
    fs.mkdirSync(OUT, { recursive: true });
    const expected: Record<string, unknown> = {};
    for (const sc of SCENES) {
      const { S } = fixtureSetup(sc.fx); sc.edit?.(S);
      const store = new SceneStore(); store.edit(t => { Object.assign(t, structuredClone(S)); });
      fs.writeFileSync(`${OUT}/${sc.name}.json`, store.persistText());
      const v = habitatView(S, 'in'), texts = v.cats.flatMap(c => c.items.map(i => `${c.label}: ${i.text}`));
      const L = itemLights(S), lights = S.items.filter(i => i.kind === 'plant').map(i => { const l = L?.get(i.id); return l ? `${i.variant}: ${Math.round(l.par)} PAR, ${l.verdict}, outcome ${l.outcome.state}${l.outcome.why ? '/' + l.outcome.why : ''}` : `${i.variant}: no light data`; });
      expected[sc.name] = { want: sc.want, lights, eatenLine: texts.filter(t => /eaten or uprooted/.test(t)), tooBright: texts.filter(t => /too bright/i.test(t)), plants: [...new Set(S.items.filter(i => i.kind === 'plant').map(i => i.variant))] };
    }
    fs.writeFileSync(`${OUT}/expected.json`, JSON.stringify(expected, null, 1));
    expect(Object.keys(expected).length).toBe(SCENES.length);
  }, 300000);
});
