import { describe, it, expect } from 'vitest';
import { QualityNotes, noteFor } from '../src/shell/logic/qualityNotes';

describe('GQ1 quality notice logic', () => {
  it('shows each kind once; a repeat event adds nothing', () => {
    const q = new QualityNotes(); let n = 0; q.onChange(() => n++);
    q.handle({ kind: 'motion', on: true, scale: 0.8 }); q.handle({ kind: 'motion', on: true, scale: 0.64 });
    expect(q.visible().map(v => v.kind)).toEqual(['motion']); expect(n).toBe(1);
    expect(q.visible()[0].body).toContain('80%');
    q.dismiss(); q.handle({ kind: 'motion', on: true, scale: 0.5 });
    expect(q.visible()).toEqual([]); // dismissed and not shown again this visit
  });
  it('dismiss then reopen brings back every kind seen', () => {
    const q = new QualityNotes(); q.handle({ kind: 'fish', on: true }); q.handle({ kind: 'idle', on: true });
    q.dismiss(); expect(q.visible()).toEqual([]); expect(q.count()).toBe(2);
    q.reopen(); expect(q.visible().map(v => v.kind)).toEqual(['fish', 'idle']);
  });
  it('input after the idle rest takes only the idle note away', () => {
    const q = new QualityNotes(); q.handle({ kind: 'fish', on: true }); q.handle({ kind: 'idle', on: true });
    q.handle({ kind: 'idle', on: false }); expect(q.visible().map(v => v.kind)).toEqual(['fish']);
  });
  it('nothing lowered, nothing shown; a user setting emits no event so shows nothing; junk is ignored', () => {
    const q = new QualityNotes(); q.handle(null); q.handle({ kind: 'bogus' as never, on: true }); q.handle({ kind: 'fish', on: false });
    expect(q.visible()).toEqual([]); expect(q.count()).toBe(0); q.reopen(); expect(q.visible()).toEqual([]);
  });
  it('wording names the real mechanism', () => {
    expect(noteFor('fish').body).toMatch(/50 ms/); expect(noteFor('idle').body).toMatch(/minute/); expect(noteFor('motion').body).toMatch(/camera moves/);
  });
});
