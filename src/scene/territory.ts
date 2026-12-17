// Fighting limits for the scene's own tank (S196, Nathan 2026-10-22): more of a species whose count is limited by fighting
// (fightsOverCount: a `territory` rule, one to a tank, or a pair at most) than its size-scaled `territory` rule, else its flat `max`, gives a warning line. A warning only: the stocking percent never reads it (research/territory-caps.md).
import { CARE } from '../data/care';
import { fightsOverCount, malesWarning, mostFor, mostMalesFor, pairRule } from '../data/groups';
import { getSpecies } from '../data/species';
import { youngLengths } from '../data/growth';
import { volume } from './physics';
import { countsAgainstWater, plural } from './stocking';
import { soldBySex } from '../data/soldSex';
import { showsSex } from '../data/dimorphism';
import { pairingIn } from './pairs';
import { whysAnimal } from './animalfit';
import { floorOf } from './tankMin';
import { PATCH_PLANTS } from './nitrogen';
import type { TankSetup } from './types';

export function crowdWarnings(S: TankSetup): string[] {
  const n = new Map<string, number>(), males = new Map<string, number>();
  for (const f of S.fish) { const sp = getSpecies(f.species); if (sp && countsAgainstWater(sp)) { n.set(sp.id, (n.get(sp.id) ?? 0) + 1); if (soldBySex(sp.id) && (f.gender ? f.gender === 'm' : f.sex !== 'f')) males.set(sp.id, (males.get(sp.id) ?? 0) + 1); } }
  const litres = volume(S.tank).litres, out: string[] = [];
  for (const [id, k] of n) {
    const c = CARE[id], mx = mostFor(c, litres, S.tank.L) ?? (c?.solo ? 1 : undefined), name = getSpecies(id)!.name;
    // fighters only: a school's flat max means "plenty", not fighting; room is the stocking percent's job
    // two of a pair species: the species' unpaired line until the owner marks them an established pair (TankSetup.pairs, 2026-10-22)
    const pr = k === 2 && pairRule(id) ? pairingIn(S, id) : undefined;
    if (pr && pr !== 'established' && c?.msg?.unpaired) { out.push(`${plural(k, name)}: ${c.msg.unpaired}${pr === 'unknown' ? ' (pairing not set: select one to mark them a pair)' : ''}.`); continue; }
    if (c?.beyond && mx && k > mx) { out.push(`${plural(k, name)}: ${c.beyond}.`); continue; }
    if (!mx || k <= mx || !fightsOverCount(c)) {
      const mm = mostMalesFor(c, litres), m = males.get(id) ?? 0; // the scene knows each fish's sex (absent = male, except for a species sold unsexed: only a sex the owner set counts, DA4)
      if (mm !== undefined && m > mm) out.push(malesWarning(name, m, mm, true, c!.males!.each));
      continue;
    }
    out.push(mx === 1 ? `${name} is best kept one to a tank: expect fighting.`
      : `${plural(k, name)}: more than about ${mx} in a tank this size may fight${c?.territory?.note ? ` (${c.territory.note})`   : c?.sexed && soldBySex(id) ? ` (keep ${c.sexed.ratio[0]} male to ${c.sexed.ratio[1]} females)` : ''}.`);
  }
  return out;
}

/** The stocking's compatibility risks for the tank (lane CP 2026-10-22, from an outside audit: the bars said "room for 17 % more"
 *  over pea puffers, a dwarf gourami and a breeding krib pair). Kept apart from the percents: load and compatibility are separate.
 *  `high`: any blocking pair (each pair said once, from the side that acts), else `concern`; the breeding-pair floor rule (care
 *  `guard`) is a concern. Null when nothing applies. Temperature, size and expertise are said elsewhere. */
export function compatRisks(S: TankSetup): { level: 'high' | 'concern'; items: string[]; /** the blocker lines' species ids and reason, parallel to the first items (HV: the headline tags judgment-only ones) */ blockMeta?: { s: string; o: string; t: string }[] } | null {
  const ids = [...new Set(S.fish.map(f => f.species))], sp = ids.flatMap(id => { const s = getSpecies(id); return s && s.habitat !== 'land' ? [s] : []; });
  const block: string[] = [], blockMeta: { s: string; o: string; t: string }[] = [], concern: string[] = [], tl = youngLengths(S.fish); // S228: young animals by their own length (the prey gate)
  for (const s of sp) for (const o of sp) {
    if (o === s) continue;
    const ws = whysAnimal(s, Infinity, 3, [o], { tl }), blocked = ws.some(w => !w.concern && !w.temp);
    for (const w of ws) {
      if (w.concern && blocked) continue; // a blocked pair is said by its blocker alone
      const t = w.text.replace(/^compatibility: /, '');
      // the passive mirror ("it would ...") is the other side's line; chemistry is symmetric, said once
      if (w.kind !== 'compat' || w.temp || /^it /.test(t) || (/^water (chemistry|hardness)/.test(t) && s.id > o.id)) continue;
      if (!w.concern) blockMeta.push({ s: s.id, o: o.id, t });
      (w.concern ? concern : block).push(`${s.name} with ${o.name}: ${t.replace(/ \([^)]*\)$/, '')}`);
    }
  }
  const area = floorOf(S.tank).areaCm2;
  // B-22 (R313): breeding pairs' guarded floors add up. Every pair-forming species present claims its `guard` (care.ts, scaled with the
  // fish); the floor must hold twice the SUM, so two or three cichlid pairs are no longer each judged as if the others were absent.
  const paired = sp.filter(s => {
    if (!CARE[s.id]?.guard) return false;
    const mine = S.fish.filter(f => f.species === s.id);
    return pairingIn(S, s.id) === 'established' || (showsSex(s.id) && mine.some(f => f.sex === 'f') && mine.some(f => f.sex !== 'f'));   // R413: a stored random sex is no pair
  });
  const claimed = paired.reduce((n, s) => n + CARE[s.id].guard!, 0);
  if (paired.length && area < 2 * claimed && sp.filter(o => o.cat.endsWith('-fish')).length > 1)
    concern.push(paired.length === 1
      ? `${paired[0].name} breeding pair defends much of this floor (${Math.round(area / 6.4516)} sq in): tankmates need caves and sight breaks elsewhere`
      : `${paired.map(s => s.name).join(', ')} breeding pairs together defend about ${Math.round(claimed / 6.4516)} sq in of the ${Math.round(area / 6.4516)} sq in floor (each pair's patch added up): they need separate caves and sight breaks, or fewer pairs`);
  return block.length ? { level: 'high', items: [...block, ...concern], blockMeta } : concern.length ? { level: 'concern', items: concern } : null;
}
/** The tile's headline line for compatRisks. */
/** `tag` says whether a blocker line rests on judgment only (HV: it stays red and says so); a string is the tag itself (R311: a sourced predation flag with an estimated size cut-off). */
export const compatLine = (r: NonNullable<ReturnType<typeof compatRisks>>, tag?: (m: { s: string; o: string; t: string }) => boolean | string) => `${r.level === 'high' ? 'High compatibility risk' : 'Compatibility concern'}: ${r.items.map((x, i) => { const t = r.blockMeta?.[i] && tag?.(r.blockMeta[i]); return t ? `${x}${typeof t === 'string' ? t : ' (our judgment: no source on file)'}` : x; }).join('; ')}.`;

/** Plants per 100 L that read as densely planted for cover (lane CP2): two thirds of the stocking engine's "fully planted" 15. */
export const DENSE_PLANTS_PER_100L = 10;
/** Cover the stocked animals need and the scene lacks (lane CP2 2026-10-22, care `cover`): dense planting (live or artificial, so
 *  sight lines break) or a cave or arch (water dishes do not count). Advice only, one line per species. */
/** QA38 (R367): one row of cover advice with the numbers behind it, so a "Fix it" button can state what it adds. `text` is exactly the coverAdvice line. */
export interface CoverNeed { id: string; name: string; need: 'plants' | 'cave'; /** plants wanted / caves wanted (1) */ want: number; /** plants / caves the tank has */ have: number; text: string }
export function coverNeeds(S: TankSetup): CoverNeed[] {
  if (!S.water.on) return [];
  const litres = volume(S.tank).litres, out: CoverNeed[] = [];
  const plants = S.items.filter(i => i.kind === 'plant' || i.kind === 'artificial').length + (S.patches ?? []).filter(p => p.brush.startsWith('plant:')).length * PATCH_PLANTS;
  const caves = S.items.filter(i => i.kind === 'cave' && i.variant !== 'dish' && i.variant !== 'stonedish' && i.variant !== 'planter').length;
  for (const id of new Set(S.fish.map(f => f.species))) {
    const need = CARE[id]?.cover, name = getSpecies(id)?.name;
    if (!need || !name) continue;
    const want = Math.ceil(DENSE_PLANTS_PER_100L * litres / 100);
    if (need === 'plants' && plants < want) out.push({ id, name, need, want, have: plants, text: `${name}: plant densely (about ${want} plants for this tank, you have ${plants}) so they can break sight lines and claim spots.` });
    if (need === 'cave' && !caves) out.push({ id, name, need, want: 1, have: 0, text: `${name}: add a cave or arch (Hardscape › Caves): they spawn in one and a pair guards it.` });
  }
  return out;
}
export const coverAdvice = (S: TankSetup): string[] => coverNeeds(S).map(n => n.text);
