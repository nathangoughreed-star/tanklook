// QA6 (R343): File > New right after Save + reload must NOT ask "Replace your project?"; with a real unsaved edit it still must.
//   node scripts/qa6-filenew.mjs [--url http://127.0.0.1:5731/]      (serves dist/ itself when --url is not given)
// Run low priority: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/qa6-filenew.mjs
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { serve } from './dqa-lib.mjs';
import * as G from './dqa-flow2.mjs';
const { F } = G; const { sleep } = F;
const a = process.argv.slice(2), url = a.includes('--url') ? a[a.indexOf('--url') + 1] : 'http://127.0.0.1:5731/';
const OUT = 'research/screens/QA6'; mkdirSync(OUT, { recursive: true });
const srv = url.includes('127.0.0.1') ? await serve('dist', 5731) : null;
let code = 0; const TAG = a.includes('--tag') ? a[a.indexOf('--tag') + 1] : '';
const say = (ok, s) => { console.log((ok ? 'PASS ' : 'FAIL ') + s); if (!ok) code = 1; };
async function scenario(edit) {
  const b = await F.newBrowser('qa6fn', OUT);
  try {
    const t = await F.openApp(b, url, 'N');
    await F.blankFresh(t); await F.pickTank(t, '20 long', 'Marineland Standard Rectangular 20 long');
    await t.clickText('^Save$'); await sleep(1500);
    await t.goto(url); await sleep(2500);
    if (edit) { await F.rename(t, 'QA6 edited after reload'); await sleep(800); }
    await F.fileMenu(t, '^New'); await sleep(1200); await t.clickText('Blank tank'); await t.clickText('^Freshwater'); await sleep(1500);
    const d = String(await F.dialogText(t)); await t.shot(join(OUT, (TAG ? TAG + '-' : '') + (edit ? 'filenew-unsaved-change-asks.jpg' : 'filenew-after-save-reload.jpg')));
    return d;
  } finally { b.close(); }
}
try {
  const d1 = await scenario(false);
  say(!/Replace your project/.test(d1), 'after Save + reload, File > New > Blank tank > Freshwater does not ask "Replace your project?" (dialog text: ' + d1.replace(/\s+/g, ' ').slice(0, 100) + ')');
  const d2 = await scenario(true);
  say(/Replace your project/.test(d2), 'with a real unsaved change (renamed after reload) it still asks (dialog text: ' + d2.replace(/\s+/g, ' ').slice(0, 100) + ')');
} catch (e) { console.error('ERROR', e); code = 1; }
finally { srv?.close(); process.exit(code); }
