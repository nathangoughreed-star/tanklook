// GPU timer-query collection for the PX benchmark pages (EXT_disjoint_timer_query_webgl2). Used inside the page: the harness embeds `${makeGpuQueue}` (Function.toString), so this
// function must stay self-contained (no imports, no outer variables). Unit-tested with a fake GL in test/gpuQueue.test.ts.
//
// Why: the first PX2 harness read the query of frame f-3 and dropped whatever was not ready (65 to 207 of 300 survived, with coverage differing by condition, so the medians were
// conditional on collection). Here every query goes into a bounded pending queue, is drained in order as soon as it is available (timer queries complete in issue order), and a bounded
// wait after the last frame resolves the stragglers. Every loss is counted: coverage is reported in total AND per condition (cond = the caller's condition index), so a bias between
// conditions is visible and not only a low overall number.
//   L.gpu[k] receives the ms of sample k (null if never resolved or disjoint); cov = { total, valid, disjoint, lost, byCond: { [cond]: { total, valid, disjoint, lost } } }
export function makeGpuQueue(gl, ext, L, cov, maxPending = 16) {
  const pend = [];
  const slot = c => (cov.byCond[c] ??= { total: 0, valid: 0, disjoint: 0, lost: 0 });
  cov.byCond ??= {};
  for (const k of ['total', 'valid', 'disjoint', 'lost']) cov[k] ??= 0;
  const bump = (c, k) => { cov[k]++; slot(c)[k]++; };
  const drain = () => {
    while (pend.length) {
      const e = pend[0];
      if (!gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) break;
      const dis = ext && gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (dis) { L.gpu[e.k] = null; bump(e.c, 'disjoint'); }
      else { L.gpu[e.k] = +(gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6).toFixed(3); bump(e.c, 'valid'); }
      gl.deleteQuery(e.q); pend.shift();
    }
  };
  return {
    /** A query that has been begun and ended for sample k (condition c). */
    add(q, k, c) {
      bump(c, 'total'); pend.push({ q, k, c });
      if (pend.length > maxPending) { const e = pend.shift(); gl.deleteQuery(e.q); bump(e.c, 'lost'); } // the queue overflowed: counted, never silent
    },
    drain,
    pending: () => pend.length,
    /** After the last frame: wait (async `tick`, e.g. a rAF) up to maxTicks for the rest; whatever is still pending is lost and counted. */
    async finish(tick, maxTicks = 240) {
      for (let j = 0; j < maxTicks && pend.length; j++) { await tick(); drain(); }
      for (const e of pend) { gl.deleteQuery(e.q); bump(e.c, 'lost'); }
      pend.length = 0;
    },
  };
}
