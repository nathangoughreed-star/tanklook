// Heap-snapshot differ (PF2 A4 retention). node --max-old-space-size=12000 scripts/heapsnap-diff.mjs <old.heapsnapshot> <new.heapsnapshot> [--class Mesh] [--sample 300] [--out f.json]
// 1. constructor-name count / self-size diff (top growers). 2. Objects of --class that exist in <new> but not in <old> (node ids are stable inside one
// session) are traced to a GC root by BFS (weak edges skipped); the retainer chains (leaf up to the root, edge names + node names) are aggregated by
// signature so the dominant owner shows as one line with a count. Output is sanitized: constructor names, edge names, ids only, no string contents.
import { readFileSync, writeFileSync } from 'node:fs';
const a = process.argv.slice(2), pos = a.filter((x, i) => !x.startsWith('--') && !(i && a[i - 1].startsWith('--')));
const opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const SKIPWM = a.includes('--skip-weakmap'); // ephemeron pairs hold the value only while the KEY is alive: skipping them finds the real owner of the key
const cls = opt('class', 'Mesh'), sample = Number(opt('sample', '300')), out = opt('out', '');
function load(f) {
  const j = JSON.parse(readFileSync(f, 'utf8')), m = j.snapshot.meta, nf = m.node_fields.length, ef = m.edge_fields.length;
  const N = j.nodes, E = j.edges, S = j.strings, nt = m.node_types[0], et = m.edge_types[0];
  const iT = m.node_fields.indexOf('type'), iN = m.node_fields.indexOf('name'), iId = m.node_fields.indexOf('id'), iSz = m.node_fields.indexOf('self_size'), iEc = m.node_fields.indexOf('edge_count');
  const jT = m.edge_fields.indexOf('type'), jN = m.edge_fields.indexOf('name_or_index'), jTo = m.edge_fields.indexOf('to_node');
  const n = N.length / nf, first = new Uint32Array(n + 1); let e = 0;
  for (let i = 0; i < n; i++) { first[i] = e; e += N[i * nf + iEc]; } first[n] = e;
  return { N, E, S, nf, ef, nt, et, iT, iN, iId, iSz, jT, jN, jTo, n, first };
}
const name = (g, i) => g.S[g.N[i * g.nf + g.iN]], type = (g, i) => g.nt[g.N[i * g.nf + g.iT]], id = (g, i) => g.N[i * g.nf + g.iId];
function classes(g) { const c = new Map(); for (let i = 0; i < g.n; i++) { const t = type(g, i); if (t !== 'object' && t !== 'native' && t !== 'array' && t !== 'closure') continue; const k = t + ':' + name(g, i); const r = c.get(k) ?? [0, 0]; r[0]++; r[1] += g.N[i * g.nf + g.iSz]; c.set(k, r); } return c; }
const g1 = load(pos[0]), g2 = load(pos[1]);
const c1 = classes(g1), c2 = classes(g2), diff = [];
for (const [k, [n2, s2]] of c2) { const [n1 = 0, s1 = 0] = c1.get(k) ?? []; if (n2 - n1 > 20) diff.push({ k, d: n2 - n1, n1, n2, dBytes: s2 - s1 }); }
diff.sort((x, y) => y.d - x.d);
console.log('top count growers (new - old):'); for (const x of diff.slice(0, 25)) console.log(' ', x.k.padEnd(40), '+' + x.d, `(${x.n1} -> ${x.n2})`, (x.dBytes / 1048576).toFixed(2) + ' MiB self');
// BFS from root over the new snapshot
const parent = new Int32Array(g2.n).fill(-1), pedge = new Int32Array(g2.n).fill(-1), seen = new Uint8Array(g2.n), q = new Int32Array(g2.n); let h = 0, t = 0; q[t++] = 0; seen[0] = 1;
while (h < t) { const u = q[h++]; for (let k = g2.first[u]; k < g2.first[u + 1]; k++) { const ty = g2.et[g2.E[k * g2.ef + g2.jT]]; if (ty === 'weak' || ty === 'shortcut') continue; const v = g2.E[k * g2.ef + g2.jTo] / g2.nf; if (SKIPWM && ty === 'internal' && String(g2.S[g2.E[k * g2.ef + g2.jN]]).includes('pair in WeakMap')) continue; if (!seen[v]) { seen[v] = 1; parent[v] = u; pedge[v] = k; q[t++] = v; } } }
const ids1 = new Set(); for (let i = 0; i < g1.n; i++) ids1.add(id(g1, i));
const fresh = []; for (let i = 0; i < g2.n; i++) if (name(g2, i) === cls && type(g2, i) === 'object' && !ids1.has(id(g2, i))) fresh.push(i);
console.log(`\nnew ${cls} objects (ids not in old): ${fresh.length}; tracing ${Math.min(sample, fresh.length)}`);
const sig = new Map(), step = Math.max(1, Math.floor(fresh.length / sample));
for (let s = 0; s < fresh.length && sig.size < 5000; s += step) {
  let v = fresh[s], chain = [], guard = 0;
  while (v > 0 && guard++ < 60) { const k = pedge[v], ty = g2.et[g2.E[k * g2.ef + g2.jT]], nm = (ty === 'element' || ty === 'hidden') ? '[' + ty + ']' : g2.S[g2.E[k * g2.ef + g2.jN]]; chain.push(`${name(g2, parent[v]).slice(0, 40)}.${nm}`); v = parent[v]; if (v < 0) break; }
  const key = chain.slice(0, 14).join(' <- '); sig.set(key, (sig.get(key) ?? 0) + 1);
}
const top = [...sig.entries()].sort((x, y) => y[1] - x[1]).slice(0, 8);
console.log('\nretainer chains, leaf first (owner.edge <- ...), count of sampled objects:'); for (const [k, c] of top) console.log(c, k.slice(0, 900));
if (out) writeFileSync(out, JSON.stringify({ old: pos[0].split(/[\\/]/).pop(), new: pos[1].split(/[\\/]/).pop(), cls, freshCount: fresh.length, topGrowers: diff.slice(0, 40), chains: top }, null, 1));
