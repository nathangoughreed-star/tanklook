// PE1 live check (R296, 2026-12-06): headless Chrome over CDP against the LIVE site (default https://tanklook.com/). Each scene in research/screens/PE1/scenes/
// (written by `GEN_PE1_SCENES=1 npx vitest run test/pe1LiveScenes.test.ts`) is put into a fresh profile's autosave slot, the page is reloaded and the Habitat
// check or the Plants panel is read; one extra flow runs the real start path (From an animal I want: goldfish, then Discover > Fill Plants).
// Writes research/screens/PE1/<scene>-*.png and research/screens/PE1/live-results.json (text read + pass/fail per item).
//   node scripts/pe1-live-shots.mjs [sceneName ...]      (names: the scene files, plus discover-fill-goldfish)
import { tempProfile } from './lib/temp-profile.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', URL = process.env.URL ?? 'https://tanklook.com/', OUT = 'research/screens/PE1', SC = OUT + '/scenes';
mkdirSync(OUT, { recursive: true });
const all = [...readdirSync(SC).filter(f => f.endsWith('.json') && f !== 'expected.json').map(f => f.replace('.json', '')), 'discover-fill-goldfish'];
const names = process.argv.slice(2).length ? process.argv.slice(2) : all;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function session(fn) {
  const PORT = 9300 + Math.floor(Math.random() * 600);
  const ch = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--window-size=1400,900', '--user-data-dir=' + (tempProfile('pe1-chrome-' + Date.now())), '--no-first-run', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'], { stdio: 'ignore' });
  try {
    let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch { /* starting */ } await sleep(500); }
    const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
    let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
    const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 80) + ' => ' + JSON.stringify(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text).slice(0, 200)); return r.result.result?.value; };
    const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${OUT}/${f}.png`, Buffer.from(r.result.data, 'base64')); };
    await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
    return await fn({ send, ev, shot });
  } finally { ch.kill(); }
}
const clickText = (ev, re, sel = 'button') => ev(`[...document.querySelectorAll('${sel}')].find(b => ${re}.test(b.innerText.trim()))?.click() ?? null`);
const openAll = ev => ev(`document.querySelectorAll('details').forEach(d => { d.open = true; }); true`);
const load = async (send, ev, scene) => {
  await send('Page.navigate', { url: URL + '?v=' + Date.now() }); await sleep(9000);
  if (scene) { await ev(`localStorage.setItem('tanklook.scene', ${JSON.stringify(scene)}); true`); await send('Page.navigate', { url: URL + '?v=' + Date.now() }); await sleep(12000); } else await sleep(3000);
};

/** the scenes: which view to read and what a pass looks like */
const SPEC = {
  'eater-goldfish': { view: 'habitat', pass: t => /will be eaten or uprooted/.test(t) && /Anubias and Java fern tied to wood or rock/.test(t), want: 'one Caution: the goldfish eat or uproot sword, Vallisneria and Cryptocoryne, naming anubias, Java fern and floaters as the ones that last' },
  'eater-oscar': { view: 'habitat', pass: t => /Oscar digs up rooted plants/.test(t) && /will be eaten or uprooted/.test(t), want: 'one Caution: the oscar digs up the sword and stem plant' },
  'eater-goldfish-safe': { view: 'habitat', pass: t => !/eaten or uprooted/.test(t), want: 'no eaten-or-uprooted line with only anubias, Java fern and frogbit' },
  'control-cpo': { view: 'habitat', pass: t => !/eaten or uprooted/.test(t), want: 'no line for a dwarf crayfish with sword and crypt' },
  'control-mystery-molly': { view: 'habitat', pass: t => !/eaten or uprooted/.test(t), want: 'no line for mystery snails and mollies with plants' },
  'shade-bright': { view: 'habitat', pass: t => !/too bright/i.test(t), want: 'no "too bright" Caution for anubias, Java fern and Cryptocoryne at about 230 PAR' },
  'gate-amazonia': { view: 'plants', pass: t => { const i = t.indexOf('Dwarf hairgrass', t.indexOf('FOREGROUND AND CARPET')); return i > 0 && !/needs sand, fine gravel or soil/.test(t.slice(i, i + 260)); }, want: 'with "show plants that fit" on, Dwarf hairgrass is offered on ADA Aqua Soil Amazonia' },
  'gate-pea': { view: 'plants', pass: t => { const i = t.indexOf('Dwarf hairgrass', t.indexOf('FOREGROUND AND CARPET')); return i > 0 && /needs sand, fine gravel or soil to root in/.test(t.slice(i, i + 360)); }, want: 'with "show plants that fit" on, Dwarf hairgrass is greyed on pea gravel: "needs sand, fine gravel or soil to root in"' },
};

const results = {};
for (const name of names) {
  try {
    if (name === 'discover-fill-goldfish') {
      results[name] = await session(async ({ send, ev, shot }) => {
        await load(send, ev, null);
        await clickText(ev, /From an animal I want/); await sleep(2500);
        await ev(`(() => { const i = [...document.querySelectorAll('button')].find(b => b.ariaLabel === 'Fancy goldfish: details'); let r = i; while (r && ![...r.querySelectorAll('button')].some(b => /^Add/.test(b.innerText.trim()))) r = r.parentElement; [...r.querySelectorAll('button')].find(b => /^Add/.test(b.innerText.trim())).click(); return true; })()`); await sleep(1500);
        await clickText(ev, /Plan a tank/i); await sleep(5000);
        await clickText(ev, /Make it mine/i); await sleep(3000);
        await clickText(ev, /^Discover$/, 'nav button, button'); await sleep(3000);
        await clickText(ev, /^Fill only the gaps/); await sleep(3000);
        await clickText(ev, /^Fill Plants/); await sleep(25000);
        const text = await ev(`document.body.innerText`); await shot('discover-fill-goldfish');
        const adds = (text.match(/Adds plants:[^\n]*/g) ?? []);
        return { adds, textTail: text.slice(-1200), pass: adds.length > 0 && adds.every(a => !/Ludwigia|Red stem|Rotala|Stem plant|Crypt|sword|Vallisneria|carpet|hairgrass/i.test(a)), want: 'Fill Plants for a goldfish tank proposes only anubias, Java fern and floaters (the eaten-plant rule)' };
      });
    } else {
      const spec = SPEC[name]; if (!spec || !existsSync(`${SC}/${name}.json`)) throw new Error('no scene ' + name);
      results[name] = await session(async ({ send, ev, shot }) => {
        await load(send, ev, readFileSync(`${SC}/${name}.json`, 'utf8'));
        await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
        await clickText(ev, /Just look around/); await sleep(500);
        let text, extra;
        if (spec.view === 'plants') {
          await clickText(ev, /^Plants$/, 'nav button, button'); await sleep(2500); await openAll(ev); await sleep(800);
          text = await ev(`document.body.innerText`); await shot(`${name}-plants`);
        } else {
          await ev(`document.querySelector('button[aria-label="Habitat check"]')?.click() ?? [...document.querySelectorAll('button')].find(b => /^Habitat/.test(b.textContent.trim()))?.click()`); await sleep(2500);
          await openAll(ev); await sleep(800);
          await ev(`(() => { const c = [...document.querySelectorAll('details.concern')]; (c.find(d => /eaten or uprooted|bright/i.test(d.textContent)) ?? c[0])?.scrollIntoView({ block: 'center' }); return true; })()`); await sleep(500);
          text = await ev(`(document.querySelector('[role=dialog], aside.drawer, .drawer, dialog[open]') ?? document.body).innerText`); await shot(`${name}-habitat`);
          if (name === 'shade-bright') { await clickText(ev, /^Plants$/, 'nav button, button'); await sleep(2500); await openAll(ev); extra = await ev(`(document.body.innerText.match(/Tank: light [^\\n]*/)||[''])[0]`); await shot('shade-bright-plants'); }
        }
        const concerns = (text.match(/[^\n]*(eaten or uprooted|too bright)[^\n]*/gi) ?? []);
        const row = spec.view === 'plants' ? text.slice(text.indexOf('Dwarf hairgrass', text.indexOf('FOREGROUND AND CARPET')), text.indexOf('MIDGROUND')).split(String.fromCharCode(10)).join(' | ') : undefined;
        return { want: spec.want, pass: !!spec.pass(text), concerns, ...(row ? { hairgrassRow: row } : {}), ...(extra ? { plantsPanelLight: extra } : {}), textTail: text.length > 3000 ? text.slice(0, 3000) : text };
      });
    }
    console.log(JSON.stringify({ name, pass: results[name].pass }));
  } catch (e) { results[name] = { error: String(e.message ?? e), pass: false }; console.log(JSON.stringify({ name, error: results[name].error })); }
}
writeFileSync(`${OUT}/live-results.json`, JSON.stringify(results, null, 1));
process.exit(0);
