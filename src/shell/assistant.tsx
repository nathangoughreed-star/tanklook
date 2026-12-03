// AI1 phase 2: the developer-only assistant panel (dev server + ?assistant=1; see App.tsx). Collapsible, minimal. It sends the request to the
// local endpoint and shows what the EXECUTOR reports. The owner token is typed here and kept in sessionStorage only; it is never bundled.
import { useState } from 'preact/hooks';
import { openSection } from './open';
import { httpPost, historyAfter, runTurn, type Message, type PendingConfirm, type TurnRecord } from '../assistant/client';
import type { SectionId } from './logic/sections';
import type { Store } from '../scene/store';

const KEY = 'tanklook.assistant.token';
const read = () => { try { return sessionStorage.getItem(KEY) ?? ''; } catch { return ''; } };
interface Line { who: 'you' | 'bot'; text: string; meta?: string }

export function AssistantPanel({ store }: { store: Store }) {
  const [open, setOpen] = useState(false), [token, setToken] = useState(read), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<Line[]>([]), [hist, setHist] = useState<Message[]>([]), [pending, setPending] = useState<PendingConfirm | undefined>();
  const send = async () => {
    const prompt = text.trim(); if (!prompt || busy || !token) return;
    setBusy(true); setText(''); setLines(l => [...l, { who: 'you', text: prompt }]);
    const rec: TurnRecord = await runTurn(store, prompt, httpPost(token), { history: hist, pending, openMenu: (s, g) => openSection(s as SectionId, g) });
    const cost = rec.calls.reduce((a, c) => a + c.usage.costUsd, 0), tok = rec.calls.reduce((a, c) => a + c.usage.inputTokens + c.usage.outputTokens, 0);
    setLines(l => [...l, { who: 'bot', text: rec.reply, meta: `${rec.outcome} · ${rec.calls.length} call(s) · ${tok} tokens · $${cost.toFixed(4)}` }]);
    setHist(h => historyAfter(h, rec)); setPending(rec.pending); setBusy(false);
  };
  const box = 'position:fixed;left:12px;bottom:12px;z-index:60;font:13px system-ui;color:#111';
  if (!open) return <button type="button" style={`${box};padding:6px 10px;border-radius:6px;border:1px solid #888;background:#fff`} onClick={() => setOpen(true)} data-testid="assistant-open">Assistant (dev)</button>;
  return (
    <div style={`${box};width:340px;max-height:60vh;display:flex;flex-direction:column;background:#fff;border:1px solid #888;border-radius:8px;box-shadow:0 2px 12px #0004`} data-testid="assistant-panel">
      <div style="display:flex;justify-content:space-between;padding:6px 10px;border-bottom:1px solid #ddd"><b>Assistant (private dev prototype)</b><button type="button" onClick={() => setOpen(false)} aria-label="Collapse">–</button></div>
      {!token ? <div style="padding:8px"><div>Owner token (kept for this tab only):</div>
        <input type="password" autocomplete="off" style="width:100%" onChange={e => { const v = (e.target as HTMLInputElement).value.trim(); try { sessionStorage.setItem(KEY, v); } catch { /* tab only */ } setToken(v); }} /></div> : null}
      <div style="overflow:auto;padding:8px;flex:1">
        {lines.map(l => <div style={`margin:4px 0;white-space:pre-wrap;${l.who === 'you' ? 'font-weight:600' : ''}`}>{l.text}{l.meta ? <div style="font-size:11px;color:#666">{l.meta}</div> : null}</div>)}
        {!lines.length ? <div style="color:#666">Try: "I want a planted 40 gallon breeder". Manual controls and Undo work as always.</div> : null}
      </div>
      <div style="display:flex;gap:6px;padding:8px;border-top:1px solid #ddd">
        <input style="flex:1" value={text} disabled={busy || !token} placeholder={busy ? 'Working…' : 'Ask for a change'} onInput={e => setText((e.target as HTMLInputElement).value)} onKeyDown={e => { if (e.key === 'Enter') void send(); }} />
        <button type="button" disabled={busy || !token || !text.trim()} onClick={() => void send()}>Send</button>
        <button type="button" disabled={!store.canUndo} onClick={() => store.undo()} title="Undo the last change (one step per assistant request)">Undo</button>
      </div>
    </div>
  );
}
