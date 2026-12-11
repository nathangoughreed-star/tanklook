// Throwaway Chrome/Edge profile directories for the screenshot and bench scripts, with guaranteed cleanup.
// (2026-12-11: ~1150 leaked %TEMP%ishshot-* profiles, ~120 MB each, filled the C: drive. QA26.)
//
//   import { tempProfile } from './lib/temp-profile.mjs';       // from scripts/sub/: '../lib/temp-profile.mjs'
//   const profile = tempProfile('myshot-');                      // creates <tmpdir>/myshot-XXXXXX; pass as --user-data-dir
//
// The directory is removed on normal exit, an uncaught error, SIGINT/SIGTERM/SIGHUP and (best effort) when the script
// ends with Chrome still running: removal retries because Chrome briefly holds file locks on Windows, and if the
// browser is still running at exit (crash, kill) a detached helper ends only the browsers launched on that exact profile dir, then deletes it.
// Importing this module also calls sweepStaleProfiles(): profiles left by a crashed or killed run are deleted on the next run.
// Safety: only direct children of os.tmpdir(), only names that start with a known prefix below, only dirs that look like
// a browser profile (or are empty), and never anything younger than maxAgeHours (other runs may be live).
import { mkdtempSync, rmSync, readdirSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, sep } from 'node:path';
import { spawn } from 'node:child_process';

export const KNOWN_PREFIXES = [
  'a4-', 'ab11-chrome-', 'ab3-chrome-', 'ab5-chrome-', 'ab5d-chrome-', 'ab6-chrome-', 'abj-chrome-', 'aq1-chrome-',
  'arrow-', 'at1-chrome-', 'ax1-', 'ax1n-', 'ax1p-', 'bb1-', 'bb2-', 'bd1-chrome-', 'bh4-chrome-', 'bh4lab-',
  'bh4r-', 'bh4v-', 'bh4vid-', 'bh4w-', 'bh5c-', 'bh5e-', 'bh5f-', 'bh5s-', 'bk-', 'bl1-chrome-', 'br-',
  'bv1-chrome-', 'bv1t-chrome-', 'cb2-chrome-', 'cm2-chrome-', 'cm3-chrome-', 'coldab-', 'cp1-chrome-',
  'ct1-chrome-', 'ct1b-chrome-', 'ct1c-chrome-', 'ct1d-chrome-', 'ct1e-chrome-', 'da1-', 'dq10-chrome-',
  'dq11-chrome-', 'dq12-chrome-', 'dq13-chrome-', 'dq2-chrome-', 'dq3-chrome-', 'dq4-chrome-', 'dqa-', 'ds2-chrome-',
  'ds3-chrome-', 'ds3b-chrome-', 'dx1-chrome-', 'dx3-chrome-', 'dx4-chrome-', 'dx5-chrome-', 'dx7-chrome-',
  'e-snail-chrome-', 'ed1-', 'ep1-chrome-', 'eq1-chrome-', 'ev4-chrome-', 'fa1-chrome-', 'fa2-chrome-', 'fdshot-',
  'fdtrace-', 'fdwaits-', 'fishshot-', 'fl2-chrome-', 'fn1-', 'fs-', 'gb1-chrome-', 'gb2-chrome-', 'gd1-chrome-',
  'gk-chrome-', 'gm8-chrome-', 'gq1-chrome-', 'gs2-chrome-', 'gs7-chrome-', 'hb1-chrome-', 'hg1-chrome-',
  'hm1-chrome-', 'hm3-chrome-', 'hn1-chrome-', 'hv-chrome-', 'hv-m-', 'i-jitter-chrome-', 'invlab-', 'kf-chrome-',
  'li1-chrome-', 'lo1c-', 'lo2v-', 'lw1-chrome-', 'mg1-', 'mg2-', 'mg3-', 'nf1-chrome-', 'nt1-chrome-', 'og2-',
  'or1-chrome-', 'ox2-', 'ox5-', 'p1-chrome-', 'p10-chrome-', 'p2-chrome-', 'p3-chrome-', 'p4-chrome-', 'p5-chrome-',
  'p7-chrome-', 'p8-chrome-', 'pb2-chrome-', 'pc1-chrome-', 'pd1-chrome-', 'pe1-chrome-', 'perf-', 'pf-',
  'pg1-chrome-', 'ph-', 'pl1-', 'pl3-', 'pl4-shots-', 'po1-', 'po1i-', 'pp-', 'pr1-chrome-', 'pt-', 'px1t-', 'pxb-',
  'pxbp-', 'pxc-', 'pxd-', 'pxg-', 'pxl-', 'pxp-', 'pxr-', 'pxs-', 'pxv-', 'qa23-', 'qp3-', 'r253-chrome-', 'r322s-',
  'r87-chrome-', 'r91-chrome-', 's1-chrome-', 's10-chrome-', 's10u-chrome-', 's11-chrome-', 's2-chrome-',
  's3-chrome-', 's4-chrome-', 's5-chrome-', 's6-chrome-', 's7-chrome-', 's8-chrome-', 's9-chrome-', 'sc-chrome-',
  'sd1-chrome-', 'sheets-', 'sk1-chrome-', 'sm1-chrome-', 'sp1-', 'sp2-', 'st3-chrome-', 'sv1-chrome-',
  'sx1-chrome-', 'ta1-chrome-', 'uf1-chrome-', 'ui1-chrome-', 'ui4-chrome-', 'vfshots-', 'vl1-chrome-',
  'vl1g-chrome-', 'vr0-', 'wg1-', 'wt1-', 'ya-ab-', 'ya-gear-', 'ya-ret2-', 'ya-retention-',
];

const live = new Set();
const inTmp = d => { const t = resolve(tmpdir()), r = resolve(d); return dirname(r) === t && r !== t && r.startsWith(t + sep); };

/** Remove one profile dir (retrying on locked files). Returns true when it is gone. Never touches paths outside tmpdir. */
export function removeProfile(dir, retries = 8) {
  if (!inTmp(dir)) return false;
  try { rmSync(dir, { recursive: true, force: true, maxRetries: retries, retryDelay: 250 }); } catch {}
  return !existsSync(dir);
}

function reapDetached(dirs) {   // browser still holds the profile (script crashed or was killed): end ONLY browsers launched on these exact dirs, then keep retrying the delete
  if (!dirs.length) return;
  const code = `const fs=require('fs'),cp=require('child_process');const d=JSON.parse(process.argv[1]);
const kill=()=>{for(const p of d){try{if(process.platform==='win32')cp.spawnSync('powershell',['-NoProfile','-Command',"Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains('--user-data-dir="+p.replace(/'/g,"''")+"') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"],{stdio:'ignore',windowsHide:true});else cp.spawnSync('pkill',['-f','--user-data-dir='+p],{stdio:'ignore'})}catch{}}};
let n=0;kill();const t=setInterval(()=>{d.forEach(p=>{try{fs.rmSync(p,{recursive:true,force:true})}catch{}});if(d.every(p=>!fs.existsSync(p))||++n>30)clearInterval(t);else if(n===5||n===15)kill()},2000)`;
  try { spawn(process.execPath, ['-e', code, JSON.stringify(dirs)], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); } catch {}
}

let cleaning = false;
function cleanupAll() {
  if (cleaning) return; cleaning = true;
  const left = [];
  for (const d of live) if (!removeProfile(d, 4)) left.push(d);
  live.clear(); reapDetached(left);
}

let hooked = false;
function hook() {
  if (hooked) return; hooked = true;
  process.on('exit', cleanupAll);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { if (process.listenerCount(sig) === 1) { cleanupAll(); process.exit(130); } else cleanupAll(); });
  process.on('uncaughtException', e => { console.error(e); cleanupAll(); process.exit(1); });   // 'exit' also fires, this just keeps the default non-zero exit
}

/** Create a throwaway profile dir <tmpdir>/<prefix>XXXXXX and register it for removal. Returns its absolute path. */
export function tempProfile(prefix = 'gb-profile-') {
  hook();
  const dir = mkdtempSync(join(tmpdir(), prefix));
  live.add(dir);
  return dir;
}

const newestMtime = d => { let m = statSync(d).mtimeMs; try { for (const e of readdirSync(d)) { try { m = Math.max(m, statSync(join(d, e)).mtimeMs); } catch {} } } catch {} return m; };   // a long live run keeps touching Default/ etc.
const looksLikeProfile = d => { try { const e = readdirSync(d); return e.length === 0 || e.includes('Local State') || e.includes('Default') || e.includes('DevToolsActivePort') || e.includes('First Run'); } catch { return false; } };

/** Delete stale throwaway profiles in os.tmpdir() (known prefixes only, older than maxAgeHours). Returns { removed, skipped, names }. */
export function sweepStaleProfiles(maxAgeHours = 2, { dryRun = false, budgetMs = 15000 } = {}) {   // budgetMs: stop after that long so a big backlog is cleared over a few runs, not in one blocking one
  const out = { removed: 0, skipped: 0, names: [] };
  let names; try { names = readdirSync(tmpdir()); } catch { return out; }
  const cutoff = Date.now() - maxAgeHours * 3600e3, t0 = Date.now();
  for (const n of names) {
    if (!KNOWN_PREFIXES.some(p => n.startsWith(p))) continue;
    if (!dryRun && Date.now() - t0 > budgetMs) break;
    const d = join(tmpdir(), n);
    if (live.has(d) || !inTmp(d)) continue;
    try {
      const st = statSync(d);
      if (!st.isDirectory() || newestMtime(d) > cutoff || !looksLikeProfile(d)) { out.skipped++; continue; }
      if (dryRun) { out.removed++; out.names.push(n); continue; }
      if (removeProfile(d, 2)) out.removed++; else out.skipped++;
    } catch { out.skipped++; }
  }
  return out;
}

if (!process.env.GB_NO_PROFILE_SWEEP) { try { sweepStaleProfiles(2); } catch {} }
