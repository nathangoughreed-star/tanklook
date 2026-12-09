// DQA-02 shared UI flows (lane QA3): lights/gear locks, Discover, designs compared. Everything is real clicks; nothing calls the Store.
import { join } from 'node:path';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
export { F };

/** Equipment > Lighting > Light: names of the light products listed (from the "Use <name> for sure" lock buttons) */
export async function lightNames(t) {
  return t.ev(`[...document.querySelectorAll('[data-kind=light] button')].map(e => e.getAttribute('aria-label') || '').filter(x => x.startsWith('Use ') && x.endsWith(' for sure')).map(x => x.slice(4, -9))`);
}
export async function openLightKind(t) {
  await t.clickText('^Equipment$'); await sleep(1500);
  if (!await t.ev(`!!document.querySelector('[data-kind=light] button.kh[aria-expanded=true]')`)) {
    if (!await t.ev(`!!document.querySelector('.group[data-group=lighting].open')`)) { await t.click('button.gh', '^Lighting'); await sleep(600); }
    await t.click('[data-kind=light] button.kh', '^Light'); await sleep(1200);
  }
}
/** pick a light (Use) and optionally Must-use it ("Use <name> for sure"); returns the product name used */
export async function useLight(t, nameRe, { must = false } = {}) {
  await openLightKind(t);
  const names = await lightNames(t); const nm = nameRe ? names.find(n => new RegExp(nameRe, 'i').test(n)) : names.find(n => !/reef|marine|saltwater/i.test(n)) ?? names[0];
  if (!nm) throw new Error('no light product found: ' + names.slice(0, 6).join(' | '));
  const esc = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await t.clickWithin(esc, '^Use$'); await sleep(900);
  if (must) { await t.click('button', '^Use ' + esc + ' for sure$'); await sleep(700); }
  await t.clickText('^Done$'); await sleep(800); return nm;
}
/** Must-use the filter / heater already in use (Equipment): press the lock button of the chosen rows */
export async function mustUseGear(t, filterRe = 'Tetra Whisper IQ 20', heaterRe = 'AQUANEAT Adjustable Heater') {
  await t.clickText('^Equipment$'); await sleep(1500);
  // the group/kind holding the chosen product is collapsed after "Use": open it, then press THAT row's own lock button (aria-label "Use <name> for sure")
  const lock = async (kind, groupRe, re) => {
    if (!await t.ev(`!!document.querySelector('[data-kind=${kind}] button.kh[aria-expanded=true]')`)) {
      if (!await t.ev(`!!document.querySelector('[data-kind=${kind}]')`)) { await t.click('button.gh', groupRe); await sleep(700); }
      if (!await t.ev(`!!document.querySelector('[data-kind=${kind}] button.kh[aria-expanded=true]')`)) { await t.click(`[data-kind=${kind}] button.kh`, '.'); await sleep(900); }
    }
    await t.click('button.lockbtn', `^Use ${re}.* for sure$`); await sleep(800);
  };
  await lock('filter', '^Filtration', filterRe);
  await lock('heater', '^Temperature', heaterRe);
  const pressed = await t.ev(`[...document.querySelectorAll('button.lockbtn[aria-pressed=true]')].map(e => e.getAttribute('aria-label'))`);
  await t.clickText('^Done$'); await sleep(800); return pressed;
}
export const T0 = s => s.tanks?.[s.active ?? 0] ?? s;
export const gearOf = s => { const T = T0(s); return { light: T.light?.product ?? null, lightKept: T.brief?.project?.gear?.light?.locked ?? null, lightCount: T.light?.count, filter: T.brief?.project?.gear?.filter ?? null, heater: T.brief?.project?.gear?.heater ?? null, techFilters: T.tech?.filters ?? null, techHeaters: T.tech?.heaters ?? null, locks: T.locks ?? null }; };

/** Discover: open the section, optional scope ("Ideas for X" is reached through that section's header button), pick a mode */
export async function openDiscover(t) { await nav(t, 'Discover'); }
export async function pickMode(t, re) { await t.click('button.mode', re); await sleep(600); }
export const discoverText = t => t.ev(`(document.querySelector('.discover') || {}).innerText || ''`);
export const previewRows = t => t.ev(`[...document.querySelectorAll('.discover .card.preview li')].map(e => e.innerText.trim())`);
export const galleryCards = t => t.ev(`[...document.querySelectorAll('.discover .gallery .card.gal')].map(e => e.innerText.split(String.fromCharCode(10)).join(' / '))`);
export async function waitIdle(t, ms = 60000) {
  const t0 = Date.now(); await sleep(500);
  while (Date.now() - t0 < ms) { const busy = await t.ev(`/Looking for designs/.test((document.querySelector('.discover') || {}).innerText || '')`); if (!busy) return true; await sleep(400); }
  return false;
}
/** read all three whole-tank setups one by one (click each card, read the preview rows). Returns [{title, rows}] */
export async function readGallery(t) {
  const cards = await galleryCards(t); const out = [];
  for (let i = 0; i < cards.length; i++) {
    await t.ev(`document.querySelectorAll('.discover .gallery .card.gal')[${i}].scrollIntoView({block:'center'})`);
    await t.click('.discover .gallery .card.gal:nth-child(' + (i + 1) + ')'); await sleep(500);
    out.push({ card: cards[i], rows: await previewRows(t) });
  }
  return out;
}
export const touchesGear = rows => (rows ?? []).some(r => /light|lamp|LED|filter|heater|equipment|gear/i.test(r));

/** the 02B fixture: 20-long, filter+heater, 8 neon, one plant, a Kept rock (Keep on the piece), the tank Kept. School roster Keep has no UI (see 01A BLOCKED). */
export async function fixture20(t, { rock = true, lock = true, plant = true, school = true } = {}) {
  await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long'); await F.setFilterHeater(t);
  if (school) await F.addSchool(t, 'neon tetra', 'Neon tetra', '^Add 8');
  if (plant) await F.addPlant(t, 'Cryptocoryne');
  if (rock) await F.addRock(t, '^River stone', { keep: true });
  if (lock) await F.lockTank(t);
}
/** a section's "Ideas for ..." header button (scopes Discover to that section), then optionally a mode card */
export async function ideasFor(t, section, modeRe) {
  await t.clickText('^' + section + '$'); await sleep(1500);
  await t.click('button.ideas', '^Ideas for'); await sleep(1200);
  if (modeRe) await pickMode(t, modeRe);
}
/** run the current mode once ("Show me an idea" first time, "Show another" after) and read the preview */
export async function showIdea(t, first) {
  await t.clickText(first ? '^Show me an idea' : '^Show another'); await waitIdle(t); await sleep(400);
  return { rows: await previewRows(t), text: (await discoverText(t)).split(String.fromCharCode(10)).join(' / ').slice(0, 500) };
}
/** everything outside the plants: fish, non-plant items, tank, substrate, locks, product, tech, light (canonical text) */
export function outsidePlants(s) {
  const T = T0(s); const items = (T.items ?? []).filter(i => i.kind !== 'plant');
  return F.designKey({ tank: T.tank, product: T.product, fish: T.fish, items, substrate: T.substrate, locks: T.locks, tech: T.tech, light: T.light, water: T.water });
}

/** open a section from the nav: desktop shows it directly, a phone puts the less-used ones under More */
export async function nav(t, name) {
  if (await t.clickText("^" + name + "$", { optional: true })) { await sleep(1200); return; }
  await t.clickText("^More$"); await sleep(700); await t.clickText("^" + name + "$"); await sleep(1200);
}
