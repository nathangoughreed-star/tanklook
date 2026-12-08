// GQ1 (R338, Nathan 2026-12-08): "a small popup saying that graphics have been lowered (and how) to increase framerate, like if fish stop moving
// I want it to say that and why". The render side (viewer.ts) announces an AUTOMATIC reduction with a `tank:quality` event; this is the pure
// bookkeeping behind the notice (shell/qualityNotice.tsx): each kind shows at most once per page visit, the list can be reopened, and a
// setting the person chose themselves never gets a "lowered automatically" note. Wording matches the real mechanism in render/viewer.ts.
export type QKind = 'motion' | 'fish' | 'idle';
export interface QDetail { kind: QKind; on: boolean; scale?: number }
export interface QNote { kind: QKind; title: string; body: string }

/** Plain words per kind. `scale` is the motion-time pixel ratio the governor settled on (1 = full). */
export function noteFor(kind: QKind, scale?: number): QNote {
  if (kind === 'motion') {
    const pct = scale && scale > 0 && scale < 1 ? ` (about ${Math.round(scale * 100)}% of full)` : '';
    return { kind, title: 'Picture sharpness lowered while you move', body: `The picture is drawn less sharp${pct} while the camera moves, because frames were taking too long. It sharpens again a moment after you stop.` };
  }
  if (kind === 'fish') return { kind, title: 'Fish animation paused', body: 'Moving the fish was making the tank redraw too slowly on this device (over 50 ms a frame, again and again), so the fish hold still for this visit. Turn Fish swim and roam off and on in Settings to try again.' };
  return { kind, title: 'Animation resting', body: 'Fish, plants and the water shimmer hold still after a minute with no mouse, touch or key, so a tank left open does not keep working. Move the mouse or press a key and they start again.' };
}

export class QualityNotes {
  private seen = new Map<QKind, QNote>();
  private shown: QKind[] = [];
  private subs = new Set<() => void>();
  onChange(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  private emit() { for (const f of this.subs) f(); }
  /** What the notice shows now. */
  visible(): QNote[] { return this.shown.map(k => this.seen.get(k)!); }
  /** Every kind that engaged this visit (the Settings "Graphics notes" button counts these). */
  count() { return this.seen.size; }
  /** A `tank:quality` event: the first `on` of a kind shows it; the idle rest ending takes its note away (the others stay until dismissed). */
  handle(d: QDetail | null | undefined) {
    if (!d || (d.kind !== 'motion' && d.kind !== 'fish' && d.kind !== 'idle')) return;
    if (d.on) {
      if (this.seen.has(d.kind)) return;
      this.seen.set(d.kind, noteFor(d.kind, d.scale)); this.shown.push(d.kind); this.emit();
    } else if (d.kind === 'idle' && this.shown.includes('idle')) { this.shown = this.shown.filter(k => k !== 'idle'); this.emit(); }
  }
  dismiss() { if (this.shown.length) { this.shown = []; this.emit(); } }
  /** The Settings button: show everything that engaged this visit again. */
  reopen() { if (this.seen.size) { this.shown = [...this.seen.keys()]; this.emit(); } }
}
export const qualityNotes = new QualityNotes();
