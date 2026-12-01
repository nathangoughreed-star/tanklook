// R253 (R259): the sand's drawn skin, shared by the ground mesh (render/build.ts) and the swimmers' floor (render/swimField.ts floorAt), so a fish rests ON the lumps and ripples it is drawn over
// (Nathan 2026-12-01: panda corys "sink into the substrate" at rest: the fish stood on the smooth ground while the skin is up to ~15 mm higher in heaped places).
// Same numbers as the mesh always used: seeded value noise, domain-warped, three scales plus a ridged octave, swelling and calming slowly. (x, d) = tank x and depth (mm), result mm above the smooth ground.
import { roughOf } from './types';

/** The A/B switch of the measurement (test/behaviorClip.test.ts): off = the swimmers' floor is the smooth ground, as before R259. */
export const SKIN = { on: true };
export const skinAmount = (S: { substrate: { rough?: number }; render: { beams?: boolean }; light: { type: string } }): number => (S.render.beams && S.light.type !== 'flat' ? 0 : roughOf(S.substrate)) / 100;
export function sandBump(layoutSeed: number | undefined, ra: number): (x: number, d: number) => number {
  const sd = (layoutSeed ?? 1) * 17.31, hs = (a: number, b: number) => { const t = Math.sin(a * 127.1 + b * 311.7 + sd) * 43758.5453; return t - Math.floor(t); };
  const vn = (x: number, z: number) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
    return (hs(ix, iz) * (1 - u) + hs(ix + 1, iz) * u) * (1 - w) + (hs(ix, iz + 1) * (1 - u) + hs(ix + 1, iz + 1) * u) * w; };
  return (x, z) => {
    const wx = x + 40 * (vn(x / 90 + 5, z / 90) - 0.5), wz = z + 40 * (vn(x / 90, z / 90 + 9) - 0.5); // warp: no straight rows
    const lump = vn(wx / 130, wz / 130) - 0.5, mid = vn(wx / 50 + 3, wz / 50 + 7) - 0.5, ridge = 0.5 - Math.abs(vn(wx / 22 + 11, wz / 22 + 2) - 0.5) * 2;
    const swell = 0.25 + 1.5 * vn(x / 260 + 20, z / 260 + 4);
    return 48 * ra * swell * (0.5 * lump + 0.4 * mid + 0.25 * (ridge - 0.25));
  };
}
