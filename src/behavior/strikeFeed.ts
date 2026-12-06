// BV1 (R326): WHEN a feeding strike happens (AX1's `?strike=1` owns HOW it looks, src/render/strikeDrive.ts). One call per forage bite.
// The bite event is the peck bout in tailSim.ts (peckClip.ts sampleBite): the pose's `breath` (mouth) channel is 0 while the fish backs off, then snaps open as the snout arrives
// (0.6 of the strike-in). So a bite = a fast rising edge of that channel from closed. A slow mouth-working channel (crawlers' graze breath, the kuhli's sift) never rises that fast
// from closed, so it does not fire (AX1: grazing / picking needs its own profile, RR-AX-2 / RR-AX-6). Rate limit: MIN_GAP seconds between strikes of one fish (AX1 asked BV1 to rate-limit).
// Flag off (STRIKE.on false): the caller never reaches here, nothing is read or written. Predation pursuit has NO event in the sim yet (chase is fish-to-fish display); nothing to wire.
import { fireStrike } from '../render/strikeDrive';

export const MIN_GAP = 0.35; // s between strikes of one fish (a bite cycle is >= 0.5 s: strike 0.12-0.2 + hold + out)
export const OPEN = 0.25; // mouth value that counts as open
export const RISE_T = 0.15; // s: the mouth must go from closed to OPEN this fast (a peck snaps open in 0.05-0.08 s)
const LOW = 0.02; // 'closed'

/** Call once per frame per fish with the pose mouth value. Returns true when a strike was fired. now = render clock seconds. */
export function feedStrike(ud: Record<string, unknown>, mouth: number, now: number): boolean {
  if (mouth <= LOW) { ud.bvRise = undefined; ud.bvArmed = true; return false; }
  if (ud.bvRise === undefined) ud.bvRise = now;
  if (!ud.bvArmed || mouth < OPEN) return false;
  ud.bvArmed = false;
  if (now - (ud.bvRise as number) > RISE_T) return false;
  const last = (ud.bvStrikeAt as number | undefined) ?? -1e9; if (now - last < MIN_GAP) return false;
  ud.bvStrikeAt = now; fireStrike(ud); return true;
}
