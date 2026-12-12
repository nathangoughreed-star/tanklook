// Throwaway Chrome/Edge profile directories for the screenshot and bench scripts, with guaranteed cleanup.
// (2026-12-11: ~1150 leaked %TEMP%\fishshot-* profiles, ~120 MB each, filled the C: drive. QA26.)
//
//   import { tempProfile } from './lib/temp-profile.mjs';       // from scripts/sub/: '../lib/temp-profile.mjs'
//   const profile = tempProfile('myshot-');                      // creates <tmpdir>/gb-profiles/myshot-XXXXXX; pass as --user-data-dir
//   adoptBrowser(profile, childProcess);                         // optional: lets the cleanup end that exact browser pid if it outlives the script
//
// OWNERSHIP. Every profile lives under ONE app-owned root, <tmpdir>/gb-profiles, and carries an owner marker
// (.gb-owner.json: pid, start time, host). The marker's mtime is the cross-process LEASE: a timer (unref'd) touches it every
// 60 s while the owning process lives. Nothing outside the root is ever touched by this module.
// CLEANUP of this process's own profiles: on normal exit, uncaught error, SIGINT/SIGTERM/SIGHUP (Windows delivers no signals to a hard kill),
// retrying because Chrome briefly holds file locks. If a browser still holds the dir, a detached reaper ends THAT browser (adopted pid, or
// a chrome/msedge process whose command line holds the exact --user-data-dir=<dir> token; verified before every kill) and then deletes the dir.
// SWEEP (runs on import, GB_NO_PROFILE_SWEEP=1 skips): removes only entries under the root whose marker is on this host, whose lease is older than
// 10 minutes AND whose owner pid is dead (a quiet but live run is never touched, however old its files are; backstop: a lease older than 24 h
// is treated as pid reuse). Dirs without a readable marker are never swept. Legacy %TEMP% leftovers are NOT swept here:
// see scripts/sweep-legacy-profiles.mjs (explicit, dry-run by default).
//
// State is kept on globalThis so two copies of this module (different specifiers, nested imports) share one registry and one set of hooks.
import { mkdtempSync, mkdirSync, rmSync, readdirSync, lstatSync, existsSync, writeFileSync, readFileSync, utimesSync, appendFileSync, statSync } from 'node:fs';
import { tmpdir, hostname } from 'node:os';
import { join, resolve, dirname, sep } from 'node:path';
import { spawn } from 'node:child_process';

const LEASE_REFRESH_MS = 60_000, LEASE_STALE_MS = 10 * 60_000, LEASE_BACKSTOP_MS = 24 * 3600_000;
const MARKER = '.gb-owner.json';

export const profileRoot = () => {
  const r = resolve(process.env.GB_PROFILE_ROOT || join(tmpdir(), 'gb-profiles'));
  const t = resolve(tmpdir());
  if (!(r === t || r.startsWith(t + sep)) || r === t) throw new Error('GB_PROFILE_ROOT must be a folder inside ' + t);
  return r;
};
const inRoot = d => { const r = resolve(d), root = profileRoot(); return dirname(r) === root && r !== root; };

const G = (globalThis[Symbol.for('gb.tempProfile.v2')] ??= { live: new Map(), hooked: false, cleaning: false, timer: null });   // dir -> { pids: Set }

const logFail = (msg) => { try { console.error('[temp-profile] ' + msg); } catch {} try { mkdirSync(profileRoot(), { recursive: true }); appendFileSync(join(profileRoot(), 'reaper.log'), new Date().toISOString() + ' ' + msg + '\n'); } catch {} };

/** Remove one profile dir under the root (retrying on locked files). Returns true when it is gone. */
export function removeProfile(dir, retries = 8) {
  if (!inRoot(dir)) return false;
  try { rmSync(dir, { recursive: true, force: true, maxRetries: retries, retryDelay: 250 }); } catch {}
  return !existsSync(dir);
}

// ---- reaper: runs in a detached node so the script can exit; kills only browsers verified to be on the exact profile dir ----
const REAPER_CODE = `
const fs=require('fs'),cp=require('child_process');
const jobs=JSON.parse(process.argv[1]); const log=process.argv[2];
const note=m=>{try{fs.appendFileSync(log,new Date().toISOString()+' reaper: '+m+'\\n')}catch{}};
const isWin=process.platform==='win32';
function procs(){ // [{pid,name,cmd}]
  try{
    if(isWin){
      const r=cp.spawnSync('powershell',['-NoProfile','-Command',"Get-CimInstance Win32_Process | ForEach-Object { '' + $_.ProcessId + '|' + $_.Name + '|' + ($_.CommandLine -replace '[^ -~]',' ') }"],{encoding:'utf8',maxBuffer:1<<28,windowsHide:true});
      if(r.status!==0){note('process list failed: '+(r.stderr||r.status));return null}
      return r.stdout.split('\\n').map(l=>{const m=l.replace(/\\r$/,'').match(/^(\\d+)\\|([^|]*)\\|(.*)$/);return m?{pid:+m[1],name:m[2],cmd:m[3]}:null}).filter(Boolean);
    }
    const r=cp.spawnSync('ps',['-eo','pid=,comm=,args='],{encoding:'utf8',maxBuffer:1<<28});
    if(r.status!==0){note('ps failed: '+(r.stderr||r.status));return null}
    return r.stdout.split('\\n').map(l=>{const m=l.match(/^\\s*(\\d+)\\s+(\\S+)\\s+(.*)$/);return m?{pid:+m[1],name:m[2],cmd:m[3]}:null}).filter(Boolean);
  }catch(e){note('process list error: '+e.message);return null}
}
// exact token: --user-data-dir=<dir> followed by end, space or quote (never a prefix of a longer path)
const holds=(cmd,dir)=>{const t='--user-data-dir='+dir;let i=-1;while((i=cmd.indexOf(t,i+1))>=0){const c=cmd[i+t.length];if(c===undefined||c===' '||c==='"'||c==="'")return true}return false};
function kill(p,dir){
  if(isWin){const r=cp.spawnSync('taskkill',['/PID',String(p.pid),'/T','/F'],{encoding:'utf8',windowsHide:true});if(r.status!==0)note('taskkill '+p.pid+' failed: '+(r.stderr||r.stdout||r.status).toString().trim().slice(0,200))}
  else{try{process.kill(p.pid,'SIGKILL')}catch(e){note('kill '+p.pid+' failed: '+e.message)}}
}
function killFor(dir,adopted){
  const all=procs(); if(!all)return;
  for(const p of all){
    const browser=/^(chrome|msedge|chromium|google-chrome|microsoft-edge)(\\.exe)?$/i.test(p.name);
    if(!holds(p.cmd,dir))continue;
    if(browser||adopted.includes(p.pid))kill(p,dir); else note('not killing pid '+p.pid+' ('+p.name+'): not a browser and not adopted');
  }
}
let n=0;
const tick=()=>{
  for(const j of jobs){try{fs.rmSync(j.dir,{recursive:true,force:true})}catch{}}
  const left=jobs.filter(j=>fs.existsSync(j.dir));
  if(!left.length)return clearInterval(t);
  if(++n>30){left.forEach(j=>note('gave up deleting '+j.dir));return clearInterval(t)}
  if(n===6||n===15)left.forEach(j=>killFor(j.dir,j.pids));
};
jobs.forEach(j=>killFor(j.dir,j.pids)); // browsers first (the dir is only locked while one runs), then delete
const t=setInterval(tick,2000); tick();
`;
export function reapProfiles(jobs) {   // also used by the tests
  if (!jobs.length) return;
  try { spawn(process.execPath, ['-e', REAPER_CODE, JSON.stringify(jobs), join(profileRoot(), 'reaper.log')], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); }
  catch (e) { logFail('could not start reaper: ' + e.message); }
}

/** Remove this process's own profiles now (also runs on exit). Profiles whose browser still holds them go to the reaper. */
export function cleanupAll() {
  if (G.cleaning) return; G.cleaning = true;
  try {
    const left = [];
    // An adopted browser that is still running is ended too, even when the dir could be deleted (on Linux an unlocked dir
    // deletes fine while the browser lives on; on Windows the lock makes the delete fail). The reaper re-verifies the command line first.
    for (const [dir, rec] of G.live) {
      const running = [...rec.pids].filter(pidAlive);
      if (!removeProfile(dir, 4) || running.length) left.push({ dir, pids: running.length ? running : [...rec.pids] });
    }
    G.live.clear(); reapProfiles(left);
  } finally { G.cleaning = false; }
}

function hook() {
  if (G.hooked) return; G.hooked = true;
  process.on('exit', cleanupAll);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { if (process.listenerCount(sig) === 1) { cleanupAll(); process.exit(130); } else cleanupAll(); });
  process.on('uncaughtException', e => { console.error(e); cleanupAll(); process.exit(1); });
  G.timer = setInterval(() => { const now = new Date(); for (const dir of G.live.keys()) { try { utimesSync(join(dir, MARKER), now, now); } catch {} } }, LEASE_REFRESH_MS);
  G.timer.unref();
}

/** Create a throwaway profile dir <tmpdir>/gb-profiles/<prefix>XXXXXX, with owner marker + lease, registered for removal. Returns its absolute path. */
export function tempProfile(prefix = 'gb-profile-') {
  hook();
  const root = profileRoot(); mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(join(root, String(prefix).replace(/[\\/:*?"<>|]/g, '_')));
  G.live.set(dir, { pids: new Set() });
  writeFileSync(join(dir, MARKER), JSON.stringify({ pid: process.pid, start: new Date(Date.now() - process.uptime() * 1000).toISOString(), host: hostname(), created: new Date().toISOString() }));
  return dir;
}

/** Tell the cleanup which child process is the browser on this profile, so it can end exactly that pid if the script dies without closing it. */
export function adoptBrowser(dir, child) {
  const rec = G.live.get(resolve(dir)); if (rec && child?.pid) rec.pids.add(child.pid);
  return child;
}

const pidAlive = pid => {
  try { process.kill(pid, 0); } catch (e) { return e.code === 'EPERM'; }
  try { return !/^\d+ \(.*\) [ZX]/.test(readFileSync(`/proc/${pid}/stat`, 'utf8')); } catch { return true; }   // Linux zombie = dead
};

/** Is this entry under the root abandoned? lease older than 10 min AND owner pid dead (24 h lease = pid reuse backstop). Unreadable marker -> not stale. */
export function isStaleProfile(dir, now = Date.now()) {
  try {
    const m = JSON.parse(readFileSync(join(dir, MARKER), 'utf8'));
    if (m.host !== hostname() || !Number.isInteger(m.pid)) return false;
    if (m.pid === process.pid) return false;
    const age = now - statSync(join(dir, MARKER)).mtimeMs;
    if (age > LEASE_BACKSTOP_MS) return true;
    return age > LEASE_STALE_MS && !pidAlive(m.pid);
  } catch { return false; }
}

/** Delete abandoned profiles under the app-owned root only. Returns { removed, skipped, names }. */
export function sweepStaleProfiles({ dryRun = false, budgetMs = 15000, now = Date.now() } = {}) {
  const out = { removed: 0, skipped: 0, names: [] };
  let root, names; try { root = profileRoot(); names = readdirSync(root); } catch { return out; }
  const t0 = Date.now();
  for (const n of names) {
    if (!dryRun && Date.now() - t0 > budgetMs) break;
    const d = join(root, n);
    try {
      if (!lstatSync(d).isDirectory() || G.live.has(d) || !isStaleProfile(d, now)) { out.skipped++; continue; }
      if (dryRun) { out.removed++; out.names.push(n); continue; }
      if (removeProfile(d, 2)) { out.removed++; out.names.push(n); } else out.skipped++;
    } catch { out.skipped++; }
  }
  return out;
}

if (!process.env.GB_NO_PROFILE_SWEEP) { try { sweepStaleProfiles(); } catch {} }
