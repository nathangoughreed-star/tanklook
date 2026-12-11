// LJ1 beginner walkthrough (FRICTION DIAGNOSIS, not comprehension evidence). Fresh profile, live site, real clicks.
// Usage: node scripts/lj1-beginner.mjs <phase> [--url https://tanklook.com/]   (hold the browser lock yourself; see research/qa/LJ1/REPORT.md)
// phase "start": first load, record the first screen, the Start sheet text and the buttons a beginner can press.
// phase "path":  the steps listed in STEPS below (text of the control to press), a shot + visible text after each.
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as F from './dqa-flow.mjs';
const { sleep } = F;
const a = process.argv.slice(2), phase = a[0] ?? 'start';
const url = a.includes('--url') ? a[a.indexOf('--url') + 1] : 'https://tanklook.com/';
const OUT = 'research/qa/LJ1/beginner'; mkdirSync(OUT, { recursive: true });
const nl = String.fromCharCode(10), flat = s => String(s ?? '').split(nl).join(' / ').replace(/\s+/g, ' ');
const log = []; const rec = (k, v) => { log.push({ k, v }); console.log(k, '::', String(v).slice(0, 300)); };
const b = await F.newBrowser('lj1-beginner', OUT);
try {
  const t0 = Date.now();
  const t = await F.openApp(b, url, 'beginner');
  await sleep(2500); await t.shot(join(OUT, '01-first-2s.jpg'));
  await sleep(6000); await t.shot(join(OUT, '02-first-8s.jpg'));
  rec('build', JSON.stringify(await t.build()));
  rec('load-to-8s dialog text', flat(await F.dialogText(t)));
  rec('visible buttons', JSON.stringify(await t.buttons()).slice(0, 1500));
  rec('body text head', flat(await t.text()).slice(0, 800));
  if (phase === 'path') {
    const STEPS = JSON.parse(a[a.indexOf('--steps') + 1] ?? '[]');
    let n = 3;
    for (const s of STEPS) {
      try {
        if (s.type) await t.type(s.sel ?? 'input', s.type, s.label); else await t.clickText(s.click);
        await sleep(s.wait ?? 2000);
      } catch (e) { rec(`step failed ${JSON.stringify(s)}`, e.message); break; }
      const id = String(n++).padStart(2, '0');
      await t.shot(join(OUT, `${id}-${(s.click ?? 'type').replace(/\W+/g, '-').slice(0, 24)}.jpg`));
      rec(`${id} after ${s.click ?? 'type ' + s.type}: dialog`, flat(await F.dialogText(t)).slice(0, 700));
      rec(`${id} buttons`, JSON.stringify(await t.buttons()).slice(0, 700));
    }
  }
  rec('console (non-GL)', JSON.stringify(F.quietConsole(t)).slice(0, 500));
  rec('elapsed ms', Date.now() - t0);
} catch (e) { rec('ERROR', e.message); } finally { writeFileSync(join(OUT, `log-${phase}.json`), JSON.stringify(log, null, 1)); b.close(); process.exit(0); }
