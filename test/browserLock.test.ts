// @ts-nocheck -- node-only test (files and processes); this project's tsconfig has no node types, vitest does not type-check
// The shared PC's browser lock (scripts/lib/browser-lock.mjs; Nathan 2026-12-15: limit by free memory, timing runs alone, dead locks cleared).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

let dir: string, L: any;
const GB = 2 ** 30, plenty = { free: () => 30 * GB, waitMin: 0 }, f = (n: number) => join(dir, `gb-browser-c38${n > 1 ? '-' + n : ''}.lock`);
const deadPid = () => spawnSync(process.execPath, ['-e', '0']).pid;
beforeEach(async () => { dir = mkdtempSync(join(tmpdir(), 'gblock-')); process.env.GB_LOCK_DIR = dir; vi.resetModules(); L = await import('../scripts/lib/browser-lock.mjs' as string); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { delete process.env.GB_LOCK_DIR; rmSync(dir, { recursive: true, force: true }); vi.restoreAllMocks(); });

describe('browser lock', () => {
  it('lets ordinary jobs run together up to the maximum, then makes the next one wait', async () => {
    const r = []; for (let i = 0; i < L.MAX; i++) r.push(await L.browserSlot('J' + i, plenty));
    await expect(L.browserSlot('late', plenty)).rejects.toThrow(/not free/);
    r[1](); const again = await L.browserSlot('late', plenty);
    again(); r.forEach(x => x()); expect(readdirSync(dir)).toEqual([]);
  });
  it('with little free memory only the first browser runs', async () => {
    const low = { free: () => 5 * GB, waitMin: 0 }, a = await L.browserSlot('A', low);
    await expect(L.browserSlot('B', low)).rejects.toThrow(/not free/); a();
  });
  it('counts browsers that are still starting: their memory does not show yet', () => {
    expect(L.memoryAllows(6 * GB, 1)).toBe(true); expect(L.memoryAllows(6 * GB, 2)).toBe(false); expect(L.memoryAllows(10 * GB, 3)).toBe(true);
  });
  it('a timing run needs every slot, and nobody joins it', async () => {
    const a = await L.browserSlot('A', plenty);
    await expect(L.browserSlot('T', { ...plenty, exclusive: true })).rejects.toThrow(/not free/);
    expect(readdirSync(dir)).toHaveLength(1); a();   // the failed attempt kept nothing
    const t = await L.browserSlot('T', { ...plenty, exclusive: true });
    await expect(L.browserSlot('B', plenty)).rejects.toThrow(/not free/); t(); expect(readdirSync(dir)).toEqual([]);
  });
  it('a running heavy job keeps the extra slots shut; one whose process is gone does not', async () => {
    const a = await L.browserSlot('A', plenty);
    writeFileSync(join(dir, 'gb-heavy.lock'), `${process.pid} node x`); await expect(L.browserSlot('B', plenty)).rejects.toThrow(/not free/);
    writeFileSync(join(dir, 'gb-heavy.lock'), `${deadPid()} node x`); (await L.browserSlot('B', plenty))(); a();
  });
  it('clears a lock whose process is gone and an old nameless one, and keeps live and recent ones', async () => {
    writeFileSync(f(1), `X pid=${deadPid()} abc`); writeFileSync(f(2), 'GC1'); const old = Date.now() / 1000 - 51 * 3600; utimesSync(f(2), old, old);
    writeFileSync(f(3), 'recent'); writeFileSync(f(4), `Y pid=${process.pid} def`); utimesSync(f(4), old, old);
    const t = await L.browserSlot('A', plenty); expect(existsSync(f(2))).toBe(false); expect(existsSync(f(3)) && existsSync(f(4))).toBe(true); t();
  });
  it('release removes only its own lock', async () => {
    const a = await L.browserSlot('A', plenty); writeFileSync(f(1), 'someone else'); a(); expect(existsSync(f(1))).toBe(true);
  });
});
