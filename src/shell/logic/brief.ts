// SX1 / R242 (Nathan 2026-12-02): a verdict concern is ONE short plain line; the full current text and the fix options sit behind a tap.
// Pure and pattern-based over the engine's existing sentences (nothing is dropped: the full text is shown as it was). A sentence no pattern
// knows keeps a trimmed first clause, so a new rule never loses its line.
export interface Brief { /** the one plain line */ short: string; /** what the keeper can change, from the sentence's own numbers */ how: string[] }

const bare = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '').trim();
const low = (n: string) => { const b = bare(n); return /^[A-Z][a-z]/.test(b) && !/^(Betta|Oscar|Discus|Angelfish)\b/.test(b) ? b[0].toLowerCase() + b.slice(1) : b; };
const num = (s: string) => s.replace(/\s+of floor$/, '');
const clip = (t: string, n = 80) => t.length > n ? t.slice(0, n - 1).replace(/[\s,;:(]+\S*$/, '') + '...' : t;

export function briefOf(raw: string): Brief {
  const text = raw.replace(/^Compatibility concern: /, '');
  let m: RegExpMatchArray | null;
  // two species whose water does not match
  if ((m = text.match(/^(.+?) with (.+?): (water chemistry|water hardness|water temperature|temperature): (.*)/))) {
    const a = bare(m[1]), b = low(m[2]), topic = /chemistry/.test(m[3]) ? 'pH' : /hardness/.test(m[3]) ? 'water hardness' : 'temperatures';
    const how = ['Swap one of them for a species whose range overlaps the other\'s (the Animals panel shows each range).'];
    if (/pH/.test(topic) && /buffering|calcium|KH/.test(m[4])) how.push('For the snail: crushed coral or a mineral supplement gives the shell calcium and buffering (KH); that does not change the pH the fish want.');
    how.push(topic === 'temperatures' ? 'Pick a heater setting inside the shared range, or keep them in separate tanks.' : 'A bigger water volume or a mineral/buffer choice only helps when the ranges already overlap; otherwise keep them in separate tanks.');
    return { short: `${a} and ${b} want different ${topic}`, how };
  }
  // tank minimum: floor, length, width, height, water
  if ((m = text.match(/^(?:\d+ )?(.+?): (?:estimated from a gallon figure.*?\): )?wants (?:about |at least )?(.+?) of floor(?: \(.*?\))?, this tank has (.+?) of floor/)) || (m = text.match(/^(?:\d+ )?(.+?): .*?wants about (.+?) of floor, this tank has (.+?) of floor/))) {
    return { short: `${bare(m[1])} need more floor (${num(m[2])}, you have ${num(m[3])})`, how: [`Use a tank with at least ${num(m[2])} of floor (a wider or longer base; height does not help).`, 'Or keep fewer of them / choose a smaller species.'] };
  }
  if ((m = text.match(/^(?:\d+ )?(.+?): .*?wants (?:a tank )?(?:about )?at least (.+?) (long|front to back|tall)(?: \(.*?\))?, this one is (.+?) (?:long|front to back|tall)/))) {
    return { short: `${bare(m[1])} need a tank ${m[2]} ${m[3]} (this one is ${m[4]})`, how: [`Choose a tank at least ${m[2]} ${m[3]}.`, 'Or keep a smaller species.'] };
  }
  if ((m = text.match(/^(?:\d+ )?(.+?): .*?below the recommended size/))) return { short: `${bare(m[1])}: tank is below the recommended size`, how: ['A bigger tank, or fewer / smaller animals, clears it. It is allowed, but less forgiving.'] };
  // lid
  if ((m = text.match(/^(.+?) need a lid and the top is open/))) return { short: `${m[1].split(', ').map((n, i) => i ? low(n) : n).join(' and ').replace(/\s*\([^)]*\)/g, '')} need a lid (the top is open)`, how: ['Add a lid or a hood in Equipment.', 'Or lower the water and fit a screen top.'] };
  // group size
  if ((m = text.match(/^(.+?): group of (\d+): (?:A little under|Too few|Under)[^:]*?:? ?(?:wants at least |)(\d+)/)) || (m = text.match(/^(.+?): group of (\d+): .*?(\d+) or more/))) {
    return { short: `${bare(m[1])}: ${m[2]} is a small group (${m[3]}+ is usual)`, how: [`Add ${Math.max(1, +m[3] - +m[2])} more to reach ${m[3]}.`, 'Check the room and floor bars first: more animals fill them further.'] };
  }
  // fullness
  if ((m = text.match(/^(\d+)% of the swimming room: (.+?)\./))) return { short: `${m[2][0].toUpperCase() + m[2].slice(1)}: ${m[1]}% of the swimming room`, how: ['Fewer or smaller animals, or a longer tank. Water changes do not add room.'] };
  const first = text.split(/: /)[0].length <= 70 && text.includes(': ') ? text.split(/: /).slice(0, 2).join(': ') : text;
  return { short: clip(first), how: [] };
}
