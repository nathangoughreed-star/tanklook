// The demand panel (lane KK phase 4): three live readouts for the current tank (money, time, risk), in Quick Setup. Each is an
// one expected number per bar; limits turn a bar red; a click lists what drives it and which swap lowers it.
// Computed when the scene settles (debounced), never per frame. The profile (skill, water, kWh rate, limits) is an app pref.
import { fmtMinDelta, fmtMin } from '../units';
import { onExperience, getExperience, experienceOn, profileSkill, setAllLevels, setAreaLevel, setExperienceOn, type Area, type Level } from '../demand/experience';
import { aquariumOnly } from '../scope';
import { profileOf } from '../demand/limitsHome';
import { setHome, withCaps, capsOf, type Brief, type Home } from '../scene/brief';
import { demandOf, drivers, limitState, type LimitState, type UserProfile } from '../demand';
import { setupOf } from '../demand/engine';
import { swapsFor, type Bar } from '../demand/swaps';
import type { Demand } from '../demand';
import type { Store } from '../scene/store';
import { dealDrift, onSceneLoad, pinnedDeal, pinnedKit, pinnedPreset, presetDrift, unpinDeal } from '../demand/pinned';
import { partList, type PricedPart } from '../demand/dealdrift';
import type { TankSetup } from '../scene/types';
import { showPriceNotice } from './priceNotice';
import { DEAL_NOTE, NOT_SPONSORED, dealGuesses, dealShip, type Deal } from '../data/deals';
import { renderDealMatch } from './dealMatch';
import { renderTierBox } from './tierBox';
import { bundleShip, pinPlantBundle, pinnedPlantBundle, plantBundleOffers, plantBundleOpt, unpinPlantBundle } from '../demand/plantBundles';
import { GEAR_SLOT_NAME, gearOffers, gearParts, pinGear, pinnedGear, unpinGear } from '../demand/gearDeals';
import { GEAR_DEALS, gearShip } from '../data/gearDeals';
import { compliance, constraintsFromLimits, effectiveLimits, parseConstraints, rememberLastUsed, type Cap, type Constraints } from '../scene/constraints';
import { summaryOf } from './stockSummary';
import { findSolutions, type Option, type Solutions } from '../demand/makefit';
import { lidAdvice, type LidAdvice } from '../demand/lid';
import { rhythmNote, rhythmOf } from '../demand/rhythm';

const DOMAIN_LABEL: [keyof UserProfile['skill'], string][] = [['fundamentals', 'Keeping a tank at all'], ['fish', 'Freshwater fish'], ['planted', 'Planted tanks'], ['salt', 'Saltwater'], ['terrarium', 'Terrariums']];
const SKILL = ['New to it', 'Some experience', 'Experienced'];
const BARS: { bar: Bar; title: string; tip: string }[] = [
  { bar: 'setup', title: 'To set up', tip: 'What it costs to buy everything in this tank once.' },
  { bar: 'upkeep', title: 'Upkeep a month', tip: 'Power, water, food, filter parts, and replacing what dies.' },
  { bar: 'minutes', title: 'Time a week', tip: 'Minutes a week on average, yearly jobs included.' },
  { bar: 'risk', title: 'Relative difficulty', tip: 'How hard this tank is likely to be for your experience: the animals and plants you chose, and any problems in the plan (listed with their fixes). Easy under 3, moderate under 6, demanding above.' },
];
const usd = (v: number) => '$' + Math.round(v).toLocaleString();
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** P5: the profile is the brief's (demand/limitsHome.ts); `loadProfile()` = the setup on screen, `load(brief)` = one tank's. */
export { loadProfile } from './profileNow';   // moved to profileNow.ts (lane SZ1), re-exported here
function load(b: Brief | undefined): UserProfile { return profileOf(b, profileSkill()); } // P10: experience lives in demand/experience.ts (off = an average keeper, 'Some')

/** SV1: `side` = a copy for one side of a split view (its `store` is a sideStore): its open / closed state is its own and is not remembered, it re-reads the shared profile before each calculation, and `gate` says whether it is in use now (nothing is calculated while it is not). */
export interface DemandOpts { side?: boolean; gate?: () => boolean }
export function attachDemandPanel(store: Store, mount: HTMLElement, opts: DemandOpts = {}) {
  const gate = opts.gate ?? (() => true);
  let sol: Solutions | null = null, P = load(store.tank.brief), D: Demand | null = null, B: Demand | null = null, lid: (LidAdvice & { usd: number }) | null = null, open: Bar | null = null, timer = 0;
  /** What the last edit moved each bar by, shown as a chip for a few seconds so a change is seen as it happens. */
  let prev: Record<Bar, number> | null = null, chips: Partial<Record<Bar, { d: number; until: number }>> = {}, chipTimer = 0;
  /** The profile with this tank's guardrails in place of its limits (a tank with none keeps the browser profile's limits). */
  const Pe = (): UserProfile => ({ ...P, limits: effectiveLimits(store.tank, P.limits) });
  /** P5: the profile's own fields live in this tank's brief (the caps are written by `limits()`), not in the browser. */
  const saveHome = (h: Partial<Record<keyof Home, Home[keyof Home] | undefined>>) => store.edit(t => { t.brief = setHome(t.brief, h); }, { coalesce: 'home' });
  const OPEN_KEY = 'tanklook.demandOpen';
  let shown = (() => { if (opts.side) return false; try { const v = localStorage.getItem(OPEN_KEY); if (v !== null) return v === '1'; } catch { /* ignore */ } return false; })(); /* minimized until opened (UI3) */
  mount.innerHTML = `<div class="dm"><button type="button" class="dmtog" aria-expanded="true" title="Show or hide what this tank costs and asks of you; it updates as you edit"><span class="dmhead">What this tank asks of you</span><span class="dmsum"></span><span class="dmflag" hidden></span><span class="dmcaret" aria-hidden="true">▾</span></button>
    <div class="dmbody"><div class="dmmode"></div><div class="dmplant" hidden></div><details class="dmset dmplantset" hidden><summary>Plants to buy at planting</summary><div class="dmplantrows"></div></details><details class="dmset dmpriceset" hidden><summary>Your own prices</summary><div class="dmpricerows"></div></details><div class="dmbars"></div><div class="dmlid" hidden></div><div class="dmdeals" style="font-size:11px;opacity:.85"></div><div class="dmdrill" hidden></div>
    <details class="dmset dmguard"><summary>Guardrails</summary><div class="dmlimits"></div></details>
    <div class="dmcomp" role="status"></div><div class="dmsol" hidden></div>
    <details class="dmset"><summary>Your situation</summary><div class="dmsit"></div></details></div></div>`;
  const q = <T extends HTMLElement>(s: string) => mount.querySelector(s) as T;
  const bars = q('.dmbars'), drill = q('.dmdrill'), tog = q('.dmtog'), body = q('.dmbody');
  const setShown = (v: boolean) => {
    shown = v; body.hidden = !v; tog.setAttribute('aria-expanded', String(v)); mount.classList.toggle('closed', !v);
    if (!opts.side) try { localStorage.setItem(OPEN_KEY, v ? '1' : '0'); } catch { /* ignore */ }
  };
  tog.onclick = () => setShown(!shown);
  setShown(shown);

  function recompute() {
    if (!gate()) { D = null; return; }
    if (opts.side) P = load(store.tank.brief); // the profile is shared: the other copy may have changed it
    const S = store.tank;
    sol = null; // a result is for the scene it was found on
    const kit = pinnedKit(S, store.scene.active, P);
    const parts = gearParts(S);
    const plantBundle = plantBundleOpt(S);
    D = demandOf(S, P, { kit, parts, plantBundle });
    // the same tank without its animals: what keeping just the plants (or the bare tank) costs, so adding animals reads as a jump from it
    B = S.fish.length ? demandOf({ ...S, fish: [] }, P, { kit, parts, plantBundle }) : null;
    // animals that get out of an open top: suggest the lid, with what adding it costs (not counted until it is added)
    const adv = lidAdvice(S);
    lid = adv ? { ...adv, usd: demandOf({ ...S, lid: adv.lid }, P, { kit, parts, plantBundle }).totals.setupUsd - D.totals.setupUsd } : null;
    const now = { setup: D.totals.setupUsd, upkeep: D.totals.upkeepUsdMo, minutes: D.totals.minPerWeek, risk: D.totals.risk };
    if (prev) {
      const T: Record<Bar, number> = { setup: 1, upkeep: 0.5, minutes: 0.5, risk: 0.05 }, until = Date.now() + 6000;
      for (const b of Object.keys(now) as Bar[]) { const d = now[b] - prev[b]; if (Math.abs(d) >= T[b]) chips[b] = { d, until }; }
      clearTimeout(chipTimer); chipTimer = window.setTimeout(render, 6100);
    }
    prev = now;
    render();
  }
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(recompute, 150); };
  // an edit to a part the starting price covers: say once that the bundle (or the preset's sale) no longer applies; undo restores it
  let lost = '', warned: object | null = null, limitsReady = false;
  /** After a change to a bundled part: is the bundle still bought, with the new part on top? (pinnedKit picks the cheaper way) */
  const keepsBundle = (S: TankSetup, i: number, pin: Deal, drift: PricedPart[]) => !!drift.length && pinnedKit(S, i, P)?.id === pin.id;
  const checkStartPrice = (quiet = false) => {
    const S = store.tank, i = store.scene.active, pin = pinnedDeal(S), drift = dealDrift(S, i), key = drift.join();
    if (pin && key && !lost && !quiet) showPriceNotice(keepsBundle(S, i, pin, drift)
      ? `You already have a ${esc(partList(drift))} from the bundle, buying ${drift.length > 1 ? 'these' : 'this one'} will cost extra.`
      : `You changed the ${esc(partList(drift))}, so this is no longer the ${esc(pin.retailer + ' ' + pin.name)} bundle: ${drift.includes('tank') ? 'the bundle is that tank, so' : 'buying the bundle and your new part on top would cost more, so'} the bundle discount (${usd(pin.price.usd)}, ${esc(dealShip(pin).text)}) no longer applies and each part is priced on its own.`, () => store.undo());
    lost = key;
    const ps = pinnedPreset(), pd = presetDrift(S, i);
    if (ps && pd && warned !== ps && !quiet) showPriceNotice(`You changed the tank size, so this is no longer the ${esc(ps.product)} on sale at ${esc(ps.retailer)} (${usd(ps.usd)}): that price no longer applies.`, () => store.undo());
    if (pd) warned = ps; else if (warned === ps) warned = null;
  };
  store.subscribe(kind => {
    if (opts.side) { if (kind === 'scene' || kind === 'load') soon(); return; } // the notices below belong to the main copy: one price notice, not three
    // undo / redo keeps the starting price and says nothing: undoing the change that broke a bundle prices the bundle again
    if (kind === 'load' && store.loadedBy === 'history') checkStartPrice(true);
    else if (kind === 'load') { onSceneLoad(store.scene.active, store.tank); lost = ''; warned = null; limitsReady && limits(); }
    if (kind === 'scene') checkStartPrice();
    if (kind === 'scene' || kind === 'load') soon();
  });

  mount.addEventListener('change', e => {
    const inp = e.target as HTMLInputElement | null;
    if (!inp || !inp.matches('.dmpb input')) return;
    const v = inp.dataset.v!, n = inp.value.trim() === '' ? undefined : Math.max(0, Math.round(Number(inp.value)));
    store.edit(t => { if (n === undefined || !Number.isFinite(n)) { if (t.plantBuy) { delete t.plantBuy[v]; if (!Object.keys(t.plantBuy).length) delete t.plantBuy; } } else (t.plantBuy ??= {})[v] = n; }, { coalesce: 'plantbuy' });
  });
  // lane PR1 (R315, B-16): every priced line takes the user's own figure (S.priceOverrides, whole-line dollars); blank puts our guess back; one undo step restores it
  let forcePrices = false;
  const clearOwn = (t: TankSetup, k: string) => { if (!t.priceOverrides) return; Reflect.deleteProperty(t.priceOverrides, k); if (!Object.keys(t.priceOverrides).length) Reflect.deleteProperty(t, 'priceOverrides'); };
  mount.addEventListener('change', e => {
    const inp = e.target as HTMLInputElement | null;
    if (!inp || !inp.matches('.dmpo input')) return;
    const k = inp.dataset.k!, raw = inp.value.trim().replace(/^\$/, '').replace(/,/g, ''), n = raw === '' ? NaN : Number(raw);
    forcePrices = true;
    store.edit(t => { if (!Number.isFinite(n) || n < 0) clearOwn(t, k); else (t.priceOverrides ??= {})[k] = Math.round(Math.min(n, 1e6) * 100) / 100; }, { coalesce: 'priceov:' + k });
  });
  mount.addEventListener('click', e => {
    const b = (e.target as HTMLElement | null)?.closest<HTMLElement>('.dmpo [data-reset]');
    if (!b) return;
    const k = b.dataset.reset!; forcePrices = true;
    store.edit(t => clearOwn(t, k));
  });
  function renderPrices() {
    const box = q('.dmpriceset') as HTMLElement, rowsEl = box.querySelector('.dmpricerows') as HTMLElement, items = (D?.items ?? []).filter(c => c.setup && (c.yours || setupOf(c) >= 0.5));
    if (!items.length) { box.hidden = true; return; }
    box.hidden = false;
    if (!forcePrices && rowsEl.contains(document.activeElement)) return; // do not rebuild a box the person is typing in
    forcePrices = false;
    const n = items.filter(c => c.yours).length;
    (box.querySelector('summary') as HTMLElement).textContent = n ? `Your own prices (${n} set)` : 'Your own prices';
    rowsEl.innerHTML = `<div style="font-size:11px;opacity:.8;margin-bottom:3px">Our guess for each line is shown grey. Type what you really pay (the whole line, in dollars) and the total uses it, marked "your figure". Blank puts our guess back.</div>` + items.map(c => {
      const name = c.label.replace(/ \(your figure\)$/, '').replace('; your figure)', ')') + (c.n && c.n > 1 ? ` ×${c.n}` : ''), cur = Math.round(setupOf(c)), guess = Math.round(c.guessUsd ?? cur);
      return `<label class="dmpo${c.yours ? ' yours' : ''}" style="display:flex;gap:6px;align-items:center;font-size:11.5px;margin:2px 0"><span style="flex:1">${esc(name)}${c.yours ? ' <b>(your figure)</b>' : ''}</span>$<input type="number" min="0" max="1000000" step="1" value="${c.yours ? cur : ''}" placeholder="${guess}" data-k="${esc(c.key)}" style="width:64px" aria-label="Your price for ${esc(name)}">${c.yours ? `<button type="button" class="btn sm ghost" data-reset="${esc(c.key)}" title="Put our guess ($${guess}) back" style="padding:0 6px">Use guess</button><span style="opacity:.7">guess $${guess}</span>` : ''}</label>`;
    }).join('');
  }
  /** Lane PP1 (R232): what the plants cost to buy at planting (they multiply), beside the grown-in price the total above uses. */
  function renderPlanting() {
    const el = q('.dmplant') as HTMLElement, A = D?.atPlanting;
    const box = q('.dmplantset') as HTMLElement;
    if (!A) { el.hidden = true; box.hidden = true; return; }
    box.hidden = false;
    const rowsEl = box.querySelector('.dmplantrows') as HTMLElement;
    if (!rowsEl.contains(document.activeElement)) rowsEl.innerHTML = `<div style="font-size:11px;opacity:.8;margin-bottom:3px">Our guess of how many of each you need on day one (they spread; fast ones need few). Type your own count; blank puts the guess back. Counts are retail pots / bunches / portions.</div>` + A.rows.map(r => `<label class="dmpb" style="display:flex;gap:6px;align-items:center;font-size:11.5px;margin:2px 0"><span style="flex:1">${esc(r.label)}${r.own ? ' (yours)' : ''}</span><input type="number" min="0" max="${r.grown}" step="1" value="${r.own ? r.buy : ''}" placeholder="${r.buy}" data-v="${esc(r.variant)}" style="width:52px" aria-label="${esc(r.label)} to buy at planting"> <span style="opacity:.7">of ${r.grown}</span></label>`).join('');
    if (A.savedUsd < 1 && !A.rows.some(r => r.own)) { el.hidden = true; return; }
    const cut = A.rows.filter(r => r.buy < r.grown).slice(0, 3).map(r => `${r.label} ${r.buy} of ${r.grown}`), full = A.rows.filter(r => r.buy >= r.grown).slice(0, 3).map(r => r.label);
    const wk = A.weeksToFill >= 52 ? 'a year or more' : `about ${Math.round(A.weeksToFill)} weeks`;
    el.hidden = false;
    el.innerHTML = `Plants at planting: <b>${esc(usd(A.setupUsd))}</b> instead of ${esc(usd(A.grownUsd))} grown in (${esc(usd(A.savedUsd))} less). Buy ${esc(cut.join(', '))}; the rest fills in over ${esc(wk)}${full.length ? `. Slow, buy all: ${esc(full.join(', '))}` : ''}. A guess from how each plant spreads; some need trimming and replanting.`;
  }

  function render() {
    if (!D || !gate()) return;
    const L = limitState(D, Pe());
    bars.innerHTML = '';
    for (const b of BARS) bars.append(row(b, L));
    const S = store.tank, nA = S.fish.length, nP = S.items.filter(i => i.kind === 'plant' || i.kind === 'coral').length;
    q('.dmmode').textContent = nA ? `With ${nA} animal${nA > 1 ? 's' : ''}${B ? `; without them: ${usd(B.totals.setupUsd)} to set up, ${usd(B.totals.upkeepUsdMo)} a month` : ''}`
      : nP ? 'Plants only: what it costs to keep this planted tank running. Add animals and watch it climb.' : 'Empty tank: the gear and upkeep before anything lives in it.';
    q('.dmsum').innerHTML = `${esc(usd(D.totals.setupUsd))}<span class="dmrest"> · ${esc(usd(D.totals.upkeepUsdMo))}/mo · ${fmtMin(D.totals.minPerWeek)}/wk · difficulty ${D.totals.risk.toFixed(1)}</span>`;
    renderPlanting();
    renderPrices();
    renderCompliance();
    renderLid();
    renderDeals();
    drill.hidden = !open;
    if (open) fillDrill(open);
  }

  /** The compliance line (C2): amber under the Guardrails controls and a flag beside the price in the cost panel's header. It never interrupts an edit; welfare (stocking) is separate. */
  function renderCompliance() {
    const S = store.tank, rhy = D ? rhythmOf(D, S) : undefined, c = compliance(S, D?.totals, Pe().limits, store.scene.units, rhy), el = q('.dmcomp');
    let welfare = '';
    try { const w = S.fish.length ? summaryOf(S, store.scene.units) : null; if (w && w.worst === 'problem') welfare = `Welfare: ${w.cats.filter(k => k.level === 'problem').map(k => k.label).join(', ')} has a problem (see the stocking summary). Guardrails do not change that.`; } catch { /* ignore */ }
    const cls = c.overall === 'within' ? 'ok' : c.overall === 'off' ? 'off' : 'warn';
    el.className = 'dmcomp ' + cls;
    el.innerHTML = `<div>${esc(c.line)}</div>` + (c.overall === 'over' && c.unknown ? `<div>${esc(c.results.filter(r => r.state === 'unknown').map(r => r.text).join('; '))} (unknown)</div>` : '')
      + (c.overall === 'within' && welfare ? `<div>Within your guardrails does not mean the stocking is fine.</div>` : '') + (welfare ? `<div class="dmwelf">${esc(welfare)}</div>` : '')
      + (c.overall === 'over' ? `<button type="button" class="dmfind" title="Try a few changes on a copy of this tank and check each against all your guardrails and the animals' needs">Find solutions</button>` : '');
    el.querySelector('.dmfind')?.addEventListener('click', () => { const S2 = store.tank; sol = findSolutions(S2, Pe(), { demand: { kit: pinnedKit(S2, store.scene.active, P), parts: gearParts(S2) }, units: store.scene.units, previous: store.previousTank }); renderSolutions(); });
    renderSolutions();
    // the header chip moved here (UI1, Nathan 2026-11-04): beside the price, in the cost panel's always-visible header
    const flag = q('.dmflag'); flag.hidden = c.overall === 'off'; flag.className = 'dmflag ' + cls;
    flag.textContent = c.overall === 'within' ? 'Within guardrails' : c.overall === 'over' ? `${c.over} over guardrails` : 'Guardrails: unknown';
    flag.title = c.line + (welfare ? ' ' + welfare : '');
  }
  /** The Find solutions card (C3): fully compliant options first, those that need a limit raised apart; every enabled limit shown per option. */
  function renderSolutions() {
    const el = q('.dmsol');
    el.hidden = !sol || sol.status !== 'over';
    if (!sol || sol.status !== 'over') return;
    const sgn = (v: number, f: (n: number) => string) => (v < 0 ? '−' : '+') + f(Math.abs(v));
    const deltas = (o: Option) => [Math.abs(o.delta.startupUsd) >= 1 ? `${sgn(o.delta.startupUsd, usd)} set-up` : '', Math.abs(o.delta.monthlyUsd) >= 0.5 ? `${sgn(o.delta.monthlyUsd, usd)}/mo` : '',
      Math.abs(o.delta.minPerWeek) >= 0.5 ? `${sgn(o.delta.minPerWeek, n => fmtMinDelta(n) + '/wk')}${o.estimate ? ' (estimate)' : ''}` : ''].filter(Boolean).join(', ') || 'no change in cost or time';
    const need = (o: Option) => [o.needs.startupUsd ? `+${usd(o.needs.startupUsd)} set-up` : '', o.needs.monthlyUsd ? `+${usd(o.needs.monthlyUsd)}/mo` : '', o.needs.minPerWeek ? `${fmtMinDelta(o.needs.minPerWeek)}/wk` : ''].filter(Boolean).join(', ');
    const card = (o: Option, relax: boolean) => `<div class="dmopt"><b>${esc(o.title)}</b><div class="dmoptd">${esc(o.detail)}</div><div>${esc(deltas(o))}</div>
      <ul class="dmoptst">${o.status.map(r => `<li class="${r.state}">${r.state === 'pass' ? '✓' : r.state === 'over' ? '✗' : '?'} ${esc(r.label)}: ${esc(r.text)}</li>`).join('')}</ul>
      ${relax ? `<div class="dmneeds">Needs ${esc(need(o))} on your limit</div>` : ''}${o.newUnknown.length ? `<div class="dmoptd">Not enough information to check: ${esc(o.newUnknown[0])}</div>` : ''}
      <button type="button" class="dmapply" data-opt="${esc(o.id)}">Apply</button></div>`;
    const all = [...sol.compliant, ...sol.needsRelaxing];
    el.innerHTML = `<div class="dmsolh">Find solutions <button type="button" class="dmsolx" aria-label="Close">×</button></div>`
      + (sol.compliant.length ? `<div class="dmsolg">Fits all your guardrails and the animals' needs</div>${sol.compliant.map(o => card(o, false)).join('')}` : `<div class="dmnone">${esc(sol.message ?? '')}</div>`)
      + (sol.needsRelaxing.length ? `<div class="dmsolg">${sol.compliant.length ? 'Needs a limit raised' : 'Closest, each needs a limit raised'}</div>${sol.needsRelaxing.map(o => card(o, true)).join('')}` : '')
      + (!sol.compliant.length ? `<div class="dmoptd">You can also undo, change the animals yourself, or raise a limit. These figures are estimates and the search tries only a few changes.</div>` : '')
      + (sol.rejected.length ? `<div class="dmsolg">Tried, but not suitable</div><ul class="dmoptst">${sol.rejected.map(r => `<li>${esc(r.title)}: ${esc(r.reason)}</li>`).join('')}</ul>` : '');
    el.querySelector('.dmsolx')?.addEventListener('click', () => { sol = null; renderSolutions(); });
    el.querySelectorAll<HTMLButtonElement>('.dmapply').forEach(b => b.addEventListener('click', () => {
      const o = all.find(x => x.id === b.dataset.opt); if (!o) return;
      store.edit(t => { t.fish = structuredClone(o.scene.fish); t.items = structuredClone(o.scene.items); t.tank = structuredClone(o.scene.tank); if (o.scene.tech) t.tech = structuredClone(o.scene.tech); else delete t.tech; if (o.scene.product) t.product = o.scene.product; else delete t.product; });
    }));
  }
  function renderLid() {
    const el = q('.dmlid');
    el.hidden = !lid;
    if (!lid) return;
    const name = lid.lid === 'mesh' ? 'mesh top' : 'glass top';
    el.innerHTML = `${esc(lid.text)} <a href="#" class="dmaddlid">Add a ${name}</a>${lid.usd >= 1 ? ` (about ${usd(lid.usd)})` : ''}`;
    el.querySelector<HTMLAnchorElement>('.dmaddlid')!.addEventListener('click', e => {
      e.preventDefault(); const want = lid?.lid, ti = store.scene.active; if (want) store.update(s => { s.tanks[ti].lid = want; });
    });
  }

  /** Retailer tank+stand bundles that fit this build, with what each saves against buying the parts (data: src/data/deals.json). */
  function renderDeals() {
    const el = q('.dmdeals'), pin = pinnedDeal(store.tank), drift = pin ? dealDrift(store.tank, store.scene.active) : [];
    // priced as a bundle: another deal only counts by what it saves against that bundle (D), not against the parts (lane DM)
    el.innerHTML = (pin && keepsBundle(store.tank, store.scene.active, pin, drift) ? `<div>Priced as the ${esc(pin.retailer + ' ' + pin.name)} bundle (${usd(pin.price.usd)}, ${esc(dealShip(pin).text)}) with your own ${esc(partList(drift))} bought on top: cheaper than buying every part separately. <a href="${esc(pin.url)}" target="_blank" rel="noopener">See it at ${esc(pin.retailer)} &#8599;</a> &middot; <a href="#" class="dmunpin">Price the parts instead</a></div>` : pin && drift.length ? `<div style="color:var(--warn)">Not priced as the ${esc(pin.retailer + ' ' + pin.name)} bundle: you changed its ${esc(partList(drift))}. ${drift.includes('tank') ? '' : `Buying the bundle and your ${esc(partList(drift))} on top would cost more than the parts. `}Put ${drift.length > 1 ? 'them' : 'it'} back (Undo) to price the bundle again.</div>` : pin ? `<div>Priced as the ${esc(pin.retailer + ' ' + pin.name)} bundle (${usd(pin.price.usd)}, ${esc(dealShip(pin).text)}; ${esc(pin.asOf)}). <a href="${esc(pin.url)}" target="_blank" rel="noopener">See it at ${esc(pin.retailer)} &#8599;</a> &middot; <a href="#" class="dmunpin">Price the parts instead</a>${dealGuesses(pin).length ? `<br><i>Guessed: ${esc(dealGuesses(pin).join('; '))}</i>` : ''}</div>` : '') + (pin ? `<div style="opacity:.7">Prices ${esc(DEAL_NOTE)}. ${esc(NOT_SPONSORED)}.</div>` : '');
    el.querySelector<HTMLAnchorElement>('.dmunpin')?.addEventListener('click', e => { e.preventDefault(); unpinDeal(store.tank); recompute(); });
    renderGearDeals(el);
    renderPlantBundles(el);
    renderDealMatch(el, store, P, recompute);
    renderTierBox(el, store, Pe(), recompute);
  }

  /** Gear on sale at specialist stores that fits this build's light, filter, heater, skimmer or CO2 (lane GD, data:
   *  src/data/gear-deals.json). "Price my ... as this" prices that row at the sale price; the row's typical price comes back on undo-pin. */
  function renderGearDeals(el: HTMLElement) {
    const S = store.tank, pinned = pinnedGear(S), offers = gearOffers(S, D!);
    if (!pinned.length && !offers.length) return;
    const link = (d: { url: string; title: string }) => `<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title)}</a>`;
    const box = document.createElement('div');
    box.className = 'dmgear';
    box.innerHTML = pinned.map(d => `<div>Your ${GEAR_SLOT_NAME[d.slot]}: ${link(d)} at ${esc(d.store)}, ${usd(d.price.usd)} on sale (was ${usd(d.price.regularUsd)}), ${esc(gearShip(d).text)}; ${esc(d.asOf)}. <a href="#" data-unpin="${d.slot}">Price a typical one instead</a></div>`).join('')
      + offers.map(d => `<div>On sale, your ${GEAR_SLOT_NAME[d.slot]}: ${link(d)} at ${esc(d.store)}, ${usd(d.price.usd)} (was ${usd(d.price.regularUsd)}), ${esc(gearShip(d).text)}. <a href="#" data-pin="${esc(d.id)}">Price it</a></div>`).join('')
      + `<div style="opacity:.7">Prices ${esc(DEAL_NOTE)}. Links are plain, no affiliate codes.</div>`;
    box.querySelectorAll<HTMLAnchorElement>('[data-pin]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); const d = GEAR_DEALS.find(x => x.id === a.dataset.pin); if (d) { pinGear(store.tank, d); recompute(); }
    }));
    box.querySelectorAll<HTMLAnchorElement>('[data-unpin]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); unpinGear(store.tank, a.dataset.unpin as keyof typeof GEAR_SLOT_NAME); recompute();
    }));
    el.append(box);
  }

  /** Under the minutes figure: the same minutes as a rhythm, and how long the tank can be left (demand/rhythm.ts; information only). */
  function rhythmLine() {
    const r = rhythmOf(D!, store.tank);
    return `<div class="dmrhythm" style="font-size:11px;opacity:.85" title="${esc(rhythmNote(r))}">Rhythm: ${esc(r.text)} <em>(estimate)</em>${r.awayText ? `<br>Can be left: ${esc(r.awayText)}` : ''}</div>`;
  }

  /** Plant packs (lane BS): the pinned pack with a Remove link, and up to 2 packs that cost less than setting up the plants this tank has. */
  function renderPlantBundles(el: HTMLElement) {
    const S = store.tank, pin = pinnedPlantBundle(S), offers = pin ? [] : plantBundleOffers(S, P).slice(0, 2);
    if (!pin && !offers.length) return;
    const box = document.createElement('div');
    box.className = 'dmplants';
    const link = (b: { url: string; retailer: string; name: string }) => `<a href="${esc(b.url)}" target="_blank" rel="noopener">${esc(b.retailer + ' ' + b.name)}</a>`;
    box.innerHTML = (pin ? `<div>Your plants: priced as the ${link(pin)} pack, ${usd(pin.priceUsd)}, ${esc(bundleShip(pin).text)}; ${esc(pin.asOf)}. Plants beyond the pack are priced one by one.${pin.guessed ? ` <i>Guessed: ${esc(pin.guessed)}</i>` : ''} <a href="#" data-unpackplants>Remove</a></div>` : '')
      + offers.map((o, i) => `<div>Plant pack: ${link(o.bundle)} ${usd(o.bundle.priceUsd)}${o.bundle.regularUsd ? ` (was ${usd(o.bundle.regularUsd)})` : ''}, ${esc(o.shipText)}: covers ${o.covered} of your plants, <b>saves about ${usd(o.savingUsd)}</b>; ${esc(o.bundle.asOf)}.${o.bundle.guessed ? ` <i>Guessed: ${esc(o.bundle.guessed)}</i>` : ''} <a href="#" data-packplants="${i}">Apply</a></div>`).join('')
      + `<div style="opacity:.7">Plant prices ${esc(DEAL_NOTE)}. ${esc(NOT_SPONSORED)}.</div>`;
    box.querySelector<HTMLAnchorElement>('[data-unpackplants]')?.addEventListener('click', e => { e.preventDefault(); unpinPlantBundle(S); recompute(); });
    box.querySelectorAll<HTMLAnchorElement>('[data-packplants]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); pinPlantBundle(S, offers[+a.dataset.packplants!].bundle); recompute(); }));
    el.append(box);
  }

  function row(b: typeof BARS[number], L: LimitState) {
    const el = document.createElement('div'), st = L[b.bar];
    el.className = 'dmrow' + (st.over ? ' over' : '') + (open === b.bar ? ' sel' : '');
    const max = b.bar === 'risk' ? 10 : Math.max(st.value * 1.3, (st.limit ?? 0) * 1.1, 1);
    const x = (v: number) => `${Math.min(100, Math.max(0, v / max * 100)).toFixed(1)}%`;
    let value: string, range: string, track: string;
    if (b.bar !== 'risk') {
      const per = b.bar === 'setup' || b.bar === 'upkeep' ? usd : (v: number) => `${Math.round(v)} min`;
      value = per(st.value); range = '';
      track = `<i class="dmmean" style="left:${x(st.value)}"></i>` + (st.limit !== undefined ? `<i class="dmlim" style="left:${x(st.limit)}"></i>` : '');
      el.title = `${b.tip}
Expected ${per(st.value)}.${st.limit !== undefined ? `
Your limit: ${per(st.limit)}.` : ''}`;
    } else {
      const r = L.risk;
      value = `${D!.totals.risk.toFixed(1)} / 10`; range = r.label === 'safe' ? 'easy' : r.label; // the bar reads as difficulty (Nathan 2026-10-21): safe = easy
      track = `<i class="dmz" style="left:0;width:30%"></i><i class="dmz m" style="left:30%;width:30%"></i><i class="dmz d" style="left:60%;width:40%"></i><i class="dmmean" style="left:${x(D!.totals.risk)}"></i>`;
      el.title = `${b.tip}
Relative to your stated experience (see Your situation).`;
    }
    const base = B ? (b.bar === 'risk' ? B.totals.risk : b.bar === 'setup' ? B.totals.setupUsd : b.bar === 'upkeep' ? B.totals.upkeepUsdMo : B.totals.minPerWeek) : undefined, chip = chips[b.bar];
    if (base !== undefined) track += `<i class="dmbase" style="left:${x(base)}" title="Without the animals"></i>`;
    const dtxt = chip && chip.until > Date.now() ? `<span class="dmchg ${chip.d > 0 ? 'up' : 'down'}">${chip.d > 0 ? '+' : '−'}${b.bar === 'risk' ? Math.abs(chip.d).toFixed(1) : b.bar === 'minutes' ? `${Math.round(Math.abs(chip.d))} min` : usd(Math.abs(chip.d))}</span>` : '';
    el.innerHTML = `<div class="dmtop"><span class="dmname">${b.title}</span><b class="dmval">${esc(value)}</b>${dtxt}<span class="dmrange">${esc(range)}</span></div><div class="dmtrack">${track}</div>${b.bar === 'minutes' ? rhythmLine() : ''}`;
    el.onclick = () => { open = open === b.bar ? null : b.bar; render(); };
    return el;
  }

  function fillDrill(bar: Bar) {
    const dr = drivers(D!, P, bar, 6), S = store.tank, unit = bar === 'setup' || bar === 'upkeep' ? usd : (v: number) => (bar === 'risk' ? v.toFixed(1) : `${Math.round(v)} min`);
    const head = BARS.find(b => b.bar === bar)!.title;
    let h = `<div class="dmdt">What drives “${head}”</div>`;
    for (const r of dr) {
      const sw = r.key.startsWith('animal:') || r.key.startsWith('plant:') ? swapsFor(S, P, r.key, bar, {}, 2) : [];
      h += `<div class="dmitem"><span>${esc(r.label)}${r.n > 1 ? ` ×${r.n}` : ''}</span><b>${unit(r.mean)}</b><span></span></div>`;
      for (const s of sw) h += `<div class="dmswap">${s.kind === 'remove' ? 'Leave them out' : `Swap for <b>${esc(s.to)}</b>`}: ${eff(s.delta)}</div>`;
    }
    if (D!.warnings.length && bar === 'risk') h += `<div class="dmdt">Why</div>` + D!.warnings.slice(0, 8).map(w => `<div class="dmwarn">${esc(w)}</div>`).join('');
    drill.innerHTML = h || '<div class="hint">Nothing in this tank adds to it.</div>';
  }
  const eff = (d: { setup: number; upkeep: number; minutes: number; risk: number }) => [
    `set-up ${sgn(d.setup, usd)}`, `upkeep ${sgn(d.upkeep, usd)}/mo`, `time ${sgn(d.minutes, fmtMinDelta)}`, `risk ${sgn(d.risk, v => v.toFixed(1))}`].join(' · ');
  const sgn = (v: number, f: (n: number) => string) => (f(Math.abs(v)).replace(/[^0-9.]/g, '').replace(/^0+(\.0+)?$/, '') === '' ? 'same' : (v < 0 ? '−' : '+') + f(Math.abs(v)));

  // ---- limits and situation forms
  const lim = q('.dmlimits'), sit = q('.dmsit');
  function limits() {
    const C: Constraints = store.tank.constraints ?? constraintsFromLimits(P.limits), L = P.limits, sp = store.tank.layout.space;
    const capRow = (id: string, label: string, c: Cap | undefined, step: number, unit: string) =>
      `<label class="dmcap"><input type="checkbox" id="${id}On" ${c?.on ? 'checked' : ''}> ${label} <input type="number" min="0" step="${step}" id="${id}" value="${c?.value ?? ''}" ${c?.on ? '' : 'disabled'}> ${unit}</label>`;
    lim.innerHTML = `<div class="hint">Switch a guardrail on to check this tank against it. A limit that is off is never held against the build; its cost and time still show above.</div>`
      + capRow('dmSetup', 'Set-up cost under', C.startupUsd, 10, '$')
      + capRow('dmMonthly', 'Upkeep under', C.monthlyUsd, 5, '$ a month')
      + `<label class="dmcap"><input type="checkbox" id="dmSpaceOn" ${C.space?.on !== false && sp ? 'checked' : ''} ${sp ? '' : 'disabled'}> Fits my space ${sp ? '' : '<i>(set your space on the fullness tile first)</i>'}</label>
      <label>Difficulty <select id="dmRisk"><option value="any">no limit</option><option value="moderate">moderate at most</option><option value="safe">easy only</option></select></label>
      <label>Care effort (advice only) <select id="dmEffort"><option value="">any</option><option value="low">low</option><option value="medium">medium</option><option value="high">high</option></select></label>
      <label>Experience (advice only) <select id="dmExp"><option value="">not said</option>${SKILL.map((t, i) => `<option value="${i}">${t}</option>`).join('')}</select></label>`;
    (q('#dmRisk') as HTMLSelectElement).value = L.risk ?? 'any'; (q('#dmEffort') as HTMLSelectElement).value = C.effort ?? ''; (q('#dmExp') as HTMLSelectElement).value = experienceOn() ? String(getExperience().levels.fundamentals) : '';
    const START: Record<string, number> = { dmSetup: 300, dmMonthly: 40 }; // what a newly switched-on limit starts at
    const cap = (id: string, prev?: Cap): Cap | undefined => {
      const on = (q(`#${id}On`) as HTMLInputElement).checked, v = (q('#' + id) as HTMLInputElement).value;
      return v === '' ? (on ? { on: true, value: prev?.value || START[id] } : undefined) : { on, value: Math.max(0, +v) || START[id] };
    };
    const change = () => {
      const c: Constraints = {}, s = cap('dmSetup', C.startupUsd), m = cap('dmMonthly', C.monthlyUsd);
      if (s) c.startupUsd = s; if (m) c.monthlyUsd = m;
      if (sp || C.space) c.space = { on: (q('#dmSpaceOn') as HTMLInputElement).checked };
      const ef = (q('#dmEffort') as HTMLSelectElement).value, ex = (q('#dmExp') as HTMLSelectElement).value;
      if (ef) c.effort = ef as Constraints['effort'];
      setAllLevels(ex === '' ? undefined : +ex as Level); P.skill = profileSkill(); // P10: the old control = one answer for every area; 'not said' = the constraint off
      const risk = (q('#dmRisk') as HTMLSelectElement).value as NonNullable<UserProfile['limits']['risk']>;
      const out = parseConstraints(c) ?? {}; // an empty set is still "this tank has guardrails, all off"
      // P5: the brief holds the caps, the space switch, the effort and the difficulty limit; the tank's guardrails stay the engine's copy of them
      store.edit(t2 => { t2.constraints = out; t2.brief = setHome(withCaps(t2.brief, out), { risk: risk === 'any' ? undefined : risk }); }, { coalesce: 'guardrails' });
      P = load(store.tank.brief);
      rememberLastUsed(out); limits(); render();
    };
    lim.querySelectorAll('input,select').forEach(e => e.addEventListener('change', change));
  }
  function situation() {
    sit.innerHTML = `<label><input type="checkbox" id="dmExpOn" ${getExperience().on ? 'checked' : ''}> Count my experience <i>(off: figures are for an average keeper, and nothing is grayed for it)</i></label>` + DOMAIN_LABEL.filter(([k]) => !(aquariumOnly() && k === 'terrarium')).map(([k, name]) => `<label>${name} <select data-sk="${k}" ${getExperience().on ? '' : 'disabled'}>${SKILL.map((s, i) => `<option value="${i}" ${getExperience().levels[k] === i ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`).join('')
      + `<label>Water for changes <select id="dmWater">${(['tap', 'well', 'bought-ro', 'own-ro'] as const).map(w => `<option value="${w}" ${P.waterSource === w ? 'selected' : ''}>${{ tap: 'Tap', well: 'Well', 'bought-ro': 'Bought RO water', 'own-ro': 'My own RO unit' }[w]}</option>`).join('')}</select></label>
      <label>Electricity <input type="number" id="dmKwh" min="0" step="0.01" placeholder="US average" value="${P.kwhUsd ?? ''}"> $ per kWh</label>
      <div class="hint">Left off, figures are for an average keeper (some experience). On, each answer changes the difficulty and money figures and grays animals, plants and gear that are beyond it.</div>`;
    const change = () => {
      const water = (q('#dmWater') as HTMLSelectElement).value as Home['water'], kwh = (q('#dmKwh') as HTMLInputElement).value; // read first: setAreaLevel below can re-render this form from the old profile
      const wasOn = getExperience().on, nowOn = (q('#dmExpOn') as HTMLInputElement).checked;
      if (wasOn !== nowOn) setExperienceOn(nowOn); else sit.querySelectorAll<HTMLSelectElement>('select[data-sk]').forEach(s => setAreaLevel(s.dataset.sk as Area, +s.value as Level));
      P.skill = profileSkill();
      saveHome({ water, kwhUsd: kwh === '' ? undefined : +kwh });
      P = load(store.tank.brief); situation(); recompute();
    };
    sit.querySelectorAll('input,select').forEach(e => e.addEventListener('change', change));
  }
  limits(); situation(); limitsReady = true;
  onExperience(() => { P.skill = profileSkill(); if (limitsReady) { situation(); recompute(); } }); // the other experience controls write the same store
  recompute();
  /** Set some limits from outside (the care slider's shortcut): saved, the form and the bars follow. */
  const setLimits = (l: Partial<UserProfile['limits']>) => {
    const { upkeep: up0, risk: rk0 } = l, c0 = constraintsFromLimits({ upkeep: up0 });   // R137: care time is never a limit
    store.edit(t => { // P5: a shortcut is a brief edit
      let b = t.brief; if (rk0 !== undefined) b = setHome(b, { risk: rk0 === 'any' ? undefined : rk0 });
      if (up0 !== undefined) { const k = capsOf(b); b = withCaps(b, { ...k, ...(up0 !== undefined ? { monthlyUsd: c0.monthlyUsd ?? { on: false, value: k.monthlyUsd?.value ?? 0 } } : {}) }); }
      t.brief = b;
    }, { coalesce: 'guardrails' });
    P = load(store.tank.brief);
    if (store.tank.constraints) { // this tank has guardrails: the shortcut moves its time and upkeep caps too
      const { upkeep } = l, c = constraintsFromLimits({ upkeep });
      store.edit(t => { const k = { ...t.constraints }; if (upkeep !== undefined) k.monthlyUsd = c.monthlyUsd ?? { on: false, value: k.monthlyUsd?.value ?? 0 }; t.constraints = k; }, { coalesce: 'guardrails' });
    }
    limits(); render();
  };
  return { recompute, setLimits, profile: Pe, state: () => (D ? { demand: D, limits: limitState(D, Pe()) } : null) };
}
