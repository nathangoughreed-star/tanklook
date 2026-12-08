// GQ1 (R338): the small "graphics lowered" notice, bottom right of the tank. Fed by the viewer's `tank:quality` event (render/viewer.ts);
// bookkeeping in logic/qualityNotes.ts. Does not cover the tank's middle or the controls; dismissible; Settings > Graphics reopens it.
import { useEffect, useState } from 'preact/hooks';
import { qualityNotes, type QDetail } from './logic/qualityNotes';

export function useQualityNotes() {
  const [, bump] = useState(0);
  useEffect(() => qualityNotes.onChange(() => bump(n => n + 1)), []);
  return qualityNotes;
}

export function QualityNotice() {
  const q = useQualityNotes();
  useEffect(() => {
    const f = (e: Event) => qualityNotes.handle((e as CustomEvent<QDetail>).detail);
    addEventListener('tank:quality', f);
    return () => removeEventListener('tank:quality', f);
  }, []);
  const notes = q.visible();
  if (!notes.length) return null;
  return (
    <div class="ov qualnote glass" role="status" aria-live="polite">
      <div class="qnbody">{notes.map(n => <div class="qnitem" key={n.kind}><b>{n.title}.</b> {n.body}</div>)}</div>
      <button type="button" class="btn sm" aria-label="Dismiss graphics note" onClick={() => q.dismiss()}>Got it</button>
    </div>
  );
}

/** Settings > Graphics: a line that brings the notes back; nothing shows until an automatic reduction has engaged. */
export function QualityNotesButton() {
  const q = useQualityNotes();
  if (!q.count()) return null;
  return <div class="acts-row"><button type="button" class="btn sm" title="What the app lowered by itself this visit, and why" onClick={() => q.reopen()}>Graphics notes ({q.count()})</button></div>;
}
