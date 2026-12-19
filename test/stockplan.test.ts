import { describe, expect, it } from 'vitest';
import { CARE } from '../src/data/care';
import { SPECIES } from '../src/data/species';
import { spaceFit } from '../src/scene/space';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { fitIn } from '../src/scene/tankfit';
import { animalsOf, bump, conflictOf, forkOptions, maxOf, minOf, notesOf, overWarn, planFor, rankTankmates, startPick, totalOf } from '../src/ui/stockPlanLogic';

describe('stocking screen logic (lane P5, 2026-10-20)', () => {
  it('a species starts at its recommended minimum; a sexed one at a whole multiple of its ratio', () => {
    for (const s of SPECIES) {
      const p = startPick(s.id);
      expect(totalOf(p), s.id).toBeGreaterThanOrEqual(Math.min(minOf(s.id), maxOf(s.id)));
      const r = CARE[s.id]?.sexed?.ratio;
      if (r && r[0] && r[1]) expect((p.f ?? 0) * r[0], `${s.id} ratio`).toBe(p.n * r[1]);
    }
    expect(startPick('adf').n).toBe(3); // African dwarf frog: 3 is the minimum the data calls doable (R142: was 2)
  });
  it('+ and - respect zero and the most a tank takes, per sex', () => {
    expect(bump({ id: 'betta', n: 1 }, 'n', 1).n).toBe(2); // never blocked, only warned
    expect(overWarn({ id: 'betta', n: 2 })).toMatch(/one to a tank/); expect(overWarn({ id: 'oscar', n: 2 })).toMatch(/one to a tank/); expect(overWarn({ id: 'mandarin', n: 3 })).toMatch(/may fight/);
    // lane CW (Nathan 2026-10-22): room is the stocking percent's job, so schools and harem cichlids carry no count warning
    for (const id of ['tigerbarb', 'neon', 'cardinal', 'danio', 'guppy', 'yellowlab', 'angel', 'goldfish']) expect(overWarn({ id, n: 500 }), id).toBeUndefined();
    expect(notesOf({ id: 'neon', n: 30 }).line).not.toMatch(/most/); expect(overWarn({ id: 'oscar', n: 1 })).toBeUndefined();
    expect(bump({ id: 'neon', n: 6 }, 'n', -1).n).toBe(5);
    expect(bump({ id: 'neon', n: 0 }, 'n', -1).n).toBe(0);
    const g = startPick('guppy');
    expect(bump(g, 'f', 1).f).toBe((g.f ?? 0) + 1);
    expect(totalOf(bump({ id: 'guppy', n: 1, f: maxOf('guppy') - 1 }, 'n', 1))).toBe(maxOf('guppy') + 1);
  });
  it('band lines follow the count, habitat notes carry depth and flow', () => {
    expect(notesOf({ id: 'adf', n: 1 }).band).toBe('avoid');
    expect(notesOf({ id: 'adf', n: 2 }).band).toBe('avoid'); expect(notesOf({ id: 'adf', n: 3 }).band).toBe('ok'); // R142: ok 2 -> 3
    expect(notesOf({ id: 'adf', n: 7 }).band).toBe('great');
    const h = notesOf({ id: 'adf', n: 2 }).habitat.join(' | ');
    expect(h).toMatch(/45 cm deep at most \(Modest Fish: no deeper than 2 ft/); // the 450 mm limit, the sourced 24 in beside it (Nathan 2026-10-22) expect(h).toMatch(/flow/);
    expect(notesOf({ id: 'guppy', n: 1, f: 0 }).ratio).toMatch(/female/);
  });
  it('tankmates: compatible first, never an animal that eats or is eaten, salt stays with salt', () => {
    const list = rankTankmates([{ id: 'adf', n: 2 }], planFor([{ id: 'adf', n: 2 }]).need!.tank);
    const ok = list.filter(m => m.ok), bad = list.filter(m => !m.ok);
    expect(ok.length).toBeGreaterThan(3);
    expect(list.findIndex(m => !m.ok)).toBe(ok.length); // all the suitable ones come before the first unsuitable one
    expect(bad.find(m => m.sp.id === 'axolotl')?.why).toMatch(/eat/);
    expect(bad.find(m => m.sp.salt)?.why).toMatch(/Salt water/); // salt animals are listed too, greyed out
    const two = rankTankmates([{ id: 'adf', n: 2 }, { id: 'oscar', n: 1 }]); // every occupant gates, not just the first
    expect(two.find(m => m.sp.id === 'neon')?.ok).toBe(false);
    expect(rankTankmates([])).toEqual([]);
    const fit = list.filter(m => m.fits), big = list.filter(m => m.ok && !m.fits);
    expect(list.slice(0, fit.length).every(m => m.fits)).toBe(true); // runs: fits the tank, then compatible-but-bigger, then unsuitable
    expect(big.every(m => !!m.bigger)).toBe(true);
    for (let i = 1; i < fit.length; i++) expect(fit[i - 1].score).toBeGreaterThanOrEqual(fit[i].score);
    for (let i = 1; i < big.length; i++) expect(big[i - 1].score).toBeGreaterThanOrEqual(big[i].score);
    // on the smallest tank that holds the picks, some compatible animals must need more room
    expect(big.length).toBeGreaterThan(0);
    expect(conflictOf([{ id: 'adf', n: 2 }, { id: 'banggai', n: 2 }], 'banggai')).toMatch(/Salt water/);
    expect(conflictOf([{ id: 'adf', n: 2 }], 'adf')).toBeUndefined();
  });
  it('the plan steps up with the count and names the tank', () => {
    const small = planFor([{ id: 'neon', n: 6 }]), big = planFor([{ id: 'neon', n: 40 }]);
    expect(small.tank).toBeUndefined(); // no tank until the user picks one
    expect(small.need && big.need).toBeTruthy();
    expect(big.need!.litres).toBeGreaterThan(small.need!.litres);
    // every size is listed smallest first; the ones below the need are out, and the need and bigger (to a point) are in
    const lit = small.options.map(o => o.litres); expect([...lit].sort((a, b) => a - b)).toEqual(lit);
    const firstOk = small.options.findIndex(o => !o.fails.length);
    expect(firstOk).toBeGreaterThan(0); expect(small.options[firstOk].tank.id).toBe(small.need!.tank.id);
    expect(small.options.slice(0, firstOk).every(o => o.fails.length > 0)).toBe(true);
    expect(small.options.slice(firstOk).filter(o => !o.fails.length).length).toBeGreaterThan(3);
    // the chosen tank holds as animals are added: it is never swapped, only flagged when it gets too small
    const pick = small.need!.tank.id;
    expect(planFor([{ id: 'neon', n: 6 }], pick).tank!.id).toBe(pick);
    expect(planFor([{ id: 'neon', n: 6 }], pick).problem).toBeUndefined();
    const crowded = planFor([{ id: 'neon', n: 40 }], pick);
    expect(crowded.tank!.id).toBe(pick); expect(crowded.problem).toMatch(/pick a bigger|take fewer/);
    expect(small.options[0].minPct).toBeGreaterThan(0);
    expect(planFor([]).tank).toBeUndefined(); expect(planFor([]).options).toEqual([]);
  });
  it('a stocking no filter can carry is worded as such', () => {
    const p = planFor([{ id: 'goldfish', n: 99 }]);
    expect(p.problem).toBeTruthy();
  });
  it('fork options: make room lists sizes with cost, keep-my-space stays inside the space and swaps fit it', () => {
    const animals = animalsOf([{ id: 'neon', n: 6 }, { id: 'cardinal', n: 6 }]);
    const limit = { w: 520, d: 300 };
    const f = forkOptions(animals, limit);
    expect(f.room.length).toBeGreaterThan(0);
    expect(f.room.every(r => r.costUsd && r.costUsd > 0)).toBe(true);
    expect(f.inSpace && spaceFit(tankFromModel(f.inSpace.tank), limit).fits).toBe(true);
    expect(f.fitsAsIs).toBe(false);
    expect(f.swaps.length).toBeGreaterThan(0);
    for (const s of f.swaps) { expect(s.shared.length).toBeGreaterThan(0); expect(spaceFit(tankFromModel(s.tank), limit).fits).toBe(true); expect(['neon', 'cardinal']).not.toContain(s.to.id); }
    // plenty of room: the animals fit as they are and no swap is needed
    const roomy = forkOptions(animalsOf([{ id: 'neon', n: 6 }]), { w: 2000, d: 800 });
    expect(roomy.fitsAsIs).toBe(true); expect(roomy.swaps).toEqual([]);
  });
  it('the oscar tank sizes: more oscars never need a smaller tank, 5 need a bigger one than 1; only holding sizes are open', () => {
    const one = planFor([{ id: 'oscar', n: 1 }]), three = planFor([{ id: 'oscar', n: 3 }]), five = planFor([{ id: 'oscar', n: 5 }]);
    expect(three.need!.litres).toBeGreaterThanOrEqual(one.need!.litres);
    expect(five.need!.litres).toBeGreaterThanOrEqual(one.need!.litres); // lane HC: with the oscar's height credit 5 oscars read 73 % of the smallest catalogue size that fits one (21 %)
    expect(five.options.find(o => !o.fails.length)!.spacePct).toBeGreaterThan(one.options.find(o => !o.fails.length)!.spacePct);
    for (const p of [one, three, five]) for (const o of p.options.filter(o => !o.fails.length)) expect(o.spacePct).toBeLessThanOrEqual(100);
  });
});

describe('S207 (2026-10-22): tankmates and swaps are judged in the chosen tank itself, not by litres', () => {
  it('a honey gourami does not fit a 6 gal cube holding 10 cherry shrimp (too short for its red line) although the 5 gal that holds both is smaller', () => {
    const picks = [{ id: 'cherryshrimp', n: 10 }];
    const cube = rankTankmates(picks, getTankModel('g6c')!).find(m => m.sp.id === 'honeygourami')!;
    expect(cube.ok).toBe(true); expect(cube.fits).toBe(false); expect(cube.bigger?.id).toBe('g5'); // the smallest tank that holds them, whatever its litres
    const five = rankTankmates(picks, getTankModel('g5')!).find(m => m.sp.id === 'honeygourami')!;
    expect(five.fits).toBe(true); expect(five.bigger).toBeUndefined();
    // every mate marked as fitting really holds in the chosen tank, and the fits come first
    const list = rankTankmates(picks, getTankModel('g8c')!);
    for (const m of list.filter(m => m.fits)) expect(fitIn([...animalsOf(picks), { species: m.sp.id, n: m.n }], 'g8c')?.fails).toEqual([]);
    expect(list.findIndex(m => !m.fits)).toBe(list.filter(m => m.fits).length);
  });
  it('the fork card: "fits as it is" and every swap hold in the in-space tank itself', () => {
    const animals = [{ species: 'honeygourami', n: 1 }], limit = { w: 330, d: 330 }; // room for a 6 gal cube, not for the 5 gal (16 in) the gourami needs
    const f = forkOptions(animals, limit);
    expect(f.inSpace?.tank.id).toBe('g6c');
    expect(f.fitsAsIs).toBe(false); // the litre shortcut said yes: 5 gal (19 L) under the cube (24 L)
    expect(f.swaps.length).toBeGreaterThan(0);
    for (const s of f.swaps) expect(fitIn([{ species: s.to.id, n: s.n }], s.tank)?.fails).toEqual([]);
  });
});

describe('the tank list sizes females at their own length (2026-10-22)', () => {
  it('1 male + 4 female mollies read fuller than 5 at the male length, as the tile does; unsexed picks are unchanged', () => {
    const picks = [{ id: 'molly', n: 1, f: 4 }];
    expect(animalsOf(picks)).toEqual([{ species: 'molly', n: 5, f: 4 }]);
    expect(animalsOf([{ id: 'neon', n: 6 }])).toEqual([{ species: 'neon', n: 6 }]);
    const sexed = fitIn(animalsOf(picks), 'g8c')!.spacePct, flat = fitIn([{ species: 'molly', n: 5 }], 'g8c')!.spacePct;
    expect(sexed / flat).toBeGreaterThan(1.08); expect(sexed / flat).toBeLessThan(1.2);
  });
});
