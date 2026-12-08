import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
const R = 'C:/Users/nreed/Glass Box/.claude/worktrees/agent-a659a6338fc7a73f2/scripts/';
const F = await import(pathToFileURL(R + 'dqa-flow.mjs').href);
const { sleep } = F;
const url = process.argv[2], out = process.argv[3], ROUNDS = 4;
const log = [];
const b = await F.newBrowser('qa4', out);
try {
  const ta = await F.openApp(b, url, 'A'), tb = await F.openApp(b, url, 'B');
  for (const t of [ta, tb]) await F.blankFresh(t);
  log.push({ ver: await b.version() });
  for (let r = 1; r <= ROUNDS; r++) {
    const na = `QA-A${r}`, nb = `QA-B${r}`;
    await F.rename(ta, na); await F.rename(tb, nb);
    // both tabs click Save at the same wall-clock instant (+-1 ms scheduling), via the page's own timers on the real Save button
    const at = Date.now() + 1500;
    const sched = `(() => { const btn=[...document.querySelectorAll('button')].find(x=>/^Save$/.test(x.innerText.trim())); window.__fired=null; setTimeout(()=>{ window.__fired=Date.now(); btn.click(); }, ${at}-Date.now()); return !!btn; })()`;
    const ok = await Promise.all([ta.ev(sched), tb.ev(sched)]);
    await sleep(2500);
    const sa = await ta.ev('document.body.innerText.match(/Saved [^\\n]*saved\\)/)?.[0] ?? null');
    const sb = await tb.ev('document.body.innerText.match(/Saved [^\\n]*saved\\)/)?.[0] ?? null');
    const fa = await ta.ev('window.__fired'), fb = await tb.ev('window.__fired');
    const st = await ta.storage();
    const idx = JSON.parse(st['tanklook.library'] ?? '[]').map(e => e.name);
    const payloads = Object.keys(st).filter(k => k.startsWith('tanklook.lib.')).map(k => { try { return JSON.parse(st[k]).name; } catch { return '?'; } });
    log.push({ round: r, btnFound: ok, msgA: sa, msgB: sb, fireDeltaMs: fa - fb, index: idx, payloadNames: payloads, bothListed: idx.includes(na) && idx.includes(nb), bothPayloads: payloads.includes(na) && payloads.includes(nb) });
  }
  // reload and read the list as a user would
  await ta.goto(url); await sleep(3000);
  const st2 = await ta.storage();
  log.push({ afterReloadIndex: JSON.parse(st2['tanklook.library'] ?? '[]').map(e => e.name) });
} catch (e) { log.push({ error: String(e) }); }
finally { b.close(); }
writeFileSync(out + '/qa4-browser-race-after-fix.json', JSON.stringify(log, null, 1));
console.log(JSON.stringify(log).slice(0, 3000));
