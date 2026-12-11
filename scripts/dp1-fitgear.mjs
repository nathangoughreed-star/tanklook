// DP1 block 2: ?fitgear smoke tests on live. Real clicks (dqa-flow). Holds %TEMP%/gb-browser-c38.lock (waits for it, deletes in finally).
// Usage: node scripts/dp1-fitgear.mjs <phase> [--base https://tanklook.com/]   phases: doors | existing | persist | recon
import { join } from 'node:path';
import { existsSync, writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import zlib from 'node:zlib';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const a = process.argv.slice(2), phase = a[0] ?? 'doors';
const base = a.includes('--base') ? a[a.indexOf('--base') + 1] : 'https://tanklook.com/';
const OUT = 'research/qa/DP1'; mkdirSync(OUT, { recursive: true });
const LOCK = join(process.env.TEMP ?? '.', 'gb-browser-c38.lock');
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 600)); };
while (existsSync(LOCK)) await sleep(15000);
writeFileSync(LOCK, 'DP1');
const urlOf = on => base + (on ? '?fitgear' : '');
const habitat = async t => (await t.buttons()).filter(x => /^Habitat|^\$\d/.test(x)).join(' | ');
const gearOf = async (t, dl, name) => {
  const p = await F.downloadScene(t, dl, join(OUT, `${name}.json`)); const s = F.sceneJson(p), T = s.tanks[s.active ?? 0];
  return { lid: T.lid, tech: T.tech, filter: T.filter, heater: T.heater, gear: T.brief?.project?.gear, stockFirst: T.stockFirst, salt: T.water?.salt, water: T.water?.on, digest: F.digest(s).designSha };
};
async function door(label, on, picks, salt) {
  const b = await F.newBrowser('dp1-' + label, OUT), dl = b.downloadDir;
  try {
    const t = await F.openApp(b, urlOf(on), label); await sleep(7000);
    await t.clickText('From an animal I want'); await sleep(2000);
    if (salt) { await t.clickText('^Saltwater'); await sleep(1200); }
    for (const [q, nm] of picks) {
      await t.type('input', q, 'Search animals'); await sleep(1500);
      await t.clickWithin(nm, '^Add'); await sleep(1200);
    }
    await t.clickText('^Plan a tank for these'); await sleep(3500);
    const tag = `${label}-${on ? 'on' : 'off'}`;
    await t.shot(join(OUT, `door-${tag}.jpg`));
    rec(`${tag} header`, await habitat(t));
    rec(`${tag} gear`, await gearOf(t, dl, `door-${tag}`));
    await t.clickText('^Habitat'); await sleep(1500);
    rec(`${tag} habitat text`, flat(await t.text()).slice(0, 1400));
    await t.clickText('^Equipment$'); await sleep(1500);
    rec(`${tag} equipment text`, flat(await t.text()).slice(0, 900));
  } catch (e) { rec(`${label} ${on} ERROR`, e.message); } finally { b.close(); }
}

const heldBack = async t => { await t.clickText('^Animals$'); await sleep(2500); await t.type('input', 'neon', 'Search species'); await sleep(1500);
  const tx = flat(await t.text()); const m = tx.match(/Fits this tank[^/]*\/ ?[^/]*held back|[0-9]+ (?:more )?held back|Nothing here fits[^/]*/gi); const shown = (tx.match(/Add \d+|Add\b/g) ?? []).length;
  await t.clickText('^Done$').catch(() => {}); await sleep(800); return { heldBackText: m, addButtons: shown, snip: tx.slice(tx.indexOf('Fits this tank'), tx.indexOf('Fits this tank') + 420) }; };
const habEnv = async t => { await t.clickText('^Habitat'); await sleep(1500); const tx = flat(await t.text()); const i = tx.indexOf('Environment'); return { header: await habitat(t), environment: tx.slice(i, i + 520) }; };
async function existing(on) {
  const b = await F.newBrowser('dp1-ex', OUT); const tag = on ? 'on' : 'off';
  try {
    const t = await F.openApp(b, urlOf(on), 'ex'); await sleep(7000);
    await F.blankFresh(t); let base0 = null;
    for (const [q, nm] of [['betta', 'Betta'], ['guppy', 'Guppy'], ['zebra danio', 'Zebra danio'], ['cardinal', 'Cardinal tetra']]) {
      try { await F.addSchool(t, q, nm, '^Add'); base0 = q; break; } catch (e) { rec(`ex-${tag} base ${q} failed`, e.message); await t.shot(join(OUT, `ex-${tag}-basefail-${q.replace(/\W/g, '')}.jpg`)); await t.clickText('^Done$').catch(() => {}); await sleep(800); }
    }
    rec(`ex-${tag} base animal`, base0);
    rec(`ex-${tag} unset: habitat`, await habEnv(t)); await t.shot(join(OUT, `ex-${tag}-1-unset-habitat.jpg`));
    rec(`ex-${tag} unset: picker`, await heldBack(t));
    await t.clickText('^Equipment$'); await sleep(1800); await t.clickWithin('Tetra Whisper 3i Internal', '^Use$'); await sleep(900); await t.clickText('^Done$'); await sleep(900);
    rec(`ex-${tag} undersized (3 gal filter): habitat`, await habEnv(t)); await t.shot(join(OUT, `ex-${tag}-3-undersized-habitat.jpg`));
    rec(`ex-${tag} undersized: picker`, await heldBack(t));
    await t.clickText('^Equipment$'); await sleep(1500); await t.clickWithin('Generic filter', '^Use$'); await sleep(900); await t.clickText('^Done$'); await sleep(900);
    rec(`ex-${tag} adequate generic filter: habitat`, await habEnv(t)); await t.shot(join(OUT, `ex-${tag}-4-filter-chosen-habitat.jpg`));
  } catch (e) { rec(`ex-${tag} ERROR`, e.message); } finally { b.close(); }
}
async function persist() {
  const b = await F.newBrowser('dp1-p1', OUT), dl = b.downloadDir; let b2;
  try {
    await F.grantClipboard(b, new URL(base).origin);
    const t = await F.openApp(b, urlOf(true), 'p'); await sleep(7000);
    await t.clickText('From an animal I want'); await sleep(2000); await t.type('input', 'betta', 'Search animals'); await sleep(1500);
    await t.clickWithin('Betta', '^Add'); await sleep(1200); await t.clickText('^Plan a tank for these'); await sleep(3500); await t.clickText('Make it mine').catch(() => {}); await sleep(1500);
    await F.rename(t, 'DP1-persist'); await t.clickText('^Save$'); await sleep(2000);
    const d1 = await gearOf(t, dl, 'persist-1-saved'); rec('persist saved (flag on)', d1);
    await t.goto(urlOf(true)); await sleep(5000); const d2 = await gearOf(t, dl, 'persist-2-reload-flag-on'); rec('persist reload, flag on', d2);
    await t.goto(urlOf(false)); await sleep(5000); const d3 = await gearOf(t, dl, 'persist-3-reload-flag-off'); rec('persist reload, flag OFF', d3);
    await F.fileMenu(t, '^Share link'); await sleep(1500); await t.shot(join(OUT, 'persist-share-dialog.jpg')).catch(() => {});
    const link = await t.ev(`navigator.clipboard.readText().catch(e => 'ERR ' + e.message)`); rec('share link head', String(link).slice(0, 90));
    if (String(link).includes('#tank=')) {
      const body = link.slice(link.indexOf('#tank=') + 6).replace(/-/g, '+').replace(/_/g, '/'); const p = JSON.parse(zlib.inflateSync(Buffer.from(body, 'base64')).toString('utf8'));
      writeFileSync(join(OUT, 'persist-4-share-payload.json'), JSON.stringify(p)); rec('share payload digest', F.digest(p).designSha);
      b2 = await F.newBrowser('dp1-p2', OUT); const t2 = await F.openApp(b2, link, 'p2'); await sleep(8000); await t2.shot(join(OUT, 'persist-5-share-opened-fresh-profile.jpg'));
      rec('share opened (fresh profile, no flag): header', await habitat(t2)); rec('share opened: gear', await gearOf(t2, b2.downloadDir, 'persist-5-share-opened'));
    }
    rec('digests equal saved/reload-on/reload-off', [d1.digest, d2.digest, d3.digest]);
  } catch (e) { rec('persist ERROR', e.message); } finally { b.close(); b2?.close(); }
}
async function landProbe() {
  const b = await F.newBrowser('dp1-land', OUT);
  try {
    const t = await F.openApp(b, urlOf(true), 'land'); await sleep(7000);
    await t.clickText('From an animal I want'); await sleep(2000); await t.type('input', 'gecko', 'Search animals'); await sleep(1500);
    rec('land probe: text after typing gecko', flat(await t.text()).slice(0, 1500)); await t.shot(join(OUT, 'land-probe.jpg'));
  } catch (e) { rec('land ERROR', e.message); } finally { b.close(); }
}
try {
  if (phase.includes('existing')) { await existing(true); }
  if (phase.includes('persist')) await persist();
  if (phase.includes('land')) await landProbe();
  if (phase.includes('recon')) {
    const b = await F.newBrowser('dp1-recon', OUT);
    try {
      const t = await F.openApp(b, urlOf(true), 'recon'); await sleep(7000);
      await F.blankFresh(t); await t.clickText('^Equipment$'); await sleep(1800);
      rec('equipment', flat(await t.text()).slice(0, 2500)); rec('buttons', await t.buttons());
      await t.shot(join(OUT, 'recon-equipment.jpg'));
    } finally { b.close(); }
  }
  if (phase.includes('doors')) {
    for (const on of [false, true]) {
      await door('fresh-betta', on, [['betta', 'Betta']], false);
      await door('marine-clown', on, [['ocellaris', 'Ocellaris clownfish']], true);
      await door('land-gecko', on, [['crested gecko', 'Crested gecko']], false);
      await door('mixed-betta-frog', on, [['betta', 'Betta'], ['dart frog', 'Dyeing dart frog']], false);
    }
  }
} catch (e) { rec('ERROR', e.message); } finally {
  writeFileSync(join(OUT, `log-${phase}.json`), JSON.stringify(log, null, 1));
  try { unlinkSync(LOCK); } catch { /* gone */ }
  process.exit(0);
}
