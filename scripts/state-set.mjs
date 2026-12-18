// Update ONE entry of research/chatgpt/current.json without touching anyone else's, and send it through the light lane (no train, no build,
// no deploy). Safe for concurrent lanes: the patch is applied to a FRESH origin/main in a throwaway worktree, never to your working copy.
//   node scripts/state-set.mjs R300 --next claude --action "variants A/B1 benchmarked; analyze" --state executing --blocker none --lane PO1
//   options: --next --state --action --stage --decision --blocker (none clears) --question --recommendation --reason --tier --note
//            --evidence-add <text> (repeatable)  --create  --lane <ID> (audit label)  --dry-run  --wait (poll until landed; re-applies on a conflict, 3 tries)
// Hand-set only INTENT: next actor, next deliverable, decision needed. Stage queued/merged/live and execution state are derived (current-sync, Control Center).
// Exit: 0 queued (or landed with --wait), 2 --wait timed out/failed, 6 bad usage/validation, 7 push failed.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyTop, applyPatch, validateEntry, PATCH_FIELDS } from './state-lib.mjs';

const argv = process.argv.slice(2), id = argv[0];
const flag = n => argv.includes('--' + n);
const val = n => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : undefined; };
const all = n => argv.flatMap((a, i) => a === '--' + n ? [argv[i + 1]] : []);
const die = (c, m) => { console.error('state-set: ' + m); process.exit(c); };
if (!/^(R\d+|TOP)$/.test(id || '')) die(6, 'usage: node scripts/state-set.mjs R<n> --next ... --action ... (see header)');
const patch = {};
for (const f of PATCH_FIELDS) if (val(f) !== undefined) patch[f] = val(f);
if (patch.waitsFor && patch.waitsFor !== 'none') patch.waitsFor = patch.waitsFor.split(',').map(x => x.trim()).filter(Boolean); // comma list
if (patch.priority && patch.priority !== 'none') patch.priority = Number(patch.priority);
if (id === 'TOP') { if (val('concurrency') === undefined) die(6, 'usage: node scripts/state-set.mjs TOP --concurrency \'{"limit":n,"source":"...","override":{...}}\''); try { patch.concurrency = JSON.parse(val('concurrency')); } catch { die(6, 'concurrency must be JSON'); } }
if (all('evidence-add').length) patch.evidenceAdd = all('evidence-add');
if (!Object.keys(patch).length) die(6, 'nothing to set');
const lane = (val('lane') || 'x').replace(/[^\w-]/g, '').slice(0, 12) || 'x';
const git = (a, cwd) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const gitOk = (a, cwd) => { try { return git(a, cwd); } catch { return null; } };
const CP = 'research/chatgpt/current.json';

function attempt() {
  git(['fetch', '-q', 'origin', 'main']);
  const dir = mkdtempSync(join(tmpdir(), 'gb-state-')), wt = join(dir, 'wt');
  try {
    git(['worktree', 'add', '-q', '--detach', wt, 'origin/main']);
    const cur = JSON.parse(readFileSync(join(wt, CP), 'utf8'));
    const base = Object.fromEntries(Object.keys(patch).filter(k => k !== 'evidenceAdd').map(k => [k, cur.entries[id]?.[k] ?? null]));
    const TOP = id === 'TOP';
    let applied; try { applied = TOP ? applyTop(cur, patch.concurrency) : applyPatch(cur, id, patch, new Date().toISOString().slice(0, 19) + 'Z', { create: flag('create') }); } catch (e) { die(6, 'validation: ' + e.message); }
    const { cur: next, changed } = applied;
    const errs = TOP ? [] : validateEntry(id, next.entries[id]); if (errs.length) /* only the entry being saved: another row's old problem must not block this save */ die(6, 'validation: ' + errs.slice(0, 4).join('; '));
    if (flag('dry-run')) { console.log(JSON.stringify(TOP ? next.concurrency : next.entries[id], null, 2)); return { dry: true }; }
    writeFileSync(join(wt, CP), JSON.stringify(next, null, 2) + '\n');
    git(['-c', 'user.name=' + (gitOk(['config', 'user.name']) || 'state-set'), '-c', 'user.email=' + (gitOk(['config', 'user.email']) || 'state-set@users.noreply.github.com'),
      'commit', '-q', '-am', `state: ${id} ${changed.join(',') || 'verified'} [${lane}]`], wt);
    const name = `state-${id}-${lane}-${git(['rev-parse', '--short=8', 'HEAD'], wt)}`;
    try { git(['push', '-q', 'origin', `HEAD:refs/heads/ready/${name}`], wt); } catch (e) { die(7, 'push failed: ' + String(e.stderr || e.message).slice(0, 200)); }
    console.log(`state-set: queued ready/${name} (${changed.join(', ') || 'verified stamp only'}); light lane lands it in about a minute, no build or deploy`);
    return { name, sha: git(['rev-parse', 'HEAD'], wt), base };
  } finally { gitOk(['worktree', 'remove', '--force', wt]); rmSync(dir, { recursive: true, force: true }); }
}

let r = attempt();
if (r.dry || !flag('wait')) process.exit(0);
if (id === 'TOP') die(6, '--wait is not supported for TOP');
const sleep = ms => new Promise(res => setTimeout(res, ms));
const want = (k, v) => (v === 'none' && k === 'blocker' ? null : v);
const origBase = r.base; // values of the touched fields BEFORE this caller's first attempt: the basis for detecting a same-field conflict
for (let tries = 1; ; tries++) {
  const deadline = Date.now() + 8 * 60000;
  let landed = false, dead = false;
  for (;;) {
    await sleep(20000);
    gitOk(['fetch', '-q', '--prune', 'origin', 'main', '+refs/heads/ready/*:refs/remotes/origin/ready/*', '+refs/heads/failed/*:refs/remotes/origin/failed/*']);
    // landed = THIS attempt's commit is in main's history (ancestry, not field equality: a later writer may have changed the same field since)
    if (gitOk(['merge-base', '--is-ancestor', r.sha, 'origin/main']) !== null) { landed = true; break; }
    if (gitOk(['rev-parse', '--verify', '-q', `origin/failed/${r.name}`]) || !gitOk(['rev-parse', '--verify', '-q', `origin/ready/${r.name}`])) { dead = true; break; }
    if (Date.now() > deadline) { console.log('state-set: not landed within 8 min (entry still waiting in ready/)'); process.exit(2); }
  }
  if (landed) {
    const e = JSON.parse(gitOk(['show', `origin/main:${CP}`]) || '{"entries":{}}').entries[id] || {};
    const later = Object.entries(patch).filter(([k, v]) => k !== 'evidenceAdd' && e[k] !== want(k, v)).map(([k]) => k);
    console.log('state-set: landed on main' + (later.length ? ` (a LATER update has since changed ${later.join(', ')}; it was not overwritten)` : ''));
    process.exit(0);
  }
  // never landed (failed/ or the ref vanished without main containing it): replay only if nobody else touched these fields meanwhile
  const e = JSON.parse(gitOk(['show', `origin/main:${CP}`]) || '{"entries":{}}').entries[id] || {};
  const clash = Object.entries(patch).filter(([k, v]) => k !== 'evidenceAdd' && (e[k] ?? null) !== (origBase[k] ?? null) && e[k] !== want(k, v)).map(([k]) => k);
  if (clash.length) { console.log(`state-set: NOT replayed: ${clash.join(', ')} of ${id} changed on main by another writer since your first attempt; review the current value and re-run if your update still applies`); process.exit(2); }
  if (tries >= 3) { console.log('state-set: could not land after 3 attempts'); process.exit(2); }
  console.log('state-set: re-applying on the latest main (no one else changed these fields)'); r = attempt();
}
