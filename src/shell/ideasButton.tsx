// The shared "Ideas for ..." header button, split out of discover.tsx (lane SZ1, 2026-12-02) so the shell draws it without loading the Discover screen.
import { render } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';
import { ideasLabel } from './logic/discoverLite';
import type { SectionId } from './logic/sections';
import { Icon } from './ui';

/** ONE component for every section header (inventory row 34): it finds the open panel's header and puts the button in it, so no section file carries its own. */
export function IdeasButton({ section, onIdeas }: { section: SectionId | null; onIdeas: (s: SectionId) => void }) {
  const label = ideasLabel(section);
  const [, setN] = useState(0);
  useLayoutEffect(() => {
    document.querySelectorAll('.ideasslot').forEach(n => { render(null, n); n.remove(); });
    if (!label || !section) return;
    const head = document.querySelector<HTMLElement>('.panel .sec-head'); if (!head) return;
    const slot = document.createElement('span'); slot.className = 'ideasslot';
    head.insertBefore(slot, head.querySelector('.btn.icon') ?? null);
    render(<button type="button" class="btn sm ideas" title={`${label}: ideas that change only this section`} onClick={() => onIdeas(section)}><Icon name="ideas" /> {label}</button>, slot);
    const mo = new MutationObserver(() => { if (!head.contains(slot)) setN(n => n + 1); }); mo.observe(head, { childList: true });
    return () => { mo.disconnect(); render(null, slot); slot.remove(); };
  });
  return null;
}

