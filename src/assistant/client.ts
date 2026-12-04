// AI1 phase 2: the browser side of one assistant turn. The model only ever PROPOSES: its output is parsed by parseBatch and run by
// runCommands, which checks catalogs, locks and revision. The user sees what the executor reports, never the model's own claim of success.
// Read tools (search_catalog) run here against the real catalogs; the server holds the key, the prompt, the tool list and every limit.
import { parseBatch } from './commands';
import { runCommands, type CommandResult, type OpenMenu } from './execute';
import { searchCatalog, tankContext, type SearchKind, type TankContext } from './context';
import type { Store } from '../scene/store';

export interface Block { type: string; id?: string; name?: string; input?: unknown; text?: string; tool_use_id?: string; content?: string }
export interface Message { role: 'user' | 'assistant'; content: string | Block[] }
export interface StepUsage { inputTokens: number; outputTokens: number; costUsd: number; latencyMs: number; requestId?: string; model?: string }
export type StepResponse = { turnId: string; content: Block[]; stopReason: string; usage: StepUsage } | { error: { code: string; message: string } };
export type Post = (body: { turnId?: string; messages: Message[] }) => Promise<StepResponse>;

export const MAX_CALLS = 3;
/** The model can never confirm for the person: its own `confirm` flags are stripped, and a held batch runs only when the person presses Accept
 * (confirmPending). No typed text confirms anything (R299 correction: "Okay, don't replace it" used to be read as a yes). */
export interface PendingConfirm { revision: number; actions: unknown[] }
const noConfirm = (a: unknown) => { if (a && typeof a === 'object') { const { confirm: _c, ...rest } = a as Record<string, unknown>; return rest; } return a; };
const withConfirm = (a: unknown) => { const r = a as { type?: string }; return r?.type === 'set_tank_preset' || r?.type === 'generate_aquarium' ? { ...(a as object), confirm: true } : a; };
const SEARCH_KINDS: SearchKind[] = ['tank_preset', 'stand', 'style'];

/** What a turn did, for the panel and for the evaluation record. */
export interface TurnRecord {
  prompt: string; turnId?: string;
  /** what the person is shown; built from executor results (or the model's question when it proposed nothing) */
  reply: string;
  outcome: 'applied' | 'rejected' | 'no_action' | 'error';
  contextBefore: TankContext; contextAfter: TankContext;
  calls: { usage: StepUsage; blocks: Block[] }[];
  searches: { input: unknown; hits: number }[];
  proposed?: unknown; result?: CommandResult;
  /** set when the executor asked for confirmation: only the Accept control runs exactly this, against the same saved revision (stale if anything changed) */
  pending?: PendingConfirm;
  error?: string;
}

const REASONS: Record<string, string> = {
  stale_revision: 'The design changed while I was working, so I applied nothing. Ask again and I will use the current design.',
  needs_confirmation: 'That would replace things already in your tank. Press Accept to apply it, or Cancel to leave your tank as it is.',
  discovery_open: 'Discovery is open and holds the design. Close it, then ask again.',
  locked: 'A locked item would change, so I applied nothing.', kit_locked: 'A kit or bundle locks part of this design, so I applied nothing.',
};

export function summarize(r: CommandResult): string {
  if (r.status === 'duplicate') return 'That request was already handled; nothing more was changed.';
  const lines = r.actions.filter(a => a.detail).map(a => `${a.status === 'applied' ? '✓' : a.status === 'rejected' ? '✗' : '·'} ${a.detail}`);
  if (!r.ok) return `${r.reason && REASONS[r.reason] ? REASONS[r.reason] + '\n' : 'Nothing was changed.\n'}${lines.filter(l => !l.startsWith('·')).join('\n')}`.trim();
  return `${lines.join('\n')}\n(Undo reverts all of it in one step.)`;
}

/** The person pressed Accept on the held change: no model call, same saved revision, so any change made meanwhile makes it stale and nothing is applied. */
export function confirmPending(store: Store, pending: PendingConfirm, openMenu?: OpenMenu): TurnRecord {
  const before = tankContext(store);
  const batch = { schemaVersion: 1, expectedRevision: pending.revision, requestId: `confirm-${store.rev}-${Date.now().toString(36)}`, actions: pending.actions.map(withConfirm) };
  const result = runCommands(store, batch, openMenu);
  return { prompt: '(Accept)', reply: summarize(result), outcome: result.status === 'applied' ? 'applied' : 'rejected', contextBefore: before, contextAfter: tankContext(store), calls: [], searches: [], proposed: batch, result };
}

/** One user request. `post` is the transport (the local server in the app, a fixture in tests). Never throws. */
export async function runTurn(store: Store, prompt: string, post: Post, opts: { history?: Message[]; openMenu?: OpenMenu } = {}): Promise<TurnRecord> {
  const before = tankContext(store);
  const rec: TurnRecord = { prompt, reply: '', outcome: 'error', contextBefore: before, contextAfter: before, calls: [], searches: [] };
  const finish = (patch: Partial<TurnRecord>): TurnRecord => { Object.assign(rec, patch); rec.contextAfter = tankContext(store); return rec; };
  const messages: Message[] = [...(opts.history ?? []), { role: 'user', content: `Current design: ${JSON.stringify(before)}\n\nRequest: ${prompt}` }];
  let turnId: string | undefined;
  try {
    for (let call = 0; call < MAX_CALLS; call++) {
      const r = await post({ ...(turnId ? { turnId } : {}), messages });
      if ('error' in r) return finish({ outcome: 'error', error: r.error.code, reply: `The assistant is not available (${r.error.message}). Everything else works as usual.` });
      turnId = r.turnId; rec.turnId = turnId; rec.calls.push({ usage: r.usage, blocks: r.content });
      messages.push({ role: 'assistant', content: r.content });
      const uses = r.content.filter(b => b.type === 'tool_use');
      const text = r.content.filter(b => b.type === 'text').map(b => b.text ?? '').join('\n').trim();
      if (!uses.length) return finish({ outcome: 'no_action', reply: text || 'I did not find anything to change.' });
      const apply = uses.find(b => b.name === 'apply_actions');
      if (apply) {   // the only write path: parse, then the executor decides
        const batch = { schemaVersion: 1, expectedRevision: before.revision, requestId: `${turnId}-${apply.id ?? 'a'}`.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 64), actions: ((apply.input as { actions?: unknown })?.actions as unknown[] | undefined)?.map?.(noConfirm) };
        const parsed = parseBatch(batch);
        if (!parsed.ok) return finish({ outcome: 'rejected', proposed: batch, reply: `I could not turn that into a valid change (${parsed.error}). Nothing was changed.` });
        const result = runCommands(store, batch, opts.openMenu);
        return finish({ outcome: result.status === 'applied' ? 'applied' : 'rejected', proposed: batch, result, reply: summarize(result), ...(result.reason === 'needs_confirmation' ? { pending: { revision: before.revision, actions: batch.actions as unknown[] } } : {}) });
      }
      const results: Block[] = uses.map(b => {
        const i = (b.input ?? {}) as { kind?: SearchKind; query?: string; limit?: number };
        if (b.name !== 'search_catalog' || !i.kind || !SEARCH_KINDS.includes(i.kind)) return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify({ error: 'unsupported request' }) };
        const res = searchCatalog(store, { kind: i.kind, query: typeof i.query === 'string' ? i.query.slice(0, 80) : undefined, limit: i.limit });
        rec.searches.push({ input: i, hits: res.hits.length });
        return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(res) };
      });
      messages.push({ role: 'user', content: results });
    }
    return finish({ outcome: 'no_action', reply: 'I could not settle on a change within my step limit. Nothing was changed; try a simpler request or use the menus.' });
  } catch (e) {
    return finish({ outcome: 'error', error: 'client', reply: `The assistant is not available (${(e as Error).message}). Everything else works as usual.` });
  }
}

/** The compact history carried to the next turn: the person's words and what the executor reported (never the raw tool blocks). */
export const historyAfter = (h: Message[], rec: TurnRecord): Message[] => [...h, { role: 'user', content: rec.prompt }, { role: 'assistant', content: rec.reply.slice(0, 600) }].slice(-6) as Message[];

/** Default transport: the local server, same origin (vite proxies /assistant-api). The owner token is typed into the panel, never bundled. */
export const httpPost = (token: string, base = '/assistant-api'): Post => async body => {
  const res = await fetch(`${base}/step`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(150000) });
  try { return await res.json() as StepResponse; } catch { return { error: { code: `http_${res.status}`, message: 'bad response' } }; }
};

/** Tell the bridge what the app did with the proposal, for its local decision log. Best effort; never blocks or throws. */
export async function reportOutcome(token: string, base: string, rec: TurnRecord): Promise<void> {
  try {
    const turnId = rec.turnId ?? '';
    await fetch(`${base}/report`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ turnId, outcome: rec.outcome, reason: rec.result?.reason ?? rec.error ?? '', summary: rec.reply.slice(0, 500) }) });
  } catch { /* the log is a convenience */ }
}
