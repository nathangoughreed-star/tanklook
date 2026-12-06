// R326 BV1 / L4-R5 height levels: which part of the water column each schooler favours (behind `?levels`, default OFF). The old swim sim keeps a fish inside
// `spec.band` (fractions of the free water height); species.json `level` fills it ('top' / 'low', default mid) and only 18 fish have one. This table adds the
// common schoolers WITHOUT editing the shared species catalog, and only while the flag is on. Evidence class for every row: ESTIMATED parameter, from general
// aquarium literature recalled by the lane (not re-read this session); RR-BV-6 asks for the real column use. A species that already has `level` in the catalog keeps it.
import { BANDS } from '../scene/scatter';
import type { SwimmerSpec } from '../scene/swimTypes';

export const LEVELS: Record<string, 'top' | 'low'> = {
  danio: 'top', whitecloud: 'top', dwarfpencil: 'top', silverdollar: 'top', neonrainbow: 'top', platy: 'top', molly: 'top', swordtail: 'top',
  neon: 'low', cardinal: 'low', rummynose: 'low', ember: 'low', bleedingheart: 'low', blackneon: 'low', cpd: 'low',
};
/** Set `band` on every spec whose species has a level here and none in the catalog (the catalog's own value is already in its band). Idempotent. */
export function applyLevels(specs: SwimmerSpec[], catalogLevel: (kind: string) => 'top' | 'low' | undefined = () => undefined): void {
  for (const s of specs) { const k = s.kind ?? '', lv = LEVELS[k]; if (lv && !catalogLevel(k)) s.band = [...BANDS[lv]] as [number, number]; }
}
