// R208 BH-S5: displays on top of the mind. Two shared encounter scripts, run on the same bodies (tailSim, crawlSim) through DIRECTIVES: each frame the sims ask
// `colony.enc.directive(id)`; a fish with one stops doing what the mind chose and does what the script says (go to a point, hold a pose), and when the directive ends it
// picks a new goal as usual. Plain numbers, no three.js, node-testable. Everything per species is data (species.json `mind.display`, `mind.court`), no species code here.
//
//   Dominance  approach -> display (lateral or frontal / spines, fins up, 1-4 s) -> the other yields or answers with its own display -> a short charge (capped) -> break off,
//              the winner back home. Rank is kept per fish: the winner wins the next one more easily, the loser yields on approach. Rivals: the same kind and sex, or the
//              species' intruder kinds near its home (kribs charge bottom fish, the pleco shoves cories off its cave).
//   Courting   male notices female -> follows at one body length (colour-up flag, fins up) -> [krib: she quivers and arches toward him] -> he leads toward his cave, she
//              follows -> he displays at the mouth, she inspects it -> she drifts off. Ends there: no eggs, no cave occupation. Cory: males follow a female in a short line,
//              then the group breaks up.
import type { Colony, ColonyEntry } from './mind';
import { stressNow, STRESS_FX } from './stress';
import type { V3 } from './shapes';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;

export interface DispSpec {
  /** other kinds that count as a rival near this fish's home (kribs: cories) */
  rivals: string[]; sameSex: boolean;
  /** body lengths around its home (or itself) in which a rival starts it; `meet` = how far away a same-sex rival is noticed */
  guard: number; meet: number;
  style: 'lateral' | 'frontal' | 'spines';
  /** display seconds [min, max], charge distance (body lengths), charge speed multiplier, longest chase (s), seconds before the same fish may start another */
  show: [number, number]; charge: number; speed: number; chase: number; cool: number;
}
export interface CourtSpec {
  kind: 'lead' | 'line';
  /** R208b: driving, a persistent fast chase of a female by a male (danios, livebearers, cichlids): starts per minute, seconds [min, max], chaser speed multiple; distinct from follow / lead / line */
  drive?: { rate: number; time: [number, number]; speed: number };
  /** starts per minute at full interest, range in body lengths, display seconds; the female quivers and arches (krib); `line` = most males in the line (cory) */
  rate: number; range: number; show: [number, number]; quiver?: boolean; line?: number;
}
/** What a fish must do right now. `go` = steer to the point (speed 0 = its natural burst-and-glide, above 0 = forced at that multiple), `hold` = stay put. */
export interface Directive { go?: V3; speed: number; hold?: boolean; face?: number | null; fins: boolean; /** 0 none, 1 lateral, 2 frontal, 3 cheek spines / shove, 4 courting colour-up (flag only), 5 quiver and arch */ disp: number; quiver?: boolean; arch?: boolean; act: 'show' | 'chase' | 'flee' | 'pair' }
export interface RegInfo {
  kind: string; obeys: boolean; disp?: DispSpec; court?: CourtSpec; aggr: number; soc: number;
  /** hiding, startled, going up for air: not available */
  busy(): boolean; home(): { p: V3; n: V3 } | null; social(): number;
  /** an encounter ended: 1 won, 0 neither (courting), -1 lost */
  done(outcome: number): void;
}
interface Enc { type: 'dom' | 'court' | 'line' | 'drive'; a: number; b: number; males: number[]; phase: string; t: number; t0: number; dur: number; answered: boolean; decided?: boolean; winner: number; side: number; start: V3; mid?: V3; chargeT?: number; showT?: number }
export interface EncLog { t: number; type: string; a: number; b: number; winner: number; phases: string[]; /** seconds of the charge and of the display */ charge: number; show: number }

export class Encounters {
  now = 0; private last = -1;
  readonly regs = new Map<number, RegInfo>();
  private encs: Enc[] = [];
  private by = new Map<number, Enc>();
  private dirs = new Map<number, Directive>();
  private cool = new Map<number, number>();
  private pairCool = new Map<string, number>();
  private rank = new Map<number, number>();
  /** finished encounters, for tests and diagnostics */
  readonly log: EncLog[] = [];
  private cur = new Map<Enc, string[]>();
  private rs = 123456789;
  constructor(private colony: Colony) {}
  private rnd() { this.rs = (Math.imul(this.rs, 1664525) + 1013904223) >>> 0; return this.rs / 4294967296; }
  reg(id: number, info: RegInfo) { this.regs.set(id, info); this.rank.set(id, 0.5 * (info.aggr - 0.5)); }
  /** Fish are being removed (their sim is rebuilt): end every script they are in, without a result, and forget them. */
  drop(ids: number[]) {
    for (const e of [...this.encs]) if (ids.includes(e.a) || ids.includes(e.b) || e.males.some(m => ids.includes(m))) { this.encs.splice(this.encs.indexOf(e), 1); this.cur.delete(e); for (const k of [...this.by.keys()]) if (this.by.get(k) === e) this.by.delete(k); }
    for (const id of ids) { this.regs.delete(id); this.dirs.delete(id); this.by.delete(id); }
  }
  rankOf(id: number) { return this.rank.get(id) ?? 0; }
  directive(id: number): Directive | null { return this.dirs.get(id) ?? null; }
  inEnc(id: number) { return this.by.has(id); }

  private E(id: number): ColonyEntry | undefined { return this.colony.all.get(id); }
  private dist(a: ColonyEntry, b: ColonyEntry) { return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); }
  private yawTo(a: ColonyEntry, b: { x: number; z: number }) { return Math.atan2(-(b.z - a.z), b.x - a.x) * R2D; }
  private pointFrom(a: ColonyEntry, yawDeg: number, d: number): V3 { return [a.x + Math.cos(yawDeg * D2R) * d, a.y, a.z - Math.sin(yawDeg * D2R) * d]; }
  private score(id: number, atHome: boolean) { const r = this.regs.get(id); return (r?.aggr ?? 0.5) + 0.6 * this.rankOf(id) + (atHome ? 0.15 : 0) + (this.rnd() - 0.5) * 0.3; }

  /** Move the scripts on to time `now` (seconds, the sims' own clock; a second call in the same frame does nothing). */
  advance(now: number) {
    if (now <= this.last) return;
    const dt = this.last < 0 ? 0 : now - this.last; this.last = now; this.now = now; this.dirs.clear();
    for (const e of [...this.encs]) { e.t += dt; this.stepEnc(e); }
  }

  /** The rivals this fish has near it (the social drive rises with them): same kind and sex within `meet`, or an intruder kind within `guard` of its home. */
  rivalsNear(id: number): number {
    const me = this.E(id), r = this.regs.get(id); if (!me || !r?.disp) return 0;
    let n = 0; for (const o of this.colony.all.values()) if (this.rivalOf(id, me, r, o)) n++;
    return n;
  }
  private rivalOf(id: number, me: ColonyEntry, r: RegInfo, o: ColonyEntry): boolean {
    if (o.id === id) return false;
    const d = r.disp!, ro = this.regs.get(o.id); if (!ro?.obeys) return false;
    const h = r.home(), pt = h ? h.p : [me.x, me.y, me.z] as V3;
    if (o.kind === me.kind) return d.sameSex && o.sex === me.sex && this.dist(me, o) < d.meet * me.len;
    return !!h && d.rivals.includes(o.kind) && Math.hypot(o.x - pt[0], o.y - pt[1], o.z - pt[2]) < d.guard * me.len;
  }

  /** Called by the sims every half second per fish: may start an encounter with it. */
  consider(id: number) {
    const calm = 1 - STRESS_FX.display * stressNow(); // L4-R7 (flag `?stress`): a crowded tank shows less display; 1 when off
    const me = this.E(id), r = this.regs.get(id); if (!me || !r || this.by.has(id) || r.busy() || (this.cool.get(id) ?? 0) > this.now) return;
    if (r.disp && r.social() > 0.5 - 0.15 * r.aggr) {
      let best: ColonyEntry | null = null, bd = 1e12;
      for (const o of this.colony.all.values()) { const ro = this.regs.get(o.id); if (!ro || this.by.has(o.id) || ro.busy() || (this.cool.get(o.id) ?? 0) > this.now || !this.rivalOf(id, me, r, o)) continue; const d = this.dist(me, o); if (d < bd) { bd = d; best = o; } }
      if (best && this.rnd() < (0.25 + 0.5 * r.aggr) * calm) { this.startDom(me, best); return; }
    }
    if (r.court && me.sex === 'm') {
      const c = r.court; let best: ColonyEntry | null = null, bd = 1e12;
      for (const o of this.colony.all.values()) {
        const ro = this.regs.get(o.id); if (o.id === id || o.kind !== me.kind || o.sex !== 'f' || !ro?.obeys || this.by.has(o.id) || ro.busy() || (this.pairCool.get(`${id}:${o.id}`) ?? 0) > this.now) continue;
        const d = this.dist(me, o); if (d < c.range * me.len && d < bd) { bd = d; best = o; }
      }
      if (best && c.drive && this.rnd() < c.drive.rate / 120 * (0.5 + r.soc) * calm) { this.startDrive(me, best, c.drive.time); return; }
      if (best && this.rnd() < c.rate / 120 * (0.5 + r.soc) * calm) this.startCourt(me, best);
    }
  }

  private begin(e: Enc, who: number[]) { this.encs.push(e); for (const w of who) this.by.set(w, e); this.cur.set(e, [e.phase]); }
  private startDom(a: ColonyEntry, b: ColonyEntry) {
    const side = this.rnd() < 0.5 ? -1 : 1;
    this.begin({ type: 'dom', a: a.id, b: b.id, males: [], phase: 'approach', t: 0, t0: this.now, dur: 0, answered: false, winner: -1, side, start: [a.x, a.y, a.z] }, [a.id, b.id]);
  }
  private startDrive(m: ColonyEntry, f: ColonyEntry, time: [number, number]) {
    this.begin({ type: 'drive', a: m.id, b: f.id, males: [], phase: 'drive', t: 0, t0: this.now, dur: time[0] + (time[1] - time[0]) * this.rnd(), answered: false, winner: -1, side: 1, start: [m.x, m.y, m.z] }, [m.id, f.id]);
  }
  private startCourt(m: ColonyEntry, f: ColonyEntry) {
    const c = this.regs.get(m.id)!.court!;
    if (c.kind === 'line') {
      const males = [m.id]; for (const o of this.colony.all.values()) if (males.length < (c.line ?? 3) && o.id !== m.id && o.kind === m.kind && o.sex === 'm' && !this.by.has(o.id) && this.regs.get(o.id)?.obeys && !this.regs.get(o.id)!.busy() && this.dist(o, f) < c.range * m.len) males.push(o.id);
      this.begin({ type: 'line', a: f.id, b: f.id, males, phase: 'line', t: 0, t0: this.now, dur: 9 + 6 * this.rnd(), answered: false, winner: -1, side: 1, start: [f.x, f.y, f.z] }, [f.id, ...males]);
    } else this.begin({ type: 'court', a: m.id, b: f.id, males: [], phase: 'follow', t: 0, t0: this.now, dur: c.show[0] + (c.show[1] - c.show[0]) * this.rnd(), answered: false, winner: -1, side: 1, start: [m.x, m.y, m.z] }, [m.id, f.id]);
  }
  private go(e: Enc, phase: string, dur = 0) { if (e.phase === 'charge') e.chargeT = e.t; if (e.phase === 'show' || e.phase === 'sizeup') e.showT = e.t; e.phase = phase; e.t = 0; e.dur = dur; this.cur.get(e)?.push(phase); }
  private finish(e: Enc, outcomeA: number) {
    this.encs.splice(this.encs.indexOf(e), 1);
    const ids = e.type === 'line' ? [e.a, ...e.males] : [e.a, e.b];
    for (const i of ids) this.by.delete(i);
    const ra = this.regs.get(e.a), rb = this.regs.get(e.b);
    if (e.type === 'dom' && e.winner < 0) { for (const i of ids) this.cool.set(i, this.now + 20); }
    else if (e.type === 'dom') {
      const w = e.winner, l = w === e.a ? e.b : e.a, cl = (this.regs.get(w)?.disp?.cool ?? 45);
      this.rank.set(w, Math.min(1, this.rankOf(w) + 0.25)); this.rank.set(l, Math.max(-1, this.rankOf(l) - 0.25));
      this.cool.set(w, this.now + cl); this.cool.set(l, this.now + cl * 0.7);
      this.regs.get(w)?.done(1); this.regs.get(l)?.done(-1);
    } else {
      for (const i of ids) { this.cool.set(i, this.now + 30); this.regs.get(i)?.done(0); }
      if (e.type === 'court') this.pairCool.set(`${e.a}:${e.b}`, this.now + 150);
    }
    void ra; void rb; void outcomeA;
    this.log.push({ t: this.now, type: e.type, a: e.a, b: e.b, winner: e.winner, phases: this.cur.get(e) ?? [], charge: e.chargeT ?? 0, show: e.showT ?? 0 }); this.cur.delete(e);
  }
  private set(id: number, d: Partial<Directive> & { act?: Directive['act'] }) { this.dirs.set(id, { speed: 0, fins: false, disp: 0, act: 'show', ...d }); }

  private stepEnc(e: Enc) {
    const A = this.E(e.a), B = this.E(e.b), ra = this.regs.get(e.a), rb = this.regs.get(e.b);
    if (!A || !B || !ra || !rb) { this.finish(e, 0); return; }
    const abort = e.type === 'line' ? this.regs.get(e.a)!.busy() : ra.busy() || rb.busy();
    if (abort || this.now - e.t0 > 70) { e.winner = -1; this.finish(e, 0); return; } // interrupted (a fright, too long): no result, no rank change
    if (e.type === 'dom') this.stepDom(e, A, B, ra.disp!);
    else if (e.type === 'drive') this.stepDrive(e, A, B, ra.court!);
    else if (e.type === 'court') this.stepCourt(e, A, B, ra.court!);
    else this.stepLine(e, B);
  }

  private stepDom(e: Enc, A: ColonyEntry, B: ColonyEntry, sp: DispSpec) {
    const len = (A.len + B.len) / 2, toA = this.yawTo(B, A), code = sp.style === 'lateral' ? 1 : sp.style === 'frontal' ? 2 : 3;
    const homeA = this.regs.get(A.id)!.home(), homeB = this.regs.get(B.id)!.home();
    if (e.phase === 'approach') {
      const stand = this.pointFrom(B, toA, 1.0 * len); stand[1] = Math.max(stand[1], B.y - 0.2 * len);
      this.set(A.id, { go: stand, speed: 0, fins: true, disp: 0, face: null });
      this.set(B.id, { hold: true, face: toA, fins: false, disp: 0 });
      if (Math.hypot(A.x - stand[0], A.z - stand[2]) < 0.5 * len || (e.t > 3 && this.dist(A, B) < 1.4 * len)) {
        if (A.kind === B.kind && A.sex === B.sex) { // R208b: two males size each other up: parallel, circling, until one gives way
          const sa = this.score(A.id, false), sb = this.score(B.id, false); e.winner = sa >= sb ? A.id : B.id; e.mid = [(A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2];
          this.go(e, 'sizeup', 2 * (sp.show[0] + (sp.show[1] - sp.show[0]) * this.rnd()));
        } else this.go(e, 'show', sp.show[0] + (sp.show[1] - sp.show[0]) * this.rnd());
      }
      else if (e.t > 8) { e.winner = -1; this.finish(e, 0); }
      return;
    }
    if (e.phase === 'sizeup' && e.mid) { // both display side by side, anti-parallel, circling the middle (natural speed = tail-beating bursts)
      const th = e.t * 0.9, r = 0.7 * len, m = e.mid;
      const pt = (ph: number): V3 => [m[0] + Math.cos(th + ph) * r, m[1], m[2] - Math.sin(th + ph) * r];
      this.set(A.id, { go: pt(0), speed: 0, fins: true, disp: code, act: 'show' });
      this.set(B.id, { go: pt(Math.PI), speed: 0, fins: true, disp: code, act: 'show' });
      if (e.t >= e.dur) this.go(e, 'charge');
      return;
    }
    if (e.phase === 'show') {
      const aToB = this.yawTo(A, B), face = sp.style === 'lateral' ? aToB + 90 * e.side : aToB;
      if (!e.decided) { // the other decides: yield at once, or answer with its own display (then the higher score wins)
        e.decided = true;
        const sa = this.score(A.id, homeA ? Math.hypot(A.x - homeA.p[0], A.z - homeA.p[2]) < 6 * A.len : false), sb = this.score(B.id, homeB ? Math.hypot(B.x - homeB.p[0], B.z - homeB.p[2]) < 6 * B.len : false);
        const pYield = Math.max(0.08, Math.min(0.95, 0.5 + 1.1 * (sa - sb)));
        e.answered = this.rnd() > pYield; e.winner = !e.answered ? A.id : sa >= sb ? A.id : B.id;
      }
      this.set(A.id, { hold: true, face, fins: true, disp: code, act: 'show' });
      this.set(B.id, e.answered ? { hold: true, face: sp.style === 'lateral' ? face + 180 : toA, fins: true, disp: code, act: 'show' } : { hold: true, face: toA, fins: false, disp: 0 });
      if (e.t >= e.dur) this.go(e, 'charge');
      return;
    }
    const W = e.winner === A.id ? A : B, L = W === A ? B : A, hw = W === A ? homeA : homeB;
    if (e.phase === 'charge') {
      const pt: V3 = [L.x - (L.x - W.x) * 0.0, L.y, L.z], away = this.pointFrom(L, this.yawTo(W, L), 7 * len), cap = sp.chase;
      this.set(W.id, { go: pt, speed: sp.speed, fins: true, disp: code, act: 'chase', face: null });
      this.set(L.id, { go: away, speed: 1.7, fins: false, disp: 0, act: 'flee', face: null });
      if (this.dist(W, L) < 0.7 * len || Math.hypot(W.x - e.start[0], W.z - e.start[2]) > sp.charge * len || e.t > Math.min(cap, 1.0 + sp.charge * 0.5)) this.go(e, 'break', 1.6);
      return;
    }
    // break off: the winner turns away and goes home (or back off), the loser keeps going a moment
    const back = hw ? [hw.p[0] + hw.n[0] * 0.8 * len, hw.p[1], hw.p[2] + hw.n[2] * 0.8 * len] as V3 : this.pointFrom(W, this.yawTo(L, W), 2.5 * len);
    this.set(W.id, { go: back, speed: 0, fins: false, disp: 0, act: 'show' });
    this.set(L.id, { go: this.pointFrom(L, this.yawTo(W, L), 5 * len), speed: 1.2, fins: false, disp: 0, act: 'flee' });
    if (e.t >= e.dur) this.finish(e, 1);
  }

  /** Driving: the male chases the female hard and keeps at it (fins up, colour-up flag), she runs; it ends when his time is up, then he turns away. */
  private stepDrive(e: Enc, M: ColonyEntry, F: ColonyEntry, c: CourtSpec) {
    const sp = c.drive!, len = M.len;
    if (e.t < e.dur) {
      this.set(M.id, { go: this.pointFrom(F, this.yawTo(M, F) + 180, 1.0 * len), speed: sp.speed, fins: true, disp: 4, act: 'chase' });
      this.set(F.id, { go: this.pointFrom(F, this.yawTo(M, F) + (Math.sin(e.t * 0.7) * 50), 6 * len), speed: sp.speed * 0.85, fins: false, disp: 0, act: 'flee' });
    } else { this.set(M.id, { go: this.pointFrom(M, this.yawTo(F, M), 3 * len), speed: 0, fins: false, disp: 0, act: 'show' }); if (e.t >= e.dur + 1.5) this.finish(e, 0); }
  }

  private stepCourt(e: Enc, M: ColonyEntry, F: ColonyEntry, c: CourtSpec) {
    const len = M.len, hm = this.regs.get(M.id)!.home(), fwdF = F.yaw;
    const mouth: V3 | null = hm ? [hm.p[0] + hm.n[0] * 0.9 * len, hm.p[1], hm.p[2] + hm.n[2] * 0.9 * len] : null;
    if (e.phase === 'follow') {
      this.set(M.id, { go: this.pointFrom(F, fwdF + 180, 1.0 * len), speed: 0, fins: true, disp: 4, act: 'pair' });
      if (e.t >= e.dur) { if (c.quiver) this.go(e, 'quiver', 2 + 2 * this.rnd()); else if (mouth) this.go(e, 'lead'); else this.finish(e, 0); }
      return;
    }
    if (e.phase === 'quiver') {
      this.set(F.id, { hold: true, face: this.yawTo(F, M), fins: true, disp: 5, quiver: true, arch: true, act: 'pair' });
      this.set(M.id, { hold: true, face: this.yawTo(M, F) + 70, fins: true, disp: 4, act: 'pair' });
      if (e.t >= e.dur) { if (mouth) this.go(e, 'lead'); else this.finish(e, 0); }
      return;
    }
    if (e.phase === 'lead' && mouth) {
      this.set(M.id, { go: mouth, speed: 0, fins: true, disp: 4, act: 'pair' });
      this.set(F.id, { go: this.pointFrom(M, M.yaw + 180, 1.2 * len), speed: 0, fins: false, disp: 0, act: 'pair' });
      if (Math.hypot(M.x - mouth[0], M.z - mouth[2]) < 0.5 * len || e.t > 14) this.go(e, 'mouth', c.show[0] + (c.show[1] - c.show[0]) * this.rnd());
      return;
    }
    if (e.phase === 'mouth' && mouth && hm) {
      const out = Math.atan2(-hm.n[2], hm.n[0]) * R2D, inspect: V3 = [mouth[0] + hm.n[0] * 0.8 * len, mouth[1], mouth[2] + hm.n[2] * 0.8 * len];
      this.set(M.id, { hold: true, face: this.yawTo(M, F) + 85, fins: true, disp: 4, act: 'pair' });   // broadside to her at the mouth
      this.set(F.id, e.t < e.dur * 0.55 ? { go: inspect, speed: 0, fins: false, disp: 0, act: 'pair' } : { hold: true, face: out + 180, fins: false, disp: 0, act: 'pair' });
      if (e.t >= e.dur) this.go(e, 'drift', 3);
      return;
    }
    if (e.phase === 'drift') {
      this.set(F.id, { go: this.pointFrom(F, F.yaw + 20, 5 * len), speed: 0, fins: false, disp: 0, act: 'pair' });
      if (e.t >= e.dur) this.finish(e, 0);
      return;
    }
    this.finish(e, 0);
  }

  /** Cory: males trail a female in a line, each behind the one in front, then the group breaks up. */
  private stepLine(e: Enc, F: ColonyEntry) {
    let prev = F; const gap = 0.9;
    this.set(F.id, { go: this.pointFrom(F, F.yaw, 6 * F.len), speed: 0, fins: false, disp: 0, act: 'pair' }); // she carries on at her own pace, a few body lengths ahead, so the males trail
    for (const id of e.males) {
      const m = this.E(id); if (!m) continue;
      this.set(id, { go: this.pointFrom(prev, prev.yaw + 180, gap * m.len), speed: 0, fins: false, disp: 4, act: 'pair' });
      prev = m;
    }
    if (e.t >= e.dur) this.finish(e, 0);
  }
}
