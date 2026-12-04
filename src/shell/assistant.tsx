// AI1 / R299: the assistant panel, an OPT-IN experiment. It is rendered only when the page URL carries ?assistant (App.tsx), and then only while the
// local bridge (scripts/assistant-bridge.mjs, 127.0.0.1) answers its health check; otherwise nothing is drawn. Collapsed by default, never part of
// any default flow. The owner token comes from the URL fragment the bridge prints (#bridge=...), is moved to sessionStorage and removed from the
// address bar; it is never bundled and never sent anywhere but the bridge.
import { useEffect, useRef, useState } from 'preact/hooks';
import { openSection } from './open';
import { httpPost, reportOutcome, type TurnRecord } from '../assistant/client';
import { AssistantSession } from '../assistant/session';
import type { SectionId } from './logic/sections';
import type { Store } from '../scene/store';

const KEY = 'tanklook.assistant.token';
export const BRIDGE = 'http://127.0.0.1:8787/assistant-api';
const readToken = (): string => {
  try {
    const m = /(?:^|[#&])bridge=([A-Za-z0-9]{24,128})/.exec(location.hash);
    if (m) { sessionStorage.setItem(KEY, m[1]); history.replaceState(null, '', location.pathname + location.search); }
    return sessionStorage.getItem(KEY) ?? '';
  } catch { return ''; }
};
async function healthy(): Promise<boolean> {
  try { const r = await fetch(`${BRIDGE}/health`, { signal: AbortSignal.timeout(2500) }); return r.ok && (await r.json()).service === 'yourarium-assistant-bridge'; } catch { return false; }
}
interface Line { who: 'you' | 'bot'; text: string; meta?: string }

export function AssistantPanel({ store }: { store: Store }) {
  const [up, setUp] = useState(false), [open, setOpen] = useState(false), [token, setToken] = useState(readToken), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<Line[]>([]), [held, setHeld] = useState(false);
  const sess = useRef<AssistantSession>();
  const session = () => sess.current ??= new AssistantSession(store, b => httpPost(token, BRIDGE)(b), (s, g) => openSection(s as SectionId, g));
  useEffect(() => {   // one check at load and one each time the tab regains focus (no timer): start the bridge, come back, it appears
    let live = true; const check = () => { void healthy().then(ok => { if (live) setUp(ok); }); };
    check(); addEventListener('focus', check); return () => { live = false; removeEventListener('focus', check); };
  }, []);
  const show = (rec: TurnRecord) => {
    const cost = rec.calls.reduce((a, c) => a + c.usage.costUsd, 0), tok = rec.calls.reduce((a, c) => a + c.usage.inputTokens + c.usage.outputTokens, 0);
    setLines(l => [...l, { who: 'bot', text: rec.reply, meta: rec.calls.length ? `${rec.outcome} · ${rec.calls.length} call(s) · ${tok} tokens · ~$${cost.toFixed(4)} (plan usage)` : rec.outcome }]);
    void reportOutcome(token, BRIDGE, rec); setHeld(!!session().pending);
  };
  const send = async () => {
    const prompt = text.trim(); if (!prompt || busy || !token) return;
    setBusy(true); setText(''); setHeld(false); setLines(l => [...l, { who: 'you', text: prompt }]);
    show(await session().send(prompt)); setBusy(false);
  };
  const accept = () => { if (busy) return; const rec = session().accept(); setLines(l => [...l, { who: 'you', text: 'Accept' }]); if (rec) show(rec); setHeld(false); };
  const cancel = () => { if (session().cancel()) setLines(l => [...l, { who: 'you', text: 'Cancel' }, { who: 'bot', text: 'Cancelled. Nothing was changed.' }]); setHeld(false); };
  if (!up) return null;   // no bridge, no panel
  const box = 'position:fixed;left:12px;bottom:12px;z-index:60;font:13px system-ui;color:#111';
  if (!open) return <button type="button" style={`${box};padding:6px 10px;border-radius:6px;border:1px solid #888;background:#fff`} onClick={() => setOpen(true)} data-testid="assistant-open">Assistant (experiment)</button>;
  return (
    <div style={`${box};width:340px;max-height:60vh;display:flex;flex-direction:column;background:#fff;border:1px solid #888;border-radius:8px;box-shadow:0 2px 12px #0004`} data-testid="assistant-panel">
      <div style="display:flex;justify-content:space-between;padding:6px 10px;border-bottom:1px solid #ddd"><b>Assistant (private experiment)</b><button type="button" onClick={() => setOpen(false)} aria-label="Collapse">–</button></div>
      {!token ? <div style="padding:8px"><div>Open the link the bridge printed, or paste its token (kept for this tab only):</div>
        <input type="password" autocomplete="off" style="width:100%" onChange={e => { const v = (e.target as HTMLInputElement).value.trim(); try { sessionStorage.setItem(KEY, v); } catch { /* tab only */ } setToken(v); }} /></div> : null}
      <div style="overflow:auto;padding:8px;flex:1">
        {lines.map(l => <div style={`margin:4px 0;white-space:pre-wrap;${l.who === 'you' ? 'font-weight:600' : ''}`}>{l.text}{l.meta ? <div style="font-size:11px;color:#666">{l.meta}</div> : null}</div>)}
        {!lines.length ? <div style="color:#666">Try: "I want a planted 40 gallon breeder". Manual controls and Undo work as always; the model only proposes, the app checks and applies.</div> : null}
      </div>
      {held ? <div style="display:flex;gap:6px;padding:8px;border-top:1px solid #ddd;background:#fff7e0" data-testid="assistant-confirm"><span style="flex:1">Apply the change above?</span>
        <button type="button" onClick={accept} disabled={busy} data-testid="assistant-accept">Accept</button><button type="button" onClick={cancel} data-testid="assistant-cancel">Cancel</button></div> : null}
      <div style="display:flex;gap:6px;padding:8px;border-top:1px solid #ddd">
        <input style="flex:1" value={text} disabled={busy || !token} placeholder={busy ? 'Working…' : 'Ask for a change'} onInput={e => setText((e.target as HTMLInputElement).value)} onKeyDown={e => { if (e.key === 'Enter') void send(); }} />
        <button type="button" disabled={busy || !token || !text.trim()} onClick={() => void send()}>Send</button>
        <button type="button" disabled={!store.canUndo} onClick={() => store.undo()} title="Undo the last change (one step per assistant request)">Undo</button>
      </div>
    </div>
  );
}
