// QA21 (R352): an approved build-B fish never shows its old model on a picker card. Until its art is in, livePending(id) is true and FishArt draws a placeholder.
import { describe, expect, it } from 'vitest';
import fishLive from '../src/data/fishLive.json';
import { livePending, ensureLive } from '../src/art/liveFish';
import { getSpecies } from '../src/data/species';

const LIVE = fishLive.live as Record<string, { look: string }>;
const swappable = Object.keys(LIVE).filter(id => LIVE[id].look !== id);

describe('picker card art for approved build-B fish', () => {
  it('waits (placeholder, not the old still) for every live species before its art loads', () => {
    expect(swappable.length).toBeGreaterThan(50);
    for (const id of swappable) expect(livePending(id), id).toBe(true);
    for (const id of ['chili', 'clownkilli', 'dwarfpencil']) expect(livePending(id), id).toBe(true);
  });
  it('never waits for a species outside fishLive.json or one that names itself', () => {
    expect(livePending('no-such-fish')).toBe(false);
    for (const id of Object.keys(LIVE).filter(i => LIVE[i].look === i)) expect(livePending(id)).toBe(false);
  });
  it('a pending species still carries its old look (why the card needed the guard)', () => {
    for (const id of ['chili', 'dwarfpencil']) expect(getSpecies(id)!.look).toBe(id);
  });
  it('stops waiting once ensureLive has finished with the species, loaded or not', async () => {
    await ensureLive(['chili']).catch(() => { /* node: no images */ });
    expect(livePending('chili')).toBe(false);
  });
});
