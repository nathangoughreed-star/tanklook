// A percent readout you can type in (R365, Nathan 2026-12-13): "everytime theres a slider with a percent, make the percent directly editable".
// One small shared piece: the pure text rules (parsePct) and the readout that turns into a number box on click or tap. Enter or leaving the box
// commits (clamped to the slider's min / max and snapped to its step), Escape cancels; the "%" stays on screen both ways.
import { useEffect, useRef, useState } from 'preact/hooks';

/** What a typed percent means: the number in `raw` (a trailing % and spaces are fine), clamped to [min, max] and snapped to `step` from min; null when it is not a number. */
export function parsePct(raw: string, min: number, max: number, step = 1): number | null { return parseNum(raw, min, max, step); }
/** The same rule for any unit (QA37, R366): also drops a typed unit word or mark (", the inch sign, in, inches, cm, high) before reading the number. */
export function parseNum(raw: string, min: number, max: number, step = 1): number | null {
  const t = raw.replace(/[%″"]|\b(?:inches|inch|in|cm|high)\b/gi, '').trim().replace(',', '.');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  let v = Math.min(max, Math.max(min, +t));
  if (step > 0) v = Math.min(max, min + Math.round((v - min) / step) * step);
  return +v.toFixed(6);
}
/** A pure "N%" readout text (what a slider row shows) as its number, or null for anything else ("Clear", "12 in high", "50% of adult"). */
export const pctOf = (text: string): number | null => { const m = /^\s*(-?\d+(?:\.\d+)?)\s*%\s*$/.exec(text); return m ? +m[1] : null; };

export interface PctEditProps {
  /** The slider's current value (percent unless `unit` says otherwise; the same number the slider is at). */
  value: number; min?: number; max?: number; step?: number;
  /** Called with the clamped, snapped value on commit, the same call a slider drag makes. */
  onCommit: (v: number) => void;
  /** Called after a commit, e.g. to seal the undo step. */
  onDone?: () => void;
  /** What to show while not editing, when it is more than "N%" (e.g. "50% of adult · 6 in"). Default "N%". */
  shown?: string;
  /** Names the box for screen readers, e.g. "Grain 1 share". */
  label: string; disabled?: boolean; class?: string;
  /** What follows the number while editing and in the default readout: '%' (default), '″' or ' cm'. */
  unit?: string;
  /** What the unit is called to a screen reader: "percent" (default), "inches". */
  unitWord?: string;
}

/** A readout you can type in, for any unit; PctEdit is the percent case. */
export function PctEdit({ value, min = 0, max = 100, step = 1, onCommit, onDone, shown, label, disabled, class: cls, unit = '%', unitWord = 'percent' }: PctEditProps) {
  const [text, setText] = useState<string | null>(null), box = useRef<HTMLInputElement>(null), skip = useRef(false);
  useEffect(() => { if (text !== null) { box.current?.focus(); box.current?.select(); } }, [text === null]);
  const commit = () => {
    if (skip.current) { skip.current = false; return; }
    const v = parsePct(text ?? '', min, max, step);
    setText(null);
    if (v != null && v !== value) { onCommit(v); onDone?.(); }
  };
  if (text === null) {
    return <button type="button" class={`pctedit${cls ? ' ' + cls : ''}`} disabled={disabled} aria-label={`${label}: ${value} ${unitWord}, edit`} title={`Click to type ${unitWord === 'percent' ? 'a percent' : unitWord}`} onClick={() => setText(String(value))}>{shown ?? `${value}${unit}`}</button>;
  }
  return (
    <span class={`pctedit on${cls ? ' ' + cls : ''}`}>
      <input ref={box} type="text" inputMode="decimal" autocomplete="off" aria-label={`${label} (${unitWord}), Enter to apply, Escape to cancel`} value={text}
        onInput={e => setText((e.target as HTMLInputElement).value)} onBlur={commit}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skip.current = true; setText(null); }
          else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault(); const cur = parsePct(text, min, max, step) ?? value;
            setText(String(parsePct(String(cur + (e.key === 'ArrowUp' ? step : -step)), min, max, step) ?? cur));
          }
        }} />{unit}
    </span>
  );
}
