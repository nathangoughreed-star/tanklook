// AI1 phase 2: application-enforced spend cap. Single local process, so reserve/settle are atomic by construction (no await between
// the check and the write). State survives restarts (atomic file write). A reservation still open at startup (a crash mid-call) is
// charged at its full maximum: uncertainty is always counted as spent. A corrupt state file throws: the server then fails closed.
import fs from 'node:fs';
import path from 'node:path';

const monthOf = d => d.toISOString().slice(0, 7);

export function createBudget({ file, capUsd, now = () => new Date() }) {
  let st;
  const save = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); const t = file + '.tmp'; fs.writeFileSync(t, JSON.stringify(st)); fs.renameSync(t, file); };
  const roll = () => { const m = monthOf(now()); if (st.month !== m) { st = { month: m, spentUsd: 0, open: {}, calls: 0 }; save(); } };
  if (fs.existsSync(file)) {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));   // throws on corruption: fail closed
    if (typeof j.month !== 'string' || !Number.isFinite(j.spentUsd) || typeof j.open !== 'object') throw new Error('budget file is malformed');
    st = { month: j.month, spentUsd: j.spentUsd, open: j.open ?? {}, calls: j.calls ?? 0 };
    for (const v of Object.values(st.open)) st.spentUsd += v;   // crashed mid-call: charge the maximum
    st.open = {}; save();
  } else { st = { month: monthOf(now()), spentUsd: 0, open: {}, calls: 0 }; save(); }
  let n = 0;
  const reservedUsd = () => Object.values(st.open).reduce((a, b) => a + b, 0);
  return {
    /** Reserve the worst case before dispatch. null = would exceed the cap (nothing reserved). */
    reserve(maxUsd) {
      roll();
      if (!(maxUsd > 0) || st.spentUsd + reservedUsd() + maxUsd > capUsd) return null;
      const id = `r${Date.now().toString(36)}${++n}`; st.open[id] = maxUsd; save(); return id;
    },
    /** actualUsd = provider-reported cost; null = unknown (timeout): keep the full reservation as spent. */
    settle(id, actualUsd) {
      const max = st.open[id]; if (max === undefined) return;
      delete st.open[id]; st.spentUsd += actualUsd === null ? max : Math.min(actualUsd, max); st.calls++; save();
    },
    status() { roll(); return { month: st.month, spentUsd: +st.spentUsd.toFixed(6), reservedUsd: +reservedUsd().toFixed(6), capUsd, calls: st.calls }; },
  };
}
