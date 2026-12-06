// A just-enough DOM for mounting Preact components under vitest's node environment (no jsdom in this repo; B-24, 2026-12-05).
// Supports what Preact's diff and the shell's dock use: elements, text, attributes, class selectors (".a .b"), sibling links, click handlers.
type Handler = (e: unknown) => void;

export class MNode {
  parentNode: MNode | null = null;
  childNodes: MNode[] = [];
  attrs = new Map<string, string>();
  listeners = new Map<string, Handler[]>();
  _listeners: Record<string, Handler> = {};   // Preact keeps its event handlers here
  style = { setProperty() {}, removeProperty() {}, cssText: '' } as Record<string, unknown>;
  data = '';
  constructor(public nodeType: number, public nodeName: string, public namespaceURI: string | null = null) {}
  get localName() { return this.nodeName.toLowerCase(); }
  get tagName() { return this.nodeName; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null; }
  get nextSibling(): MNode | null { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] ?? null : null; }
  get previousSibling(): MNode | null { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) - 1] ?? null : null; }
  get previousElementSibling(): MNode | null { let n: MNode | null = this.previousSibling; while (n && n.nodeType !== 1) n = n.previousSibling; return n; }
  get isConnected(): boolean { let n: MNode | null = this; while (n) { if (n === doc.documentElement) return true; n = n.parentNode; } return false; }
  get className() { return this.attrs.get('class') ?? ''; }
  set className(v: string) { this.attrs.set('class', v); }
  get textContent(): string { return this.nodeType === 3 ? this.data : this.childNodes.map(c => c.textContent).join(''); }
  get nodeValue() { return this.data; }
  set nodeValue(v: string) { this.data = v; }
  setAttribute(k: string, v: unknown) { this.attrs.set(k, String(v)); }
  getAttribute(k: string) { return this.attrs.get(k) ?? null; }
  removeAttribute(k: string) { this.attrs.delete(k); }
  hasClass(c: string) { return this.className.split(/\s+/).includes(c); }
  addEventListener(t: string, h: Handler) { this.listeners.set(t, [...(this.listeners.get(t) ?? []), h]); }
  removeEventListener(t: string, h: Handler) { this.listeners.set(t, (this.listeners.get(t) ?? []).filter(x => x !== h)); }
  private detach(n: MNode) { n.parentNode?.removeChild(n); }
  appendChild(n: MNode) { this.detach(n); n.parentNode = this; this.childNodes.push(n); return n; }
  insertBefore(n: MNode, ref: MNode | null) { if (!ref) return this.appendChild(n); this.detach(n); n.parentNode = this; this.childNodes.splice(this.childNodes.indexOf(ref), 0, n); return n; }
  removeChild(n: MNode) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  remove() { this.parentNode?.removeChild(this); }
  after(n: MNode) { this.parentNode!.insertBefore(n, this.nextSibling); }
  contains(n: MNode | null): boolean { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  /** Dispatch a click the way the browser would: the node's handlers, then up the tree. */
  click() { for (let n: MNode | null = this; n; n = n.parentNode) for (const [t, hs] of n.listeners) if (t.toLowerCase() === 'click') for (const h of hs) h.call(n, { type: t, target: this, currentTarget: n }); }   // Preact names the listener 'Click' when the node has no onclick property
  private matches(sel: string, root: MNode): boolean {   // ".a .b": the last part on this node, the earlier ones on ancestors below `root`
    const parts = sel.trim().split(/\s+/), cls = (p: string) => p.replace(/^\./, '');
    if (!this.hasClass(cls(parts[parts.length - 1]))) return false;
    let up: MNode | null = this.parentNode;
    for (let i = parts.length - 2; i >= 0; i--) { while (up && up !== root && !up.hasClass(cls(parts[i]))) up = up.parentNode; if (!up || up === root) return false; up = up.parentNode; }
    return true;
  }
  querySelectorAll<T = MNode>(sel: string): T[] { const out: MNode[] = []; const walk = (n: MNode) => { for (const c of n.childNodes) { if (c.nodeType === 1 && c.matches(sel, this)) out.push(c); walk(c); } }; walk(this); return out as T[]; }
  querySelector<T = MNode>(sel: string): T | null { return this.querySelectorAll<T>(sel)[0] ?? null; }
}

const doc = Object.assign(new MNode(9, '#document'), {
  documentElement: new MNode(1, 'HTML'),
  createElement: (t: string) => new MNode(1, t.toUpperCase()),
  createElementNS: (ns: string, t: string) => new MNode(1, t, ns),
  createTextNode: (s: string) => { const n = new MNode(3, '#text'); n.data = String(s); return n; },
});
doc.appendChild(doc.documentElement);
export const body = doc.documentElement.appendChild(new MNode(1, 'BODY'));
export const el = (cls: string, parent: MNode = body) => { const n = doc.createElement('div'); n.className = cls; parent.appendChild(n); return n; };
/** Install the document Preact and the shell read from `globalThis`. */
export const installDom = () => { (globalThis as unknown as { document: unknown }).document = doc; };
export const resetDom = () => { body.childNodes.slice().forEach(c => body.removeChild(c)); };
