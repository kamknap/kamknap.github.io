// Gospodarz trzyma prawdziwy stan gry. Goście dostają tylko swój widok: cudzych płytek nikt nie widzi.
import * as E from './engine.js'; import { botMove } from './bot.js'; import { Room, rid } from './net.js'; import { BOTS, MOODS, SAY, RAT } from './art.js'; import { carry, join, settle } from './board.js';
export const PROTO = 4;
const GONE = 9000, GRACE = 4000;

export function viewOf(g, seat, extra) {
  const end = g.phase === 'end';
  return { v: g.v, id: g.id, tn: g.tn, phase: g.phase, cfg: g.cfg, table: g.table, pos: g.pos, lv: g.lv, turn: g.turn, seat, pool: g.pool.length, round: g.round, result: g.result,
    last: g.last && { ...g.last }, hand: seat < 0 ? [] : g.players[seat]?.hand || [],
    players: g.players.map(p => ({ name: p.name, av: p.av, kind: p.kind, n: p.hand.length, melded: p.melded, score: p.score, off: !!p.off, hand: end ? p.hand : undefined })),
    left: g.left ?? null, paused: g.paused || null, ...extra };
}

export class Host {
  constructor({ g, code, online }, onchange) {
    Object.assign(this, { g, code, online, onchange, links: new Map(), seenAt: {}, drafts: null, tickAt: Date.now() });
    g.players.forEach(p => { if (p.kind === 'net') p.off = true; });
    if (g.pos?.length !== g.table.length) this.place(settle(g.table, null, 0));
    if (online) { this.room = new Room(code, 'host', m => this.msg(m.from, m, x => this.room.send(m.from, x)), () => onchange()); this.room.open(); }
    this.timer = setInterval(() => this.tick(), 500);
  }
  static create(cfg, mode, me, names) {
    const players = [{ name: me.name, av: me.av, kind: 'me' }];
    if (mode === 'bots') for (let i = 1; i < cfg.players; i++) players.push({ name: '', av: i, kind: 'bot' });
    if (mode === 'local') { players[0].name = names[0]; for (let i = 1; i < cfg.players; i++) players.push({ name: names[i], av: i, kind: 'local' }); }
    if (mode === 'bots' || mode === 'local') players.forEach((p, i) => { p.av = i ? [0, 1, 2, 3].filter(a => a !== players[0].av)[i - 1] : p.av; if (p.kind === 'bot') p.name = BOTS[p.av]; });
    return { g: E.newGame(cfg, players), code: rid(6), online: mode === 'online', mode };
  }
  save() { return { g: this.g, code: this.code, online: this.online }; }
  isLocal(s) { return ['me', 'local'].includes(this.g.players[s]?.kind); }
  view() {
    const g = this.g, locals = g.players.filter(p => ['me', 'local'].includes(p.kind)).length;
    const seat = locals > 1 && g.phase === 'play' ? g.turn : 0;
    return viewOf(g, seat, { host: true, code: this.code, online: this.online, up: this.room?.up || 0, pass: locals > 1, draft: this.drafts });
  }
  place(b) { this.g.pos = b.sets.map(s => [s.r, s.c]); this.g.lv = b.lv; }
  changed() { this.g.v++; this.push(); this.onchange(); }
  push() { this.g.players.forEach((p, i) => { if (p.kind === 'net' && !p.off) this.links.get(p.gid)?.({ t: 'state', s: viewOf(this.g, i) }); }); }
  clock() { const g = this.g; g.left = g.cfg.time ? g.cfg.time * 1000 : null; this.drafts = null; this.botAt = Date.now() + 1100 + Math.random() * 900; }
  start() { if (this.g.players.length < 2 || !['lobby', 'end'].includes(this.g.phase)) return; if (this.g.phase === 'end' && this.g.round >= this.g.cfg.rounds) { this.g.players.forEach(p => p.score = 0); this.g.round = 0; } E.startRound(this.g); this.g.pos = []; this.g.lv = 0; this.g.id = rid(6); this.clock(); this.changed(); }
  addBot() { const g = this.g; if (g.phase === 'lobby' && g.players.length < g.cfg.players) { const av = this.freeAv(1); g.players.push({ name: BOTS[av], av, kind: 'bot', score: 0, hand: [], melded: false }); this.changed(); } }
  kick(i) { const g = this.g; if (g.phase === 'lobby' && i) { const [p] = g.players.splice(i, 1); this.links.get(p.gid)?.({ t: 'no', why: 'kick' }); this.changed(); } }
  freeAv(w) { const u = this.g.players.map(p => p.av); return !u.includes(w) ? w : [0, 1, 2, 3].find(a => !u.includes(a)) ?? 0; }
  pause(on) { this.g.paused = on ? 'host' : null; this.changed(); }
  act(tn, a, seat = this.view().seat) {
    const g = this.g;
    if (tn !== g.tn || g.phase !== 'play' || seat !== g.turn || (g.paused && !a.late)) return { ok: false, err: 'turn' };
    const old = join(g.table, g.pos), lv = Math.max(g.lv, Number.isInteger(a.lv) ? a.lv : 0);
    let r = a.table ? E.move(g, seat, a.table) : null;
    if (r?.ok) this.place(a.pos ? settle(g.table, a.pos, lv) : carry(old, g.table, g.lv));
    else if (!a.table && a.pos) this.place(settle(g.table, a.pos, lv));        // sam porządek na stole też zostaje
    if (!r?.ok) { if (a.table && !a.late) return r; r = E.draw(g, seat, a.late ? g.cfg.penalty : 1); g.last.late = !!a.late; }
    this.clock(); this.changed(); return r;
  }
  emote(k, seat = this.view().seat) {                     // reakcje: od 0 miny, od SAY teksty, od RAT rzut szczurem w gracza k - RAT
    const now = Date.now(); this.emAt ??= {}; const rat = k >= RAT;
    if (!Number.isInteger(k) || k < 0 || (rat ? k - RAT === seat || !this.g.players[k - RAT] : k >= SAY ? k > SAY + 60 : k >= MOODS.length) || now - (this.emAt[seat] || 0) < 900) return;
    this.emAt[seat] = now; this.g.players.forEach((p, i) => { if (p.kind === 'net' && !p.off) this.links.get(p.gid)?.({ t: 'em', seat, k }); });
    this.onemote?.(seat, k);
  }
  draft(tn, table, seat = 0, pos = null, lv = 0) {
    const g = this.g; if (tn !== g.tn || seat !== g.turn || !Array.isArray(table)) return;
    const all = new Set([...g.table.flat(), ...g.players[seat].hand]);
    if (table.length > 60 || table.some(s => !Array.isArray(s) || !s.length || s.some(x => !all.has(x)))) return;
    const b = settle(table, pos, Math.max(lv | 0, g.lv)); table = b.sets.map(s => s.t); pos = b.sets.map(s => [s.r, s.c]); lv = b.lv;
    this.drafts = { table, pos, lv }; const q = this.dq = Math.max(Date.now(), (this.dq || 0) + 1);
    g.players.forEach((p, i) => { if (p.kind === 'net' && i !== seat && !p.off) this.links.get(p.gid)?.({ t: 'draft', tn, table, pos, lv, q }); });
    if (!this.isLocal(seat)) this.onchange();
  }
  msg(gid, m, send) {
    const g = this.g; if (typeof gid !== 'string') return;
    if (m.p !== PROTO) return send({ t: 'no', why: 'ver' });
    let i = g.players.findIndex(p => p.gid === gid);
    if (m.t === 'bye') { if (i > 0) { if (g.phase === 'lobby') { g.players.splice(i, 1); } else { g.players[i].off = true; this.seenAt[gid] = 0; } this.changed(); } return; }
    if (i < 0) {
      if (m.t !== 'hi') return send({ t: 'no', why: 'gone' });
      if (g.phase !== 'lobby') return send({ t: 'no', why: 'started' });
      if (g.players.length >= g.cfg.players) return send({ t: 'no', why: 'full' });
      i = g.players.push({ name: String(m.name || 'Gość').slice(0, 14), av: this.freeAv(m.av & 3), kind: 'net', gid, score: 0, hand: [], melded: false }) - 1;
      this.links.set(gid, send); this.seenAt[gid] = Date.now(); this.changed(); return;
    }
    this.links.set(gid, send); this.seenAt[gid] = Date.now();
    const p = g.players[i]; if (p.off) { p.off = false; this.changed(); return; }
    if (m.t === 'act') { const r = this.act(m.tn, m.a || {}, i); if (!r.ok) send({ t: 'state', s: viewOf(g, i) }); }
    else if (m.t === 'em') this.emote(m.k, i);
    else if (m.t === 'draft' && !(m.tn === this.gq?.tn && m.q <= this.gq.q) && (this.gq = { tn: m.tn, q: m.q })) this.draft(m.tn, m.table, i, m.pos, m.lv);
    else if (m.t === 'hi' || m.v !== g.v) send({ t: 'state', s: viewOf(g, i) });
    else send({ t: 'pong', left: g.left });
  }
  tick() {
    const now = Date.now(), dt = now - this.tickAt; this.tickAt = now; const g = this.g;
    if (dt > 5000) { for (const k in this.seenAt) this.seenAt[k] = now; this.room?.wake(); return; }   // telefon gospodarza spał: nikt nie traci czasu
    let ch = false;
    g.players.forEach(p => { if (p.kind === 'net' && !p.off && now - (this.seenAt[p.gid] || 0) > GONE) { p.off = true; ch = true; } });
    const gone = g.phase === 'play' && g.players.some(p => p.off), was = g.paused;
    if (g.paused !== 'host') g.paused = gone ? 'net' : null;
    if (ch || was !== g.paused) this.changed();
    if (g.phase !== 'play' || g.paused || this.hold) return;
    const p = g.players[g.turn];
    if (p.kind === 'bot') { if (now > this.botAt) { const t = botMove(g.table, p.hand, p.melded, g.cfg.meld); this.act(g.tn, t ? { table: t } : {}, g.turn); } return; }
    if (g.left === null) return;
    g.left -= dt;
    if (g.left < -(p.kind === 'net' ? GRACE : 1500)) this.act(g.tn, { late: true }, g.turn);
  }
  attach(direct) { let gid; direct.onmsg = m => { gid = m.from; this.msg(gid, m, x => direct.send(x)); }; }
  close() { clearInterval(this.timer); this.g.players.forEach(p => { if (p.kind === 'net') this.links.get(p.gid)?.({ t: 'no', why: 'closed' }); }); setTimeout(() => this.room?.close(), 400); }
}

export class Guest {
  constructor({ code, gid, me, direct }, onchange, onno) {
    Object.assign(this, { code, gid, me, direct, onchange, onno, s: null, heard: 0, since: Date.now() });
    if (direct) { direct.onmsg = m => this.msg(m); } else { this.room = new Room(code, gid, m => this.msg(m), () => { this.hi(); onchange(); }); this.room.open(); }
    this.timer = setInterval(() => this.tick(), 1000); this.hi();
  }
  tx(m) { m = { ...m, p: PROTO, from: this.gid }; this.direct ? this.direct.send(m) : this.room.send('host', m); }
  hi() { this.tx({ t: 'hi', name: this.me.name, av: this.me.av, v: this.s?.v }); }
  get lost() { return Date.now() - this.heard > 9000; }
  view() { return this.s && { ...this.s, lost: this.lost, draft: this.dr?.tn === this.s.tn ? this.dr : null, code: this.code, busy: !!this.pending }; }
  msg(m) {
    const was = this.lost; this.heard = Date.now();
    if (m.t === 'no') return this.onno(m.why);
    if (m.t === 'state') {
      if (this.s && m.s.v < this.s.v && m.s.tn <= this.s.tn) return;
      if (this.pending && m.s.tn !== this.pending.tn) this.pending = null;
      this.s = m.s; this.leftAt = Date.now(); this.onchange();
    } else if (m.t === 'em') this.onemote?.(m.seat, m.k);
    else if (m.t === 'draft') { if (this.dr?.tn === m.tn && m.q <= this.dr.q) return; this.dr = m;   // sieć może zamienić kolejność
      this.onchange(); }
    else if (m.t === 'pong') { if (this.s && !this.s.paused) { this.s.left = m.left; this.leftAt = Date.now(); } if (was) this.onchange(); }
  }
  tick() {
    const n = this.n = (this.n || 0) + 1, now = Date.now();
    if (now - (this.at || now) > 5000) this.room?.wake(); this.at = now;
    if (this.pending) this.tx({ t: 'act', ...this.pending, v: this.s.v });
    else if (n % 3 === 0 || !this.s) this.s ? this.tx({ t: 'ping', v: this.s.v }) : this.hi();
    if (this.s && this.lost !== this.wl) { this.wl = this.lost; this.onchange(); }
  }
  act(tn, a) { this.pending = { tn, a }; this.tx({ t: 'act', tn, a, v: this.s.v }); this.onchange(); return { ok: true }; }
  draft(tn, table, seat, pos, lv) { this.tx({ t: 'draft', tn, table, pos, lv, q: this.dq = Math.max(Date.now(), (this.dq || 0) + 1), v: this.s.v }); }
  emote(k) { this.tx({ t: 'em', k, v: this.s.v }); }
  relink(direct) { this.direct?.close(); this.direct = direct; direct.onmsg = m => this.msg(m); this.hi(); }
  close() { this.tx({ t: 'bye' }); clearInterval(this.timer); setTimeout(() => { this.room?.close(); this.direct?.close(); }, 400); }
}
