import { afterEach, describe, expect, it, vi } from 'vitest';
import ids from '../src/data/aqadvisor.json';
import { aqAdvisorUrl, aqHealthOf, aqKey, aqQuery } from '../src/data/aqadvisor';
import { SPECIES } from '../src/data/species';
import { defaultScene } from '../src/scene/defaults';
import { footprint, normTank, volumeBetween } from '../src/scene/shape';
import type { Fish, TankSetup } from '../src/scene/types';
// @ts-expect-error plain-JS worker module, no types
import worker, { aqParams, checkHealth, parseStocking } from '../worker/aqadvisor-proxy.js';

const fish = (species: string, n: number): Fish[] =>
  Array.from({ length: n }, (_, i) => ({ id: i, species, x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 }));
const setup = (f: Fish[]): TankSetup => {
  const s = defaultScene().tanks[0];
  s.tank = { L: 609.6, H: 406.4, D: 304.8 }; // 24 x 16 x 12 in
  s.fish = f;
  return s;
};

describe('AqAdvisor request', () => {
  it('maps every species that lives in water, and only those; stand-ins only for the ones AqAdvisor lacks', () => {
    const map = ids as Record<string, { standIn?: boolean }>;
    // Nathan 2026-11-19: AqAdvisor is treated as if it does not exist; species added from RX2 on (research/species-onboarding.md) get no row at all
    const NO_AQ = ['bta', 'powderbluetang', 'nasotang', 'snowflakemoray', 'copperband', 'flamehawk', 'domino', 'endler', 'convict', 'peacockgudgeon', 'rainbowshark', 'redtailshark', 'tailspotblenny', 'yellowtailblue', 'pajamacardinal', 'orchiddottyback', 'lawnmowerblenny', 'flameangel', 'foxface', 'koletang', 'bichir', 'clownknife', 'bambooshark', 'congotetra', 'denison', 'frontosa', 'jackdempsey', 'paradisefish', 'greenspotpuffer', 'bumblebeegoby', 'scarletbadis', 'serpae', 'silverdollar', 'agassizii', 'blackneon', 'bleedingheart', 'dwarfchainloach', 'bluedamsel', 'boxfish', 'elephantnose', 'bicolorblenny', 'arowana'];
    for (const sp of SPECIES) expect(sp.id in map, sp.id).toBe(sp.habitat !== 'land' && !NO_AQ.includes(sp.id)); // marine ones: AqAdvisorMarine.php ids, kept for when it gives a % again
    for (const sp of SPECIES.filter(s => !NO_AQ.includes(s.id))) expect(!!(map[sp.id] as { salt?: boolean } | undefined)?.salt, sp.id).toBe(!!sp.salt && sp.habitat !== 'land');
    expect(Object.keys(map).filter(k => map[k].standIn).sort()).toEqual(['asellus', 'axolotl', 'cajundwarf', 'cleanershrimp', 'clownkilli', 'clownpleco', 'cpo', 'croakinggourami', 'dwarfrasbora', 'electricblueacara', 'exclamation', 'falsejulii', 'firemouth', 'firenewt', 'firetoad', 'glasscatfish', 'glowlight', 'greenneon', 'hermit', 'hillstream', 'merah', 'neonrainbow', 'pleco', 'redclaw', 'rswcrayfish', 'saltpepper', 'syno', 'thaicrab', 'threespot', 'turbo', 'yoyoloach']);
  });

  it('counts per species in a stable order, tank in inches', () => {
    const q = aqQuery(setup([...fish('cardinal', 10), ...fish('bronzecory', 6)]))!;
    expect(q.sel).toBe('200909300034:6::,200909300039:10::');
    expect([q.l, q.d, q.h]).toEqual([24, 12, 16]);
    expect(q.counted).toBe(16);
    expect(aqKey(q)).toBe(aqKey(aqQuery(setup([...fish('bronzecory', 6), ...fish('cardinal', 10)]))!));
    expect(aqAdvisorUrl(q)).toContain('AlreadySelected=200909300034%3A6%3A%3A%2C200909300039%3A10%3A%3A');
  });

  it('dwarf frogs go as AqAdvisor’s own African Dwarf Frog, not a stand-in (Nathan 2026-10-15)', () => {
    const q = aqQuery(setup([...fish('pandacory', 6), ...fish('adf', 3)]))!;
    expect(q.sel).toBe('200910181719:3::,200909300155:6::');
    expect(q.standIns).toEqual([]);
  });

  it('a marine animal in a fresh tank is not counted (its id belongs to the saltwater calculator)', () => {
    const q = aqQuery(setup([...fish('neon', 8), ...fish('ocellaris', 2)]))!;
    expect(q.counted).toBe(8);
    expect(q.sel).not.toContain('201003260004');
    expect(q.skipped.map(k => k.count)).toEqual([2]);
  });

  it('stand-ins are counted, land animals skipped; nothing to ask for a dry tank or land animals only', () => {
    const q = aqQuery(setup([...fish('neon', 8), ...fish('axolotl', 1), ...fish('dartfrog', 2)]))!;
    expect(q.counted).toBe(9);
    expect(q.standIns).toEqual([{ name: 'Axolotl', as: 'Dojo Loach', count: 1 }]);
    expect(q.skipped.map(k => k.count)).toEqual([2]);
    expect(aqQuery(setup(fish('dartfrog', 2)))).toBeNull();
    const dry = setup(fish('neon', 8)); dry.water.on = false;
    expect(aqQuery(dry)).toBeNull();
  });

  it('odd shapes: the box keeps the bottom area', () => {
    const s = setup(fish('neon', 8));
    for (const tank of [{ L: 508, H: 406.4, D: 508, shape: 'round' as const }, { L: 914.4, H: 508, D: 406.4, shape: 'bow' as const, bowMin: 254 },
      { L: 609.6, H: 508, D: 609.6, shape: 'poly' as const, sides: 6 }]) {
      s.tank = tank;
      const q = aqQuery(s)!;
      expect(q.l * q.d, tank.shape).toBeCloseTo(footprint(tank).area / 25.4 ** 2, -1);
      expect(q.h).toBeCloseTo(tank.H / 25.4, 1);
    }
    s.tank = { L: 508, H: 406.4, D: 508, shape: 'round' };
    expect(aqQuery(s)!.d).toBeCloseTo(20 * Math.PI / 4, 1); // 20" round: 314 in² floor = 20 x 15.7"
  });

  it('a bowl: area halfway between its widest circle and its circle at the substrate line, volume kept', () => {
    const s = setup(fish('neon', 8));
    s.substrate = { ...s.substrate, show: false }; s.layout = { id: 'none', seed: 1 }; s.terrain = { ...s.terrain, on: false };
    s.tank = normTank({ L: 400, H: 1, D: 1, shape: 'bowl', bowlFloor: 240, bowlTop: 320 }); // R 200, floor r 120, H 280
    const q = aqQuery(s)!, A = Math.PI * (200 ** 2 + 120 ** 2) / 2 / 25.4 ** 2; // bare floor: substrate line = the floor
    expect(q.l * q.d / A).toBeCloseTo(1, 1); // l and d are rounded to 0.1 in
    expect(q.l * q.d * q.h / (volumeBetween(s.tank, 0, 280) / 25.4 ** 3)).toBeCloseTo(1, 1);
  });
});

describe('AqAdvisor proxy', () => {
  it('reads the stocking level from the results page', () => {
    expect(parseStocking('filtration capacity is 897% . Your aquarium stocking level is <b>66%</b> .')).toBe(66);
    expect(parseStocking('Your aquarium stocking level is 244% . Your tank is seriously overstocked.')).toBe(244);
    expect(parseStocking('<html>no species selected</html>')).toBeNull();
  });

  it('forwards only well-formed stocking requests', () => {
    const ok = new URLSearchParams({ sel: '200909300039:10::,200909300034:6::', l: '24', d: '12', h: '16' });
    expect(aqParams(ok)?.get('AlreadySelected')).toBe('200909300039:10::,200909300034:6::');
    for (const bad of [{ sel: 'x' }, { sel: '200909300039:10::&evil=1' }, { l: '0' }, { h: '9999' }] as Record<string, string>[])
      expect(aqParams(new URLSearchParams({ ...Object.fromEntries(ok), ...bad }))).toBeNull();
  });

  describe('breaker', () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
    const env = () => {
      const kv = new Map<string, string>();
      return { kv, AQ_CACHE: { get: async (k: string) => kv.get(k) ?? null, put: async (k: string, v: string) => { kv.set(k, v); } },
        AQ_GATE: { limit: async () => ({ success: true }) } };
    };
    const ctx = { waitUntil: (p: Promise<unknown>) => p };
    const ask = (e: ReturnType<typeof env>, h = '16') =>
      worker.fetch(new Request(`https://x/stocking?sel=200909300039:10::&l=24&d=12&h=${h}`), e, ctx) as Promise<Response>;

    it('rests after a failure: no further requests reach AqAdvisor, cached answers still served', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      const up = vi.fn(async () => new Response('Service Unavailable', { status: 503 }));
      vi.stubGlobal('fetch', up);
      const e = env();
      e.kv.set(aqParams(new URLSearchParams({ sel: '200909300039:10::', l: '24', d: '12', h: '20' })).toString(), '50');
      expect((await ask(e)).status).toBe(503);
      expect((await ask(e, '17')).status).toBe(503);
      expect(up).toHaveBeenCalledTimes(1);
      expect(await (await ask(e, '20')).json()).toEqual({ stocking: 50, cached: true });
    });

    it('marks fresh answers uncached and keeps them', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      vi.stubGlobal('fetch', vi.fn(async () => new Response('Your aquarium stocking level is 72% .')));
      const e = env();
      expect(await (await ask(e)).json()).toEqual({ stocking: 72 });
      expect(await (await ask(e)).json()).toEqual({ stocking: 72, cached: true });
    });

    it('logs health checks, up and down, per day', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      const e = env();
      vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })));
      expect((await checkHealth(e)).up).toBe(true);
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network'); }));
      expect(await checkHealth(e)).toMatchObject({ up: false, why: 'unreachable' });
      const log = await (await worker.fetch(new Request('https://x/log?days=1'), e, ctx) as Response).json();
      expect(log[0].health.map((h: { up: boolean }) => h.up)).toEqual([true, false]);
    });

    it('/health reports the latest check and the breaker; the page reads up only when fresh, passing and not resting', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});
      const e = env(), health = async () => (await worker.fetch(new Request('https://x/health'), e, ctx) as Response).json();
      expect(aqHealthOf(await health())).toBe('down'); // no checks yet
      vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })));
      await checkHealth(e);
      expect(aqHealthOf(await health())).toBe('up');
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network'); }));
      await checkHealth(e);
      expect(aqHealthOf(await health())).toBe('down');
      const now = Date.now(), last = { t: now, up: true };
      expect(aqHealthOf({ last, resting: now + 60000, now })).toBe('down');
      expect(aqHealthOf({ last: { t: now - 16 * 60000, up: true }, resting: null, now })).toBe('down');
      expect(aqHealthOf({ last, resting: now - 1, now })).toBe('up');
    });

    it('stops at the daily cap', async () => {
      const up = vi.fn(async () => new Response('Your aquarium stocking level is 72% .'));
      vi.stubGlobal('fetch', up);
      const e = env();
      e.kv.set(`day:${new Date().toISOString().slice(0, 10)}`, '200');
      expect((await ask(e)).status).toBe(429);
      expect(up).not.toHaveBeenCalled();
    });
  });
});
