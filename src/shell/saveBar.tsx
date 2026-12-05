// SG1 (R303): the autosave's notices (src/shell/autosave.ts): storage full or blocked, the earlier save held, another tab's newer save,
// a kept copy of a save that could not be opened. They stay until dealt with and always offer a way out (Download, Reload / Keep mine).
import { useEffect, useState } from 'preact/hooks';
import { Icon } from './ui';
import { saveNotice, saveProblem, setSaveState, subscribeSave } from './logic/saveState';

function useSave<T>(read: () => T): T {
  const [v, set] = useState(read);
  useEffect(() => { set(read()); return subscribeSave(() => set(read())); }, []);
  return v;
}
export const useSaveProblem = () => useSave(saveProblem);

export function SaveBar() {
  const n = useSave(saveNotice);
  if (!n) return null;
  return (
    <div class="toast fstatus bad savebar" role="alert" style={{ bottom: 'auto', top: '56px' }}>
      <span>{n.text}</span>
      {n.actions.map(a => <button type="button" class={`btn sm${a.primary ? ' primary' : ''}`} onClick={() => a.run()}>{a.label}</button>)}
      {n.dismissible ? <button type="button" class="btn icon ghost" aria-label="Dismiss" onClick={() => setSaveState({ notice: null })}><Icon name="x" /></button> : null}
    </div>
  );
}
