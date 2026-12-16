// Builds research/screens/R318/r318-temperature-sheet.png from the crops scripts/r318-temp-shots.mjs saved (before ?traits=0 | after at 80 F | after at 76 F, then the picker).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tempProfile } from './lib/temp-profile.mjs';
import { browserSlot } from './lib/browser-lock.mjs';
const D = 'research/screens/R318', img = f => existsSync(`${D}/${f}`) ? `<img src="data:image/png;base64,${readFileSync(`${D}/${f}`).toString('base64')}">` : '<i>(none)</i>';
const rows = [['Anacharis (best 68-75 F)', 'inspector-anacharis'], ['Amazon sword (best 72-79 F)', 'inspector-sword'], ['Bucephalandra (68-79 F only)', 'inspector-buce'], ['Notes (problems summary)', 'notes']];
const cols = [['BEFORE: old tables (?traits=0), water 80 F', 'before-80'], ['AFTER: water 80 F', 'after-80'], ['AFTER: water 76 F', 'after-76']];
const html = `<html><style>img{max-width:760px;height:auto}</style><body style="font:14px sans-serif;margin:12px;background:#fff;width:2400px"><h2 style="margin:0 0 4px">R318 correction: what the plant inspector and Notes say, one 40 gal tank (hygger light, 37 PAR mean), anacharis + sword + buce</h2>
<table style="border-collapse:collapse"><tr><th></th>${cols.map(c => `<th style="text-align:left;padding:4px 8px;background:#eee">${c[0]}</th>`).join('')}</tr>
${rows.map(r => `<tr><td style="vertical-align:top;padding:6px;font-weight:bold;width:110px">${r[0]}</td>${cols.map(c => `<td style="vertical-align:top;padding:6px;border-top:1px solid #ccc;max-width:780px">${img(`${c[1]}-${r[1]}.png`)}</td>`).join('')}</tr>`).join('')}
<tr><td style="vertical-align:top;padding:6px;font-weight:bold">Plant picker, water 80 F</td><td style="padding:6px;border-top:1px solid #ccc;vertical-align:top">${img('after-80-picker-default-buce.png')}<br>default picker and "suit" toggle: buce offered with no note</td><td style="padding:6px;border-top:1px solid #ccc;vertical-align:top" colspan="2">${img('after-80-picker-fit-buce-area.png')}<br>"Show plants that fit" on: buce is greyed with the temperature reason</td></tr></table></body></html>`;
writeFileSync(`${D}/r318-temperature-sheet.html`, html);
const rel = await browserSlot('R318-sheet');
try { const r = spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--user-data-dir=' + tempProfile('r318-sheet-' + Date.now()), `--screenshot=${process.cwd()}/${D}/r318-temperature-sheet.png`, '--window-size=2440,1500', 'file:///' + process.cwd().replace(/\\/g, '/') + `/${D}/r318-temperature-sheet.html`], { stdio: 'inherit' }); console.log('chrome', r.status); } finally { rel(); }
