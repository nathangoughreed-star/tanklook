// R299 correction: the panel's conversation state, free of the UI so tests drive the exact logic the panel runs. A held (needs-confirmation) change is
// applied ONLY by accept(); typing anything, including "yes", "okay" or "don't replace it", is a new request and drops the held change.
import { confirmPending, historyAfter, runTurn, type Message, type PendingConfirm, type Post, type TurnRecord } from './client';
import type { OpenMenu } from './execute';
import type { Store } from '../scene/store';

export class AssistantSession {
  hist: Message[] = [];
  pending: PendingConfirm | undefined;
  constructor(private store: Store, private post: Post, private openMenu?: OpenMenu) {}
  async send(prompt: string): Promise<TurnRecord> {
    this.pending = undefined;   // a new message never confirms the old one
    const rec = await runTurn(this.store, prompt, this.post, { history: this.hist, openMenu: this.openMenu });
    this.hist = historyAfter(this.hist, rec); this.pending = rec.pending; return rec;
  }
  accept(): TurnRecord | undefined {
    const p = this.pending; if (!p) return undefined;
    this.pending = undefined;   // one press, one attempt
    const rec = confirmPending(this.store, p, this.openMenu);
    this.hist = historyAfter(this.hist, { ...rec, prompt: 'Accept' }); return rec;
  }
  cancel(): boolean { const had = !!this.pending; this.pending = undefined; return had; }
}
