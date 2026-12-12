// @ts-nocheck  (node-only test; the repo has no @types/node)
// QA26 block 2: scripts/lib/temp-profile.mjs (throwaway browser profiles: ownership lease, cleanup, reaper). Node-only, no browser.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, existsSync, rmSync, utimesSync, readFileSync } from 'node:fs';
import { tmpdir, hostname } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELPER = pathToFileURL(join(process.cwd(), 'scripts/lib/temp-profile.mjs')).href;
const ROOT = mkdtempSync(join(tmpdir(), 'gbtp-test-'));
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const env = (extra: Record<string, string> = {}) => ({ ...process.env, GB_PROFILE_ROOT: ROOT, ...extra });
const entries = () => (existsSync(ROOT) ? readdirSync(ROOT).filter(n => n !== 'reaper.log') : []);
const writeScript = (name: string, body: string) => { const f = join(ROOT, '..', `gbtp-${process.pid}-${name}.mjs`); writeFileSync(f, body); return f; };
const scripts: string[] = [];
const runNode = (file: string, extra: Record<string, string> = {}) => spawnSync(process.execPath, [file], { encoding: 'utf8', env: env({ GB_NO_PROFILE_SWEEP: '1', ...extra }), timeout: 60000 });
const waitFor = async (cond: () => boolean, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (cond()) return true; await sleep(300); } return cond(); };
const readFileSyncSafe = (f: string) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
const alive = (pid: number) => {
  try { process.kill(pid, 0); } catch (e: any) { return e.code === 'EPERM'; }
  try { return !/^\d+ \(.*\) [ZX]/.test(readFileSync(`/proc/${pid}/stat`, 'utf8')); } catch { return true; }   // Linux: a killed child nobody reaped (container PID 1) is a zombie, not alive
};
const mark = (dir: string, m: object, ageMs = 0) => {
  mkdirSync(dir, { recursive: true });
  const f = join(dir, '.gb-owner.json'); writeFileSync(f, JSON.stringify(m));
  const t = new Date(Date.now() - ageMs); utimesSync(f, t, t);
};

let mod: any;
beforeAll(async () => { process.env.GB_PROFILE_ROOT = ROOT; process.env.GB_NO_PROFILE_SWEEP = '1'; mod = await import(/* @vite-ignore */ HELPER); });
afterAll(() => { for (const s of scripts) rmSync(s, { force: true }); rmSync(ROOT, { recursive: true, force: true }); });

describe('lease-based sweep only touches abandoned profiles under the app root', () => {
  it('keeps a quiet live run, a fresh lease, unmarked dirs and other hosts; removes dead owner with an old lease', async () => {
    const live: ChildProcess = spawn(process.execPath, ['-e', 'setInterval(()=>{},1e6)'], { stdio: 'ignore' });
    const dead = spawnSync(process.execPath, ['-e', '0']); // exited child: its pid is dead (a throwaway pid we know is not running)
    const deadPid = (() => { const c = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))'], { encoding: 'utf8' }); return Number(c.stdout); })();
    expect(dead.status).toBe(0); expect(alive(deadPid)).toBe(false);
    const old = 3 * 3600e3, host = hostname();
    try {
      mark(join(ROOT, 'quiet-live-AAAAAA'), { pid: live.pid, host }, old);         // alive owner, lease long past the cutoff
      mark(join(ROOT, 'fresh-lease-BBBBBB'), { pid: deadPid, host }, 1000);        // dead owner but lease fresh
      mark(join(ROOT, 'other-host-CCCCCC'), { pid: deadPid, host: host + '-x' }, old);
      mkdirSync(join(ROOT, 'no-marker-DDDDDD'), { recursive: true });
      mark(join(ROOT, 'abandoned-EEEEEE'), { pid: deadPid, host }, old);           // the only one that may go
      const before = mod.sweepStaleProfiles({ dryRun: true });
      expect(before.names).toEqual(['abandoned-EEEEEE']);
      const r = mod.sweepStaleProfiles();
      expect(r.names).toEqual(['abandoned-EEEEEE']);
      expect(entries().sort()).toEqual(['fresh-lease-BBBBBB', 'no-marker-DDDDDD', 'other-host-CCCCCC', 'quiet-live-AAAAAA']);
    } finally { live.kill(); for (const n of entries()) rmSync(join(ROOT, n), { recursive: true, force: true }); }
  });

  it('never deletes outside the root (removeProfile refuses; legacy %TEMP% names are untouched)', () => {
    const legacy = mkdtempSync(join(tmpdir(), 'fishshot-qa26test-')); mkdirSync(join(legacy, 'Default'));
    try {
      expect(mod.removeProfile(legacy)).toBe(false);
      mod.sweepStaleProfiles();
      expect(existsSync(legacy)).toBe(true);
    } finally { rmSync(legacy, { recursive: true, force: true }); }
  });

  it('two concurrent jobs: a second process sweeping on import cannot clean a quiet first job, which still cleans itself', async () => {
    const a = writeScript('jobA', `import { tempProfile } from '${HELPER}'; import { utimesSync } from 'node:fs'; import { join } from 'node:path';
const p = tempProfile('jobA-'); const old = new Date(Date.now() - 3 * 3600e3); utimesSync(join(p, '.gb-owner.json'), old, old); utimesSync(p, old, old);
console.log('READY ' + p); setTimeout(() => {}, 9000);`); scripts.push(a);
    const b = writeScript('jobB', `import { tempProfile, sweepStaleProfiles } from '${HELPER}'; const p = tempProfile('jobB-'); console.log(JSON.stringify(sweepStaleProfiles())); `); scripts.push(b);
    const child = spawn(process.execPath, [a], { env: env({ GB_NO_PROFILE_SWEEP: '1' }), stdio: ['ignore', 'pipe', 'inherit'] });
    let out = ''; child.stdout!.on('data', d => out += d);
    try {
      expect(await waitFor(() => /READY /.test(out), 15000)).toBe(true);
      const aDir = out.split('READY ')[1].trim();
      const rb = spawnSync(process.execPath, [b], { encoding: 'utf8', env: env(), timeout: 60000 });   // sweep ON (default)
      expect(rb.status).toBe(0);
      expect(existsSync(aDir)).toBe(true);                    // untouched: owner alive although its lease and files are old
      expect(await waitFor(() => !existsSync(aDir), 20000)).toBe(true);   // job A exits by itself and removes its own dir
    } finally { child.kill(); }
  }, 60000);
});

describe('cleanup guarantees', () => {
  it('a launch failure (browser exe missing) still removes the profile', () => {
    const s = writeScript('launchfail', `import { tempProfile } from '${HELPER}'; import { spawn } from 'node:child_process';
const p = tempProfile('launchfail-'); const ch = spawn('definitely-not-a-browser-qa26', ['--user-data-dir=' + p]); ch.on('error', e => { throw e; });
await new Promise(r => setTimeout(r, 5000));`); scripts.push(s);
    const r = runNode(s);
    expect(r.status).not.toBe(0);
    expect(entries()).toEqual([]);
  });

  it('a setup failure after the browser started removes the profile and ends exactly that browser (adopted pid)', async () => {
    const fake = writeScript('fakebrowser', `setInterval(() => {}, 1e6);`); scripts.push(fake);
    const s = writeScript('setupfail', `import { tempProfile, adoptBrowser } from '${HELPER}'; import { spawn } from 'node:child_process';
const p = tempProfile('setupfail-'); const ch = spawn(process.execPath, [${JSON.stringify(fake)}, '--user-data-dir=' + p], { stdio: 'ignore' });
adoptBrowser(p, ch); console.log('PID ' + ch.pid); await new Promise(r => setTimeout(r, 800)); throw new Error('setup failed after browser start');`); scripts.push(s);
    const r = runNode(s);
    expect(r.status).not.toBe(0);
    const pid = Number(/PID (\d+)/.exec(r.stdout)![1]);
    expect(await waitFor(() => entries().length === 0 && !alive(pid))).toBe(true);
  }, 60000);

  it('reaper ends only the adopted browser on the exact --user-data-dir token; similar paths and non-browser strangers survive (logged)', async () => {
    const fake = writeScript('bystander', `setInterval(() => {}, 1e6);`); scripts.push(fake);
    const dir = join(ROOT, 'reap-FFFFFF'); mark(dir, { pid: process.pid, host: hostname() });
    const run = (arg: string) => spawn(process.execPath, [fake, '--user-data-dir=' + arg], { stdio: 'ignore' });
    const adopted = run(dir), longer = run(dir + '-longer'), stranger = run(dir);   // stranger: exact dir token but neither a browser image nor adopted
    try {
      await sleep(800);
      mod.reapProfiles([{ dir, pids: [adopted.pid] }]);
      const gone = await waitFor(() => !alive(adopted.pid!), 20000); if (!gone) console.log('REAPLOG', readFileSyncSafe(join(ROOT, 'reaper.log')));
      expect(gone).toBe(true);          // adopted + verified: killed
      expect(alive(longer.pid!)).toBe(true);                                          // longer path: different token, untouched
      expect(alive(stranger.pid!)).toBe(true);                                        // refused
      expect(await waitFor(() => !existsSync(dir), 20000)).toBe(true);                // then the dir is deleted
      expect(readFileSyncSafe(join(ROOT, 'reaper.log'))).toContain('not killing pid ' + stranger.pid);
    } finally { for (const c of [adopted, longer, stranger]) { try { c.kill(); } catch {} } }
  }, 60000);

  it('nested / duplicate imports share one registry: one exit hook, each dir removed once, no errors', () => {
    const inner = writeScript('inner', `import { tempProfile } from '${HELPER}'; export const p = tempProfile('inner-');`); scripts.push(inner);
    const s = writeScript('nested', `import { tempProfile } from '${HELPER}'; import { tempProfile as t2 } from '${HELPER}?dup'; import { p as innerDir } from '${pathToFileURL(inner).href}';
const a = tempProfile('outer-'), b = t2('dup-');
console.log(JSON.stringify({ exitHooks: process.listenerCount('exit'), sigint: process.listenerCount('SIGINT'), dirs: [a, b, innerDir] }));`); scripts.push(s);
    const r = runNode(s);
    expect(r.status).toBe(0);
    expect(r.stderr).toBe('');
    const j = JSON.parse(r.stdout.trim().split('\n').pop()!);
    expect(j.exitHooks).toBe(1); expect(j.sigint).toBe(1); expect(j.dirs.length).toBe(3);
    expect(entries()).toEqual([]);
  });
});
