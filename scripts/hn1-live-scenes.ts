// HN1 (R313): the saved scenes scripts/hn1-live-shots.mjs injects into the deployed page's autosave slot (production has no window.__gb).
// Run: npx tsx scripts/hn1-live-scenes.ts  -> research/screens/HN1/scenes.json  { name: scene text }
import fs from 'node:fs';
import { emptyScene } from '../src/scene/defaults';
import { tankFromModel } from '../src/data/tanks';
import { tankFromDims } from '../src/demand/suggest';
const IN = 25.4;
const scene = (L: number, D: number, H: number, fish: [string, number][]) => {
  const sc = emptyScene(), S = sc.tanks[0]; S.tank = tankFromModel(tankFromDims({ L, D, H }));
  let id = 1; S.fish = [];
  for (const [sp, n] of fish) for (let i = 0; i < n; i++) { id++; S.fish.push({ id, species: sp, x: S.tank.L * (0.2 + 0.6 * ((id * 0.37) % 1)), y: S.tank.H * (0.3 + 0.4 * ((id * 0.61) % 1)), depth: S.tank.D * (0.3 + 0.4 * ((id * 0.83) % 1)), yaw: 0, pitch: 0, roll: 0, bend: 0, ...(sp !== 'betta' && i === 0 ? { sex: 'f' } : {}) } as never); }
  // an established pair per species with two fish, so the guard rule applies the way an owner who marked them a pair would see it
  for (const [sp, n] of fish) if (n === 2) { const ids = S.fish.filter(f => f.species === sp).map(f => f.id); (S as never as { pairs: unknown }).pairs = { ...((S as never as { pairs?: object }).pairs ?? {}), [sp]: { status: 'established', ids: [ids[0], ids[1]] } }; }
  return JSON.stringify(sc);
};
const out: Record<string, string> = {
  arowanaNeon: scene(72, 24, 30, [['arowana', 1], ['neon', 10]]),
  jackdempsey: scene(48, 13, 21, [['jackdempsey', 2], ['pleco', 1]]),
  kribensis: scene(48, 13, 21, [['kribensis', 2], ['pleco', 1]]),
  mbuna: scene(48, 18, 20, [['yellowlab', 3], ['demasoni', 3], ['auratus', 3]]),
  neonCory: scene(36, 12, 16, [['neon', 8], ['bronzecory', 4]]),
  reef: scene(48, 24, 24, [['ocellaris', 2], ['royalgramma', 1]]),
  nitrate: scene(36, 12, 16, [['oscar', 2]]),
  betta: scene(24, 12, 16, [['betta', 2]]),
  neonSix: scene(36, 12, 16, [['neon', 3]]),
};
fs.mkdirSync('research/screens/HN1', { recursive: true });
fs.writeFileSync('research/screens/HN1/scenes.json', JSON.stringify(out));
console.log(Object.keys(out).join(','), Object.values(out).map(s => s.length).join(','));
