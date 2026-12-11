// QA21 block 2 (ChatGPT review of PR #3): a card's own load can beat the parent's bulk load. The card must read readiness and the look from the species as it is now.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const gates = new Map<string, { resolve: () => void; reject: (e: Error) => void }[]>();
const release = (a: string) => gates.get(a)!.forEach(g => g.resolve());
const fail = (a: string, e: Error) => gates.get(a)!.forEach(g => g.reject(e));
vi.mock('../src/art/photofish', () => ({
  loadPhotoFish: (only?: ReadonlySet<string>) => Promise.all([...(only ?? [])].map(a => new Promise<void>((resolve, reject) => { gates.set(a, [...(gates.get(a) ?? []), { resolve, reject }]); }).then(() => a))).then(l => new Set(l)),
}));

const mods = async () => ({ lf: await import('../src/art/liveFish'), sp: await import('../src/data/species') });
const art = async (id: string) => (await mods()).sp.getSpecies((await import('../src/data/fishLive.json')).default.live[id as 'neon'].look)!.art;
const tick = () => new Promise(r => setTimeout(r, 0));

describe('FishArt snapshot under mixed-speed loads', () => {
  beforeEach(() => { vi.resetModules(); gates.clear(); });

  it('a card whose own load wins the race uses the swapped look, not the stale prop, while the other waits', async () => {
    const { lf, sp } = await mods();
    const bulk = lf.ensureLive(['chili', 'neon']);   // the parent's batch, held by the slower fish
    await tick();
    const own = lf.ensureLive(['neon']);              // the card's own request finishes first
    await tick();
    release(await art('neon')); await own;
    const stale = 'neon';                              // what the parent passed down before it re-rendered
    const s = lf.cardSnapshot('neon', stale);
    expect(s.wait).toBe(false);
    expect(s.look).toBe(sp.getSpecies('neon')!.look);
    expect(s.look).not.toBe(stale);                    // never the old baked still
    expect(lf.cardSnapshot('chili', 'chili').wait).toBe(true);   // the slower fish still shows the placeholder
    release(await art('chili')); await bulk;
    expect(lf.cardSnapshot('chili', 'chili').look).not.toBe('chili');
  });

  it('a failed load stops the wait and keeps the old look (no placeholder forever)', async () => {
    const { lf } = await mods();
    const p = lf.ensureLive(['chili']); await tick();
    expect(lf.cardSnapshot('chili', 'chili').wait).toBe(true);
    fail(await art('chili'), new Error('net'));
    await expect(p).rejects.toThrow('net');
    expect(lf.cardSnapshot('chili', 'chili')).toEqual({ wait: false, look: 'chili' });
  });

  it('a remount after the swap reads the new look straight away', async () => {
    const { lf } = await mods();
    const p = lf.ensureLive(['dwarfpencil']); await tick();
    release(await art('dwarfpencil')); await p;
    const first = lf.cardSnapshot('dwarfpencil', 'dwarfpencil'), again = lf.cardSnapshot('dwarfpencil', 'dwarfpencil');
    expect(first.wait).toBe(false); expect(first.look).not.toBe('dwarfpencil'); expect(again).toEqual(first);
  });

  it('an explicit art override (GloFish form row) keeps its own look and never waits', async () => {
    const { lf } = await mods();
    expect(lf.cardSnapshot('neon', 'neon~glo', 'neon~f:glo-green:')).toEqual({ wait: false, look: 'neon~glo' });
  });
});
