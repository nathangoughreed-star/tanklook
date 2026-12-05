// B-8 (R303, 2026-12-05): the two holes in the "no silent wipes" guard (L7 D9).
//  1. undo / redo (a `load` by 'history') did not clear landing.untouched, so after Undo the example's result card sat over the person's own tank and See another
//     replaced it without asking;
//  2. hasWork was a short field list: painted scatter, sculpted terrain, substrate, gear, lighting, water and background pictures were "nothing to lose".
import { beforeEach, describe, expect, it } from 'vitest';
import { defaultScene, emptyScene } from '../src/scene/defaults';
import { freshScene } from '../src/scene/freshScene';
import { applyKind } from '../src/scene/pickerKind';
import { Store } from '../src/scene/store';
import { parseScene } from '../src/scene/validate';
import { landing, landingOnEmit, nearEmpty } from '../src/shell/logic/start';
import { newProject } from '../src/shell/logic/files';
import { atStake, hasWork } from '../src/ui/newTank';
import type { Scene } from '../src/scene/types';

/** boot.tsx wires this (plus the scene rule it shares); the store is the real one. */
function wired(scene: Scene): Store {
  const st = new Store(scene);
  st.subscribe(kind => landingOnEmit(kind, st.loadedBy));
  return st;
}
const withWork = (): Scene => { const s = freshScene(); s.tanks[0].fish.push({ id: 1, species: 'neon', x: 100, y: 100, depth: 100, yaw: 0, pitch: 0, roll: 0, bend: 0 }); return s; };

beforeEach(() => { landing.untouched = false; });

describe('B-8 hole 1: undo clears the landing flag', () => {
  it('undo back to your own tank brings the replace question back (the D9 sketch)', () => {
    const st = wired(withWork());
    st.update(s => { s.tanks[0].lid = 'glass'; });           // some work, in the undo history
    st.replace(defaultScene()); landing.untouched = true;     // an example opens over it (files.tsx does both)
    expect(landing.untouched).toBe(true);
    st.undo();
    expect(st.loadedBy).toBe('history');
    expect(landing.untouched).toBe(false);
  });
  it('redo clears it too', () => {
    const st = wired(withWork());
    st.update(s => { s.tanks[0].lid = 'glass'; });
    st.undo(); landing.untouched = true; st.redo();
    expect(landing.untouched).toBe(false);
  });
  it('a first visit still replaces the untouched landing tank without asking', () => {
    const st = wired(freshScene());
    landing.untouched = true;                                  // boot: the landing tank, nothing edited
    st.replace(emptyScene());                                  // an example, a share link or New opens (a `load` by 'replace')
    expect(st.loadedBy).toBe('replace');
    expect(landing.untouched).toBe(true);                      // replace alone leaves it to the caller, as before
    st.update(s => { s.tanks[0].lid = 'hood'; });              // the first edit still makes the tank theirs
    expect(landing.untouched).toBe(false);
  });
  it('view-only emits (camera, select) leave the flag alone', () => {
    landing.untouched = true;
    landingOnEmit('view', 'replace'); landingOnEmit('select', 'history');
    expect(landing.untouched).toBe(true);
  });
});

describe('B-8 hole 2: hasWork is "differs from a fresh tank of the same water type"', () => {
  it('a fresh tank is not work, in either water, whichever way it was started or read back', () => {
    for (const kind of ['freshwater', 'saltwater', 'terrarium'] as const) {
      const f = freshScene(); applyKind(f.tanks[0], kind);
      expect(hasWork(f), `${kind} fresh`).toBe(false);
      expect(hasWork(parseScene(JSON.parse(JSON.stringify(f))).scene), `${kind} fresh, reloaded`).toBe(false);
      expect(hasWork(newProject('cm', kind)), `${kind} New`).toBe(false);
    }
    expect(hasWork(emptyScene())).toBe(false);
    expect(hasWork(parseScene(JSON.parse(JSON.stringify(freshScene()))).scene)).toBe(false);
  });
  it('the project name and the camera are not work', () => {
    const s = freshScene(); s.name = 'My own name'; s.tanks[0].camera = { ...s.tanks[0].camera, az: 77, zoom: 0.5 };
    expect(hasWork(s)).toBe(false);
  });
  it('terrain, brush patches, gear and the other design choices count (the D9 sketch and more)', () => {
    const mk = (fn: (t: Scene['tanks'][number]) => void): Scene => { const s = freshScene(); fn(s.tanks[0]); return s; };
    const cases: [string, Scene][] = [
      ['brush patch', mk(t => { t.patches = [{ id: 1, brush: 'moss' as never, seed: 1, size: 100, density: 0.5, path: [10, 10, 40, 40] }]; })],
      ['sculpted terrain', mk(t => { t.terrain = { ...t.terrain, on: true, rows: 3, h: new Array(t.terrain.cols * 3).fill(40) }; })],
      ['substrate', mk(t => { t.substrate = { ...t.substrate, type: 'soil' }; })],
      ['gear row', mk(t => { t.tech = { ...t.tech!, rows: { ...t.tech!.rows, filter: 'hob' } }; })],
      ['lighting', mk(t => { t.light = { ...t.light, watts: 30 }; })],
      ['lid', mk(t => { t.lid = 'hood'; })],
      ['background picture', mk(t => { t.render = { ...t.render, bgImages: [{ img: 'x', fit: 'fill', sides: ['back'], scale: 1 }] }; })],
      ['tap nitrate', mk(t => { t.water = { ...t.water, tapNitrate: 10 }; })],
    ];
    for (const [name, s] of cases) expect(hasWork(s), name).toBe(true);
  });
  it('the water type is the baseline: a salt tank with nothing else is not work, but is work against fresh', () => {
    const salt = freshScene(); applyKind(salt.tanks[0], 'saltwater');
    expect(hasWork(salt)).toBe(false);
    const fakeSalt = freshScene(); fakeSalt.tanks[0].water = { ...fakeSalt.tanks[0].water, salt: true };   // salt set without the kind: still the same design as the kind-less fresh one
    expect(hasWork(fakeSalt)).toBe(false);
  });
  it('a second tank, a catalogue product and a resized tank still count', () => {
    const two = freshScene(); two.tanks.push(structuredClone(two.tanks[0]));
    expect(hasWork(two)).toBe(true);
    const r = freshScene(); r.tanks[0].tank = { ...r.tanks[0].tank, L: r.tanks[0].tank.L * 2 };
    expect(hasWork(r)).toBe(true);
  });
  it('atStake: a tank of terrain and gear alone now asks before New replaces it', () => {
    const s = freshScene(); s.tanks[0].terrain = { ...s.tanks[0].terrain, on: true, rows: 3, h: new Array(s.tanks[0].terrain.cols * 3).fill(40) };
    expect(atStake(s, null)).toBe(true);
    expect(atStake(s, JSON.stringify(s))).toBe(false);   // already saved as it stands
  });
});

describe('EV1 is unchanged: nearEmpty is a different predicate', () => {
  it('a default box with one fish and no scape is still near empty for the Start sheet', () => {
    const s = freshScene(); s.tanks[0].fish.push({ id: 1, species: 'neon', x: 1, y: 1, depth: 1, yaw: 0, pitch: 0, roll: 0, bend: 0 });
    expect(nearEmpty(s)).toBe(true);
    expect(hasWork(s)).toBe(true);   // ... though it is still work to lose
    s.tanks[0].fish.push({ ...s.tanks[0].fish[0], id: 2 });
    expect(nearEmpty(s)).toBe(false);
  });
});
