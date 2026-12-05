// D10 (SG1): one question at a time, the others wait their turn. A second `ask` used to replace the first, whose promise then never
// resolved (the kit gate stayed "asking" and silently dropped every later edit of a locked part). Pure: `show` draws the head of the queue.
export interface Asked { resolve: (v: string) => void }

export function createAskQueue<A extends Asked>(show: (head: A | null) => void) {
  const queue: A[] = [];
  return {
    /** Queue a question; the promise resolves with the answer once it has been shown and answered. */
    ask(a: Omit<A, 'resolve'>): Promise<string> {
      return new Promise<string>(res => {
        let done = false;
        const item = { ...a, resolve: (v: string) => { if (done) return; done = true; queue.splice(queue.indexOf(item), 1); show(queue[0] ?? null); res(v); } } as A;
        queue.push(item); if (queue.length === 1) show(item);
      });
    },
    get pending() { return queue.length; },
  };
}
