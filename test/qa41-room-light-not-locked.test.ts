// QA41 / R374: the Room light slider is the ROOM's lighting, not the tank's light fixture. A bundle's locked light must not ask "Unlock this locked item" when only the room light moves.
import { describe, it, expect } from 'vitest';
import { Store } from '../src/scene/store';
import { freshScene } from '../src/scene/freshScene';
import { lockKitParts, kitViolations, lockViolations, gearPart } from '../src/scene/locks';
import { roomByHand, roomAuto } from '../src/shell/logic/view';

const mk = () => { const s = new Store(freshScene()); lockKitParts(s.tank, ['tank', 'stand', 'lid', 'light']); return s; };
describe('room light vs a locked bundle light', () => {
  it('moving or resetting the room light never asks and is applied', () => {
    const s = mk(); s.kitGate = () => { throw new Error('asked'); };
    roomByHand(s, 0); expect(s.tank.light.room).toBe(0); expect(s.tank.light.roomAuto).toBeUndefined();
    roomAuto(s); expect(s.tank.light.roomAuto).toBe(true);
    expect(s.tank.locks?.objects.some(o => o.target === 'light' && o.kit)).toBe(true);   // still locked
  });
  it('changing the light ITEM still asks (name: light)', () => {
    const s = mk(), asked: string[][] = []; let go: (u: boolean) => void = () => {}; s.kitGate = (h, g) => { asked.push(h.map(x => x.name)); go = g; };
    s.edit(t => { t.light.bright = t.light.bright + 0.2; });
    expect(asked).toEqual([['light']]); go(false);
    s.edit(t => { t.light.count = t.light.count + 1; });
    expect(asked.length).toBe(2);
  });
  it('a room-light-only change is no lock violation; an item change is', () => {
    const a = mk().tank, b = structuredClone(a); b.light.room = 0; b.light.roomAuto = false;
    expect(kitViolations([a], [b])).toEqual([]); expect(lockViolations(a, b)).toEqual([]);
    expect(gearPart(a, 'light')).toEqual(gearPart(b, 'light'));
    b.light.kelvin += 500; expect(kitViolations([a], [b]).map(v => v.name)).toEqual(['light']);
  });
  it('audit: the other View-panel controls (camera, Condition, wall, you-for-scale, water look) never ask with every bundle part locked', () => {
    const s = new Store(freshScene()); lockKitParts(s.tank, ['tank', 'stand', 'lid', 'light', 'filter', 'heater']); s.kitGate = () => { throw new Error('asked'); };
    s.cam(c => { c.az = c.az + 5; });
    s.edit(t => { t.condition.level = 0.9; }); s.edit(t => { t.wall.show = true; t.wall.side = 'left'; t.wall.color = '#223344'; t.wall.height = 2400; });
    s.edit(t => { t.person.show = !t.person.show; t.person.height = 1700; });
  });
});
