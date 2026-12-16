// R386 Stage B2: the blocker diagnostic. After a "no design" result, which single kept group, when released, gives a design? A search result, not proof; it applies nothing.
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { IN } from '../src/scene/physics';
import { emptyBrief } from '../src/ui/setupBrief';
import { clearPairCache } from '../src/scene/pairGen';
import { lockObject, lockRoster, locksOf } from '../src/scene/locks';
import { setKeepTreeOn } from '../src/scene/keepFlag';
import { searchBlockers, blockerText, type BlockerGroup } from '../src/scene/candidates';
import { createInline, blockerGroups } from '../src/ui/discover/logic';
import type { Fish, TankSetup } from '../src/scene/types';

const G = (id: string, name = id): BlockerGroup => ({ id, name, targets: [id] });
const noPause = () => Promise.resolve();

describe('searchBlockers (pure)', () => {
  it('one feasible release: only that group is found, every group was tried', async () => {
    const o = await searchBlockers([G('a'), G('b'), G('c')], g => g.id === 'b', { pause: noPause });
    expect(o).toMatchObject({ status: 'found', found: ['b'], tried: 3 });
  });
  it('two groups that are each feasible are both found, in the order tried', async () => {
    const o = await searchBlockers([G('tank'), G('x'), G('oscar')], g => g.id !== 'x', { pause: noPause });
    expect(o.found).toEqual(['tank', 'oscar']);
  });
  it('two needed together: no single release gives a design, and the answer says so (no subset search)', async () => {
    let calls = 0;
    const o = await searchBlockers([G('a'), G('b')], () => { calls++; return false; }, { pause: noPause });
    expect(o).toMatchObject({ status: 'none', found: [], tried: 2 }); expect(calls).toBe(2);   // one run per group, never a pair
    expect(blockerText(o, [])).toMatch(/No single release gave a design.*Two or more kept items/);
  });
  it('out of time: stops, says it is not an answer, and keeps what it already found', async () => {
    let now = 0; const seen: string[] = [];
    const o = await searchBlockers([G('a'), G('b'), G('c')], g => { seen.push(g.id); now += 500; return g.id === 'a'; }, { budgetMs: 800, clock: () => now, pause: noPause });
    expect(seen).toEqual(['a', 'b']);   // 'c' never starts: the shared budget is spent
    expect(o.status).toBe('timeout'); expect(o.found).toEqual(['a']);
    expect(blockerText(o, ['A'])).toMatch(/A design was found when A was released.*not proof.*Stopped looking early/);
    expect(blockerText({ ...o, found: [] }, [])).toMatch(/^Stopped looking after 1 second; this is not an answer\. Open Keep to release something, or try again\.$/);
  });
  it('the budget is shared: each run is offered an even share of what is left (a spent run leaves more for the rest), and a run that throws finds nothing', async () => {
    const shares: number[] = [];
    const o = await searchBlockers([G('a'), G('b'), G('c'), G('d')], (g, ms) => { shares.push(ms); if (g.id === 'a') throw new Error('x'); return g.id === 'd'; }, { budgetMs: 800, clock: () => 0, pause: noPause });
    expect(shares.map(Math.round)).toEqual([200, 267, 400, 800]); expect(o.found).toEqual(['d']);
  });
  it('wording of a found result lists each group, once', () => {
    expect(blockerText({ status: 'found', found: ['t', 'h'], tried: 2, ms: 10 }, ['the tank', 'Honey gourami'])).toBe('A design was found when the tank was released, and another when Honey gourami was released. This is a search result, not proof: other kept items may also matter.');
    expect(blockerText({ status: 'found', found: ['1', '2', '3'], tried: 3, ms: 10 }, ['A', 'B', 'C'])).toMatch(/when A was released, another when B was released, and another when C was released\./);
  });
});

// ---- the Discover controller, on the DQ12 scene: a kept 20 gal tank plus a kept Oscar
function project(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.tank = { ...t.tank, L: 24 * IN, D: 12 * IN, H: 16 * IN };
  t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass';
  t.layout = { ...t.layout, id: 'nature' }; regenerate(t, 'all', 1);
  const f = structuredClone(t.fish[0]) as Fish; f.species = 'oscar'; f.uid = 'f-oscar'; t.fish = [f]; lockRoster(t, 'oscar', 'exact', 1);
  return ensureUids(t);
}
function mk(edit?: (t: TankSetup) => void) {
  clearPairCache();
  const t = project(); edit?.(t);
  const s = new Store({ ...defaultScene(), tanks: [t] });
  s.update(x => { x.tanks[0].water.level = 0.85; });
  const c = createInline(s, { brief: () => emptyBrief(), show: () => {}, opts: { budgetMs: 30000, now: 1e12 } });
  return { s, c };
}
beforeEach(() => clearPairCache());
afterEach(() => setKeepTreeOn(null));

describe('blockerGroups', () => {
  it('one group per kept thing: the tank, the substrate, the kept hardscape and plants together, each kept species or animal', () => {
    const t = project(); t.items = []; lockObject(t, 'substrate');
    expect(blockerGroups(t, true).map(g => g.id)).toEqual(['tank', 'substrate', 'species:oscar']);
    expect(blockerGroups(t, false).map(g => g.id)).toEqual(['substrate', 'species:oscar']);
  });
  it('kept pieces are one group each by kind, with a plain name', () => {
    const t = project(); const st = t.items.find(i => i.kind !== 'plant' && i.kind !== 'artificial')!, pl = t.items.filter(i => i.kind === 'plant');
    if (st) lockObject(t, st.uid!); for (const p of pl.slice(0, 2)) lockObject(t, p.uid!);
    const g = blockerGroups(t, false);
    if (st) expect(g.find(x => x.id === 'hardscape')).toMatchObject({ name: 'the kept piece', targets: [st.uid] });
    if (pl.length >= 2) expect(g.find(x => x.id === 'plants')).toMatchObject({ name: 'the 2 kept plants' });
  });
});

describe('ctl.diagnose', () => {
  it('flag off: nothing (the old buttons stay the only help)', () => {
    const { c } = mk(); c.run('finish'); expect(c.diagnose(30000)).toBeUndefined();
  });
  it('flag on: a kept 20 gal tank plus a kept Oscar finds a release that gives a design, and applies nothing', async () => {
    setKeepTreeOn(true);
    const { s, c } = mk(); const r = c.run('finish'); expect(r.ok).toBe(false);
    const locks = JSON.stringify(s.tank.locks), tank0 = JSON.stringify(s.tank.tank), rev = s.rev;
    const out = await c.diagnose(30000)!;
    expect(out.status === 'found' || out.status === 'none').toBe(true);
    expect(out.status).toBe('found'); expect(out.offers.length).toBeGreaterThan(0);
    expect(out.text).toMatch(/A design was found when .* was released.*not proof/);
    for (const o of out.offers) expect(o.label).toMatch(/^Release /);
    expect(JSON.stringify(s.tank.locks)).toBe(locks); expect(JSON.stringify(s.tank.tank)).toBe(tank0); expect(s.rev).toBe(rev);   // a search result: nothing applied, no keep touched
  });
  it('an offered release is a real way out: applying it alone and re-running gives a design that keeps every OTHER keep', async () => {
    setKeepTreeOn(true);
    const { s, c } = mk(t => lockObject(t, 'substrate'));
    c.run('finish'); const out = await c.diagnose(30000)!;
    const o = out.offers.find(x => x.act === 'unlockTank') ?? out.offers.find(x => x.species === 'oscar'); expect(o).toBeTruthy();
    const r2 = c.relax(o!)!;
    // the substrate keep is never released by releasing something else
    expect(locksOf(s.tank).objects.some(x => x.target === 'substrate')).toBe(true);
    if (o!.act === 'unlockTank') expect(locksOf(s.tank).roster.some(x => x.species === 'oscar')).toBe(true);
    if (r2.ok) { expect(r2.preview.after.fish.some(f => f.species === 'oscar')).toBe(o!.species !== 'oscar'); expect(locksOf(r2.preview.after).objects.some(x => x.target === 'substrate')).toBe(true); }
  });
  it('nothing kept: nothing to diagnose', () => {
    setKeepTreeOn(true);
    const { s, c } = mk(t => { t.locks = undefined; });
    s.update(x => { x.tanks[0].locks = undefined; }); c.unlockTank(); c.run('finish');
    expect(c.diagnose(30000)).toBeUndefined();
  });
});
