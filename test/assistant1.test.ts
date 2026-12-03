// AI1: the assistant's command boundary (src/assistant). Fixture-driven; no LLM, no network, no DOM.
import { describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { standsFor } from '../src/data/stands';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { parseBatch } from '../src/assistant/commands';
import { runCommands } from '../src/assistant/execute';

const storeOf = () => new Store(freshScene());
const batch = (s: Store, actions: unknown[], extra: object = {}) => ({ schemaVersion: 1, expectedRevision: s.rev, actions, ...extra });
const standFor40 = () => standsFor(tankFromModel(getTankModel('g40b')!))[0]?.id;
const design = (s: Store) => JSON.stringify(s.scene);

describe('AI1 command boundary', () => {
  it('the catalog has a real 40 gal breeder preset and a stand made for it', () => {
    expect(getTankModel('g40b')?.name).toBe('40 gal breeder');
    expect(standFor40()).toBeTruthy();
  });

  it('schema validation refuses malformed, unknown and oversize input', () => {
    const ok = { schemaVersion: 1, expectedRevision: 0, actions: [{ type: 'open_menu', section: 'tank', group: 'sits' }] };
    expect(parseBatch(ok).ok).toBe(true);
    const bad: unknown[] = [null, [], { ...ok, schemaVersion: 2 }, { ...ok, expectedRevision: -1 }, { ...ok, extra: 1 }, { ...ok, actions: [] },
      { ...ok, actions: Array(9).fill(ok.actions[0]) }, { ...ok, actions: [{ type: 'run_js', code: 'x' }] },
      { ...ok, actions: [{ type: 'open_menu', section: 'secrets' }] }, { ...ok, actions: [{ type: 'open_menu', section: 'plants', group: 'sits' }] },
      { ...ok, actions: [{ type: 'set_tank_preset', presetId: '../etc', }] }, { ...ok, actions: [{ type: 'set_stand', standId: 'a', patch: {} }] }];
    for (const b of bad) expect(parseBatch(b).ok, JSON.stringify(b)).toBe(false);
  });

  it('unknown catalog ids are rejected with no mutation', () => {
    const s = storeOf(), before = design(s), rev = s.rev, mark = s.mark;
    for (const a of [{ type: 'set_tank_preset', presetId: 'g9999' }, { type: 'set_stand', standId: 'no-such-stand' }]) {
      const r = runCommands(s, batch(s, [a]));
      expect(r.ok).toBe(false); expect(r.status).toBe('rejected');
    }
    expect(design(s)).toBe(before); expect(s.rev).toBe(rev); expect(s.mark).toBe(mark);
  });

  it('a compound batch with one bad action applies nothing (no partial state)', () => {
    const s = storeOf(), before = design(s);
    const r = runCommands(s, batch(s, [{ type: 'set_tank_preset', presetId: 'g40b' }, { type: 'set_stand', standId: 'no-such-stand' }]));
    expect(r.ok).toBe(false); expect(r.actions.map(a => a.status)).toEqual(['skipped', 'rejected']);
    expect(design(s)).toBe(before);
  });

  it('stale revision is rejected and a manual edit made meanwhile is kept', () => {
    const s = storeOf(), asked = s.rev;
    s.edit(t => { t.substrate.show = !t.substrate.show; });        // the person edits while the request is in flight
    const manual = design(s);
    const r = runCommands(s, { schemaVersion: 1, expectedRevision: asked, actions: [{ type: 'set_tank_preset', presetId: 'g40b' }] });
    expect(r.reason).toBe('stale_revision'); expect(design(s)).toBe(manual);
  });

  it('tank + stand + open stand menu: applies, reads back, one undo step, menu only after success', () => {
    const s = storeOf(), before = design(s), mark = s.mark, id = standFor40()!, opened: string[] = [];
    const r = runCommands(s, batch(s, [{ type: 'set_tank_preset', presetId: 'g40b' }, { type: 'set_stand', standId: id }, { type: 'open_menu', section: 'tank', group: 'sits' }]),
      (sec, g) => opened.push(`${sec}/${g}`));
    expect(r.ok).toBe(true); expect(r.undoSteps).toBe(1); expect(s.mark).toBe(mark + 1);
    expect(r.observed).toEqual({ presetId: 'g40b', standId: id, standShown: true });
    expect(opened).toEqual(['tank/sits']);
    expect(r.revisionAfter).toBeGreaterThan(r.revisionBefore);
    s.undo();                                                       // ONE undo reverts the whole batch
    expect(design(s)).toBe(before);
  });

  it('a refused edit never opens a menu', () => {
    const s = storeOf(), opened: string[] = [];
    runCommands(s, batch(s, [{ type: 'set_stand', standId: 'no-such-stand' }, { type: 'open_menu', section: 'tank', group: 'sits' }]), (a) => opened.push(a));
    expect(opened).toEqual([]);
  });

  it('result is truthful without a menu host, and a duplicate requestId does not apply twice', () => {
    const s = storeOf(), b = batch(s, [{ type: 'set_tank_preset', presetId: 'g40b' }, { type: 'open_menu', section: 'tank' }], { requestId: 'r1' });
    const r = runCommands(s, b);
    expect(r.ok).toBe(false); expect(r.actions[1]).toMatchObject({ status: 'skipped', reason: 'no_menu_host' });
    expect(r.actions[0].status).toBe('applied');
    const mark = s.mark, again = runCommands(s, b);
    expect(again.status).toBe('duplicate'); expect(s.mark).toBe(mark);
  });

  it('resizing a design that has animals needs confirmation', () => {
    const s = storeOf();
    s.edit(t => { t.fish.push({ id: 1, species: 'ember', x: 100, y: 100, depth: 100 } as never); });
    const before = design(s);
    const r = runCommands(s, batch(s, [{ type: 'set_tank_preset', presetId: 'g40b' }]));
    expect(r.reason).toBe('needs_confirmation'); expect(design(s)).toBe(before);
  });

  it('Discovery open (frozen design) refuses edits', () => {
    const s = storeOf(); s.frozen = true; const before = design(s);
    expect(runCommands(s, batch(s, [{ type: 'set_tank_preset', presetId: 'g40b' }])).reason).toBe('discovery_open');
    expect(design(s)).toBe(before);
  });
});
