// PV1 probe: runs the candidate price-reading approaches on ONE shared sample (data/sample.json). Read-only measurement; it changes no
// app data. Public product pages only, no login, no CAPTCHA/bot-wall bypass: a bot wall is recorded as 'blocked' and that host is
// STOPPED for that approach. Polite: one request per URL per approach, >= MIN_GAP_MS between requests to the same host, robots.txt
// (User-agent: *) honoured (a disallowed URL is not requested). Headless Chrome only (never the Browser pane), under browserSlot().
//   node research/programs/price-reliability/scripts/probe.mjs [--only a,b,c,d] [--out data/probe-raw.json]
// Run through scripts/lowprio.ps1. Phases: R robots/feeds (c), A plain HTML extraction (a), B headless Chrome render (b), D search recovery (d).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tempProfile } from '../../../../scripts/lib/temp-profile.mjs';
import { browserSlot } from '../../../../scripts/lib/browser-lock.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), DATA = join(HERE, '..', 'data');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const ONLY = (arg('--only', 'r,a,b,d')).split(',');
const OUT = join(HERE, '..', arg('--out', 'data/probe-raw.json'));
const sample = JSON.parse(readFileSync(join(DATA, 'sample.json'), 'utf8'));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'; // the sweep's own plain-fetch UA
const MIN_GAP_MS = 4000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { generated: new Date().toISOString(), robots: {}, a: {}, b: {}, d: {}, c: {} };
const save = () => writeFileSync(OUT, JSON.stringify(out, null, 1));

const lastHit = new Map();
async function polite(host) { const w = (lastHit.get(host) ?? 0) + MIN_GAP_MS - Date.now(); if (w > 0) await sleep(w); lastHit.set(host, Date.now()); }
const money = x => { const n = Number(String(x).replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : undefined; };
const WALL = /captcha|robot check|are you a human|access denied|pardon our interruption|unusual traffic|verify you are human|px-captcha|request blocked|just a moment|attention required|errors\/validateCaptcha|bot detection|incident id/i;

// ---------- extraction (shared by plain HTML and Chrome's rendered HTML) ----------
export function extract(html) {
  const r = { ld: [], meta: [], state: [] };
  const walk = n => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(walk);
    const t = [].concat(n['@type'] ?? []);
    if (t.some(x => /^(Product|ProductGroup|Offer|AggregateOffer)$/.test(x))) {
      const offers = t.some(x => /Offer/.test(x)) ? [n] : [].concat(n.offers ?? []);
      for (const o of offers) { const p = money(o.price ?? o.lowPrice ?? o.priceSpecification?.price); if (p) r.ld.push(p); if (o.offers) walk(o.offers); }
      if (n.hasVariant) walk(n.hasVariant);
    }
    if (n['@graph']) walk(n['@graph']);
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) { try { walk(JSON.parse(m[1])); } catch { /* bad block */ } }
  for (const re of [/(?:product|og):price:amount"\s+content="([\d.,]+)/gi, /content="([\d.,]+)"\s+(?:property|name)="(?:product|og):price:amount/gi, /itemprop="price"\s+content="([\d.,]+)/gi, /content="([\d.,]+)"\s+itemprop="price"/gi]) for (const m of html.matchAll(re)) { const p = money(m[1]); if (p) r.meta.push(p); }
  const keyRe = /"(?:price|salePrice|currentPrice|priceAmount|sellingPrice|offerPrice|finalPrice|special_price|minPrice)"\s*:\s*\{?\s*(?:"(?:amount|value)"\s*:\s*)?"?(\d{1,5}(?:\.\d{1,2})?)"?/g;
  for (const s of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) { if (/ld\+json/.test(s[0].slice(0, 120))) continue; for (const m of s[1].matchAll(keyRe)) { const p = money(m[1]); if (p && !r.state.includes(p)) r.state.push(p); if (r.state.length >= 8) break; } }
  const pick = r.ld.length ? ['ld', r.ld[0]] : r.meta.length ? ['meta', r.meta[0]] : r.state.length ? ['state', r.state[0]] : null;
  return { ...r, layer: pick?.[0] ?? null, price: pick?.[1] ?? null, sweepLike: r.ld[0] ?? r.meta[0] ?? null };
}

// ---------- robots.txt ----------
function parseRobots(txt) {
  const groups = []; let cur = null, sitemaps = [];
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.replace(/#.*/, '').trim(); const i = l.indexOf(':'); if (i < 0) continue;
    const k = l.slice(0, i).toLowerCase(), v = l.slice(i + 1).trim();
    if (k === 'user-agent') { if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); }
    else if (k === 'sitemap') sitemaps.push(v);
    else if ((k === 'disallow' || k === 'allow') && cur) cur.rules.push([k, v]);
  }
  const g = groups.filter(x => x.agents.includes('*')).flatMap(x => x.rules);
  return { rules: g, sitemaps };
}
function robotsAllows(rb, path) {
  if (!rb) return true; let best = null;
  for (const [k, v] of rb.rules) {
    if (!v) continue;
    const re = new RegExp('^' + v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(path) && (!best || v.length > best.v.length || (v.length === best.v.length && k === 'allow'))) best = { k, v };
  }
  return !best || best.k === 'allow';
}
const hostOf = u => new URL(u).host;
async function get(url, ms = 30000) { return fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/xml,application/json' }, redirect: 'follow', signal: AbortSignal.timeout(ms) }); }

// ---------- phase R: robots + feeds (approach c) ----------
async function phaseR() {
  const hosts = [...new Set(sample.map(s => hostOf(s.url)))];
  for (const h of hosts) {
    if (out.c[h]) continue;
    const rec = { host: h, sitemaps: [], shopify: null };
    try { await polite(h); const r = await get(`https://${h}/robots.txt`); rec.robotsStatus = r.status; if (r.ok) { const txt = await r.text(); out.robots[h] = parseRobots(txt); rec.sitemaps = out.robots[h].sitemaps.slice(0, 6); rec.robotsRules = out.robots[h].rules.length; } } catch (e) { rec.robotsError = String(e.message).slice(0, 60); }
    const smUrl = rec.sitemaps[0] ?? `https://${h}/sitemap.xml`;
    try { await polite(h); const r = await get(smUrl); rec.sitemapStatus = r.status; if (r.ok) { const x = (await r.text()).slice(0, 400000); rec.sitemapUrl = smUrl; rec.sitemapLocs = (x.match(/<loc>/g) ?? []).length; rec.sitemapIsIndex = /<sitemapindex/.test(x); rec.sitemapHasLastmod = /<lastmod>/.test(x); rec.sitemapHasPrice = /price/i.test(x); rec.sitemapSample = (x.match(/<loc>([^<]+)/g) ?? []).slice(0, 3).map(s => s.slice(5)); } } catch (e) { rec.sitemapError = String(e.message).slice(0, 60); }
    const ex = sample.find(s => hostOf(s.url) === h && /\/products\/[^/]+\/?$/.test(new URL(s.url).pathname));
    if (ex) { try { await polite(h); const u = new URL(ex.url); const r = await get(u.origin + u.pathname.replace(/\/$/, '') + '.js'); rec.shopify = { status: r.status, json: /json/.test(r.headers.get('content-type') ?? '') }; if (r.ok && rec.shopify.json) { const j = await r.json(); rec.shopify.price = (j.variants ?? [])[0]?.price / 100; rec.shopify.hasCompareAt = (j.variants ?? []).some(v => v.compare_at_price); } } catch (e) { rec.shopify = { error: String(e.message).slice(0, 60) }; } }
    out.c[h] = rec; save(); console.log('R', h, rec.robotsStatus, rec.sitemapStatus, rec.sitemapLocs ?? '', rec.shopify?.status ?? '');
  }
}

// ---------- phase A: plain HTML extraction (approach a) ----------
const interleave = list => { const by = new Map(); for (const s of list) (by.get(hostOf(s.url)) ?? by.set(hostOf(s.url), []).get(hostOf(s.url))).push(s); const o = []; while ([...by.values()].some(v => v.length)) for (const v of by.values()) if (v.length) o.push(v.shift()); return o; };
async function phaseA() {
  const blocked = new Set();
  for (const s of interleave(sample)) {
    if (out.a[s.id]) continue; const h = hostOf(s.url), rec = { id: s.id, host: h };
    if (!robotsAllows(out.robots[h], new URL(s.url).pathname + new URL(s.url).search)) rec.result = 'robots-disallowed';
    else if (blocked.has(h)) rec.result = 'skipped-host-blocked';
    else {
      await polite(h); const t0 = Date.now();
      try {
        const r = await get(s.url); const html = await r.text(); rec.ms = Date.now() - t0; rec.http = r.status; rec.bytes = html.length; rec.finalUrl = r.url; rec.title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1]?.trim().slice(0, 90);
        const home = new URL(r.url).pathname === '/' && new URL(s.url).pathname !== '/';
        if ([403, 412, 429, 503].includes(r.status) || (WALL.test(html.slice(0, 20000)) && !extract(html).price)) { rec.result = 'blocked'; blocked.add(h); }
        else if (r.status === 404 || r.status === 410) rec.result = 'dead';
        else if (home) rec.result = 'dead-redirect-home';
        else { const x = extract(html); Object.assign(rec, { ld: x.ld.slice(0, 5), meta: x.meta.slice(0, 5), state: x.state.slice(0, 8), layer: x.layer, price: x.price, sweepLikePrice: x.sweepLike }); rec.result = x.price ? 'price' : 'no-price'; }
      } catch (e) { rec.result = 'error'; rec.error = String(e.message).slice(0, 80); rec.ms = Date.now() - t0; }
    }
    out.a[s.id] = rec; save(); console.log('A', s.id, h, rec.result, rec.price ?? '', rec.ms ?? '');
  }
}

// ---------- phase B: headless Chrome render (approach b) ----------
async function phaseB(key = 'b', ids = null, settle = 5000) {
  out[key] = out[key] ?? {};
  const release = await browserSlot('PV1-probe');
  const PORT = 9377 + Math.floor(Math.random() * 40);
  const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1280,900', '--user-data-dir=' + tempProfile('pv1-chrome-'), '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  try {
    let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch { /* wait */ } await sleep(500); }
    const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    let id = 0; const pend = new Map(); const listeners = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else listeners.forEach(f => f(d)); };
    const send = (method, params = {}, ms = 30000) => new Promise((res, rej) => { const i = ++id; const t = setTimeout(() => { pend.delete(i); rej(new Error('cdp timeout ' + method)); }, ms); pend.set(i, d => { clearTimeout(t); res(d); }); ws.send(JSON.stringify({ id: i, method, params })); });
    await send('Page.enable'); await send('Network.enable');
    const IN_PAGE = `(() => { const fig = t => (t.match(/\\$\\s?\\d[\\d,]*(?:\\.\\d\\d)?/g) ?? []).map(x => Number(x.replace(/[^0-9.]/g, ''))); const h1 = document.querySelector('h1')?.innerText?.slice(0, 120) ?? null;
      const sel = [...document.querySelectorAll('[itemprop=price],[data-testid*=price i],[data-test*=price i],[class*=price i],[id*=price i]')].filter(e => e.offsetParent !== null && !e.closest('[class*=related i],[class*=recommend i],[class*=carousel i],footer')).map(e => ({ t: e.innerText.slice(0, 40), struck: getComputedStyle(e).textDecorationLine.includes('line-through') })).filter(x => /\\$\\s?\\d/.test(x.t));
      const prim = sel.filter(x => !x.struck).map(x => fig(x.t)[0]).filter(Boolean);
      const body = document.body?.innerText ?? ''; return { h1, title: document.title.slice(0, 90), figs: fig(body).slice(0, 10), primary: prim.slice(0, 3), bodyLen: body.length, wall: ${WALL.toString()}.test((document.title + ' ' + body.slice(0, 1500))), html: document.documentElement.outerHTML.slice(0, 3000000) }; })()`;
    const blocked = new Set();
    for (const s of interleave(sample.filter(x => !ids || ids.includes(x.id)))) {
      if (out[key][s.id]) continue; const h = hostOf(s.url), rec = { id: s.id, host: h };
      if (!robotsAllows(out.robots[h], new URL(s.url).pathname + new URL(s.url).search)) rec.result = 'robots-disallowed';
      else if (blocked.has(h)) rec.result = 'skipped-host-blocked';
      else {
        await polite(h); const t0 = Date.now(); let docStatus = null;
        const on = d => { if (d.method === 'Network.responseReceived' && d.params.type === 'Document' && docStatus === null) docStatus = d.params.response.status; };
        listeners.push(on);
        try {
          await send('Page.navigate', { url: s.url }); let loaded = false; const lt = Date.now();
          while (Date.now() - lt < 30000 && !loaded) { await sleep(500); const r = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }, 10000).catch(() => null); loaded = r?.result?.result?.value === 'complete'; }
          rec.loadMs = Date.now() - t0; if (settle <= 5000) await sleep(settle); else { for (let w = 0; w < settle; w += 1000) { await sleep(1000); const f = await send('Runtime.evaluate', { expression: "[...document.querySelectorAll('.product-info-main [class*=price i], [data-price-type], [itemprop=price]')].some(e => /\\$\\s?\\d{2,}/.test(e.innerText || ''))", returnByValue: true }, 10000).catch(() => null); if (f?.result?.result?.value) break; } } // settle for client-rendered prices (B2: poll up to `settle` ms for a $ figure in a price element)
          const r = await send('Runtime.evaluate', { expression: IN_PAGE, returnByValue: true }, 30000); const v = r.result?.result?.value;
          rec.ms = Date.now() - t0; rec.http = docStatus; if (!v) throw new Error('no page value');
          Object.assign(rec, { h1: v.h1, title: v.title, visibleFigs: v.figs, primaryVisible: v.primary, bodyLen: v.bodyLen });
          const x = extract(v.html); Object.assign(rec, { ld: x.ld.slice(0, 5), meta: x.meta.slice(0, 5), state: x.state.slice(0, 8), layer: x.layer, structuredPrice: x.price });
          const cantFind = /can.?t find that page|page not found|404|no longer available|doesn.?t exist/i.test((v.h1 ?? '') + ' ' + v.title);
          if ([403, 412, 429, 503].includes(docStatus) || (v.wall && !x.price && !v.figs.length)) { rec.result = 'blocked'; blocked.add(h); }
          else if (docStatus === 404 || docStatus === 410 || cantFind) rec.result = 'dead';
          else if (new URL(s.url).pathname !== '/' && (await send('Runtime.evaluate', { expression: 'location.pathname', returnByValue: true })).result.result.value === '/') rec.result = 'dead-redirect-home';
          else { rec.price = x.price ?? v.primary[0] ?? null; rec.priceFrom = x.price ? x.layer : v.primary[0] ? 'visible-selector' : null; rec.result = rec.price ? 'price' : 'no-price'; }
        } catch (e) { rec.result = 'error'; rec.error = String(e.message).slice(0, 80); rec.ms = Date.now() - t0; }
        listeners.splice(listeners.indexOf(on), 1);
        await send('Page.navigate', { url: 'about:blank' }).catch(() => {});
      }
      out[key][s.id] = rec; save(); console.log(key.toUpperCase(), s.id, h, rec.result, rec.price ?? '', rec.ms ?? '');
    }
    ws.close();
  } finally { try { ch.kill(); } catch { /* gone */ } release(); }
}

// ---------- phase D: dead-link recovery by retailer search (approach d) ----------
const SEARCH = {
  'fishtanksdirect.com': q => `https://fishtanksdirect.com/search.php?search_query=${encodeURIComponent(q)}`,
  'www.petsmart.com': q => `https://www.petsmart.com/search?q=${encodeURIComponent(q)}`,
  'www.petco.com': q => `https://www.petco.com/shop/en/petcostore/s/${encodeURIComponent(q)}`,
  'shop.reptifiles.com': q => `https://shop.reptifiles.com/search?q=${encodeURIComponent(q)}`,
  'www.bulkreefsupply.com': q => `https://www.bulkreefsupply.com/catalogsearch/result/?q=${encodeURIComponent(q)}`,
  'www.amazon.com': q => `https://www.amazon.com/s?k=${encodeURIComponent(q)}`,
  'www.zenhabitats.com': q => `https://www.zenhabitats.com/search?q=${encodeURIComponent(q)}`,
};
const STOP = new Set(['the', 'and', 'with', 'for', 'in', 'gal', 'gallon', 'aquarium', 'tank', 'kit', 'glass', 'rated', 'of', 'a']);
const toks = s => (s.toLowerCase().replace(/[^a-z0-9.]+/g, ' ').split(' ').filter(t => t && !STOP.has(t)));
async function phaseD() {
  const dead = sample.filter(s => s.stratum.startsWith('dead'));
  for (const s of dead) {
    if (out.d[s.id]) continue; const h = hostOf(s.url), rec = { id: s.id, host: h };
    // the product name comes from the catalogue, not from the dead URL; a size token keeps a 50 gal from matching a 72 gal
    const name = [s.brand, s.line].filter(Boolean).join(' ') + (s.rated_gal ? ` ${s.rated_gal} gallon` : ''); rec.query = name;
    const tpl = SEARCH[h];
    if (!tpl) rec.result = 'no-search-template';
    else {
      await polite(h); const t0 = Date.now(); const su = tpl(name); rec.searchUrl = su;
      try {
        if (!robotsAllows(out.robots[h], new URL(su).pathname + new URL(su).search)) { rec.result = 'robots-disallowed-search'; }
        else {
          const r = await get(su); const html = await r.text(); rec.http = r.status; rec.ms = Date.now() - t0;
          if ([403, 412, 429, 503].includes(r.status) || (WALL.test(html.slice(0, 20000)) && html.length < 60000)) rec.result = 'blocked';
          else {
            const qt = toks(name), size = String(s.rated_gal ?? ''), cands = new Map();
            for (const m of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]{0,400}?)<\/a>/gi)) {
              let href; try { href = new URL(m[1].replace(/&amp;/g, '&'), su); } catch { continue; } if (href.host !== h || href.pathname === '/' || /search|cart|login|account|\/c\/|category|collections\/?$/i.test(href.pathname)) continue;
              const text = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); const tt = toks(text + ' ' + decodeURIComponent(href.pathname.replace(/[-_/]/g, ' '))); if (!text && !tt.length) continue;
              const hit = qt.filter(t => tt.includes(t)).length / Math.max(1, qt.length); const sizeOk = !size || tt.includes(size) || new RegExp(`\\b${size}\\b`).test(text);
              const prev = cands.get(href.pathname); const score = hit * (sizeOk ? 1 : 0.5); if (!prev || score > prev.score) cands.set(href.pathname, { url: href.origin + href.pathname, text: text.slice(0, 90), score: Math.round(score * 100) / 100, sizeOk });
            }
            const top = [...cands.values()].sort((a, b) => b.score - a.score).slice(0, 3); rec.candidates = top; rec.nCandidates = cands.size;
            if (top[0] && top[0].score >= 0.5) {
              await polite(h); const c = await get(top[0].url); const ch = await c.text(); const x = extract(ch); rec.candidateHttp = c.status; rec.candidatePrice = x.price; rec.candidateLayer = x.layer; rec.result = x.price ? 'candidate-with-price' : 'candidate-no-price';
            } else rec.result = 'no-candidate';
            rec.msTotal = Date.now() - t0;
          }
        }
      } catch (e) { rec.result = 'error'; rec.error = String(e.message).slice(0, 80); }
    }
    out.d[s.id] = rec; save(); console.log('D', s.id, h, rec.result, rec.candidates?.[0]?.text ?? '', rec.candidatePrice ?? '');
  }
}

// D2: the same dead set with a fairer query (brand + line exactly as catalogued, no invented gallon count) and Shopify's public
// /search/suggest.json for Shopify shops; only hosts whose robots.txt allows the search path (checked inside) are touched.
async function phaseD2() {
  out.d2 = out.d2 ?? {};
  for (const s of sample.filter(x => x.stratum.startsWith('dead'))) {
    if (out.d2[s.id]) continue; const h = hostOf(s.url), rec = { id: s.id, host: h, query: [s.brand, s.line].filter(Boolean).join(' ') };
    const shop = /reptifiles|zenhabitats/.test(h); const su = shop ? `https://${h}/search/suggest.json?q=${encodeURIComponent(rec.query)}&resources[type]=product&resources[limit]=5` : (SEARCH[h] ?? (() => null))(rec.query);
    if (!su) rec.result = 'no-search-template';
    else if (!robotsAllows(out.robots[h], new URL(su).pathname + new URL(su).search)) rec.result = 'robots-disallowed-search';
    else {
      await polite(h); const t0 = Date.now();
      try {
        const r = await get(su); rec.http = r.status; rec.ms = Date.now() - t0;
        if (shop && r.ok) { const j = await r.json(); const ps = j.resources?.results?.products ?? []; rec.candidates = ps.slice(0, 5).map(p => ({ url: `https://${h}${p.url.split('?')[0]}`, text: p.title.slice(0, 90), price: Number(p.price) })); rec.result = ps.length ? 'candidates' : 'no-candidate'; }
        else if ([403, 412, 429, 503].includes(r.status)) rec.result = 'blocked'; else { const html = await r.text(); rec.result = WALL.test(html.slice(0, 20000)) ? 'blocked' : 'no-parse'; }
      } catch (e) { rec.result = 'error'; rec.error = String(e.message).slice(0, 80); }
    }
    out.d2[s.id] = rec; save(); console.log('D2', s.id, h, rec.result, rec.candidates?.[0]?.text ?? '');
  }
}
if (ONLY.includes('r')) await phaseR();
if (ONLY.includes('a')) await phaseA();
if (ONLY.includes('b')) await phaseB();
if (ONLY.includes('b2')) await phaseB('b2', [16, 21], 25000); // exploratory: 2 Bulk Reef Supply pages, up to 25 s for the price to appear
if (ONLY.includes('d')) await phaseD();
if (ONLY.includes('d2')) await phaseD2();
console.log('done ->', OUT);
