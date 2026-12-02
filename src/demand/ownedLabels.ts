// Owned-gear keys, labels and the pick markers: the small half of demand/suggest.ts (lane SZ1, 2026-12-02: first-tank size budget).
// ui/setupBrief.ts (read by the shell boot) needs only these, and importing them from suggest.ts pulled the whole suggestion engine
// (suggest, infeasible, buildplan, the gear catalogue checks) into the cold-load chunk. suggest.ts re-exports all of it.
export type OwnedKey = 'filter' | 'heater' | 'light' | 'skimmer' | 'flow' | 'lid' | 'stand' | 'testkit' | 'dryheat' | 'siphon' | 'net' | 'conditioner' | 'thermometer' | 'bucket';
/** 'care' = I don't care, 'unknown' = I don't know, anything else = a catalogue product id. */
export type OwnedPick = string;
export type OwnedMap = Partial<Record<OwnedKey, OwnedPick>>;
export const PICK_CARE = 'care', PICK_UNKNOWN = 'unknown';
export const OWNED_LABEL: Record<OwnedKey, string> = {
  filter: 'Filter',
  heater: 'Heater',
  light: 'Light',
  skimmer: 'Protein skimmer (saltwater)',
  flow: 'Powerhead / wavemaker',
  lid: 'Lid / hood',
  stand: 'Stand',
  testkit: 'Water test kit',
  siphon: 'Siphon / gravel vacuum',
  net: 'Fish net',
  conditioner: 'Dechlorinator',
  thermometer: 'Thermometer',
  bucket: 'Bucket',
  dryheat: 'Terrarium heat lamp, UVB, thermostat, gauge',
};
/** The choices in display order (the order of OWNED in suggest.ts). */
export const OWNED_CHOICES = (['filter', 'heater', 'light', 'skimmer', 'flow', 'lid', 'stand', 'testkit', 'siphon', 'net', 'conditioner', 'thermometer', 'bucket', 'dryheat'] as OwnedKey[]).map(id => ({ id: id as string, label: OWNED_LABEL[id] }));
