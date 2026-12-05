// SG1 (B-3): uploaded background pictures live under `tanklook.img.<id>` and nothing ever removed one (src/scene/images.ts), so they
// only filled the browser's storage until saves failed. At boot, remove the ones no stored tank refers to.
// Conservative on purpose: a picture is kept when its id appears ANYWHERE in the text of the autosave, the camera record, a kept copy
// (unreadable / other tab) or any saved tank (every `tanklook.lib.*` key, indexed or not). The scan is plain text, so a save the
// parser would reject still keeps its pictures.
const IMG = 'tanklook.img.';

export function sweepImages(storage?: Storage): number {
  let st: Storage | undefined;
  try { st = storage ?? globalThis.localStorage; } catch { return 0; }
  if (!st) return 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k) keys.push(k); }
    const ids = keys.filter(k => k.startsWith(IMG)).map(k => k.slice(IMG.length));
    if (!ids.length) return 0;
    let texts = '';
    for (const k of keys) if (k.startsWith('tanklook.scene') || k.startsWith('tanklook.lib.')) texts += (st.getItem(k) ?? '') + '\n';
    let n = 0;
    for (const id of ids) if (!texts.includes(id)) { st.removeItem(IMG + id); n++; }
    return n;
  } catch { return 0; }
}
