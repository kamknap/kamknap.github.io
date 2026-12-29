// Gospodarz trzyma prawdziwy stan i sprawdza ruchy. Gracz wysyła prośby i dostaje swój widok.
import * as E from './engine.js';
import { botMove } from './bot.js';
import { GuestLink, HostLink } from './net.js';
export const PROTO = 1, NICK = 12;
const GONE = 9000;
export const BOTS = ['Burza', 'Fifi', 'Zbyszek', 'Leon'];
const nick = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NICK) || 'Gość';
export class Host {
    g;
    code;
    keys;
    onchange;
    lost = false;
    busy = false;
    /** Osoby spoza gry, które proszą o powrót na miejsce rozłączonego gracza. */
    claims = new Map();
    link;
    seenAt = new Map();
    denied = new Set();
    tickAt = Date.now();
    botAt = 0;
    timer;
    constructor(g, code, keys, onchange) {
        this.g = g;
        this.code = code;
        this.keys = keys;
        this.onchange = onchange;
        g.players.forEach(p => { if (p.kind === 'net')
            p.off = true; });
        this.link = new HostLink(code, keys, (gid, m) => this.msg(gid, m), () => this.onchange());
        this.timer = setInterval(() => this.tick(), 400);
    }
    save() { return { g: this.g, code: this.code, keys: this.keys, at: Date.now() }; }
    view() { return E.viewOf(this.g, 0, this.code); }
    get up() { return this.link.up; }
    wake() { this.link.wake(); }
    to(gid, m) { this.link.send(gid, m); }
    changed(delay = 1700) {
        this.g.v++;
        this.botAt = Date.now() + delay + Math.random() * 700;
        this.g.players.forEach((p, i) => { if (p.kind === 'net' && !p.off)
            this.to(p.gid, { t: 'state', s: E.viewOf(this.g, i, this.code) }); });
        this.onchange();
    }
    // --- poczekalnia ---
    freeAv(want) { const u = this.g.players.map(p => p.av); return [want, 0, 1, 2, 3].find(a => a >= 0 && a < 4 && !u.includes(a)) ?? 0; }
    me(name, av) { this.edit(0, name, av); }
    edit(i, name, av) {
        const g = this.g, p = g.players[i];
        if (g.phase !== 'lobby')
            return;
        p.name = nick(name);
        if (Number.isInteger(av) && av >= 0 && av < 4 && !g.players.some((q, j) => j !== i && q.av === av))
            p.av = av;
        this.changed();
    }
    ready(on) { this.g.players[0].ready = on; this.changed(); }
    setMode(m) { if (this.g.phase === 'lobby') {
        this.g.mode = m;
        this.changed();
    } }
    addBot() { const g = this.g; if (g.phase === 'lobby' && g.players.length < E.MAX) {
        const av = this.freeAv(rndAv());
        g.players.push(E.newPlayer(BOTS[av], av, 'bot'));
        this.changed();
    } }
    kick(i) { const g = this.g; if (g.phase === 'lobby' && i > 0 && g.players[i]) {
        const [p] = g.players.splice(i, 1);
        if (p.gid) {
            this.denied.add(p.gid);
            this.to(p.gid, { t: 'no', why: 'kick' });
        }
        this.changed();
    } }
    canStart() { const g = this.g; return g.players.length >= E.MIN && (g.phase === 'end' || g.phase === 'lobby') && (g.phase === 'end' || g.players.every(p => p.ready && !p.off)); }
    start() { if (this.canStart() && E.startRound(this.g))
        this.changed(3200); }
    newGame() { E.toLobby(this.g); this.g.players = this.g.players.filter(p => !p.off); this.changed(); }
    /** Za rozłączonego gracza gra bot, dopóki ten nie wróci. */
    sub(i) { const p = this.g.players[i]; if (p?.off) {
        p.auto = true;
        this.changed(600);
    } }
    answerClaim(gid, seat) {
        this.claims.delete(gid);
        const p = seat === null ? null : this.g.players[seat];
        if (p?.kind === 'net' && p.off) {
            p.gid = gid;
            p.ack = 0;
            this.back(p);
        }
        else {
            this.denied.add(gid);
            this.to(gid, { t: 'no', why: 'deny' });
            this.onchange();
        }
    }
    back(p) { p.off = false; p.auto = false; this.seenAt.set(p.gid, Date.now()); this.changed(); }
    // --- ruchy ---
    act(a) { if (E.apply(this.g, 0, a))
        this.changed(); }
    msg(gid, m) {
        const g = this.g;
        if (!m || typeof m !== 'object')
            return;
        const i = g.players.findIndex(p => p.gid === gid), p = g.players[i];
        if (!p) {
            if (m.t === 'bye') {
                if (this.claims.delete(gid))
                    this.onchange();
                return;
            }
            if (m.t !== 'hi')
                return this.to(gid, { t: 'no', why: 'closed' });
            if (m.p !== PROTO)
                return this.to(gid, { t: 'no', why: 'ver' });
            if (this.denied.has(gid))
                return this.to(gid, { t: 'no', why: 'deny' });
            if (g.phase !== 'lobby') {
                if (!g.players.some(q => q.kind === 'net'))
                    return this.to(gid, { t: 'no', why: 'started' });
                if (!this.claims.has(gid)) {
                    this.claims.set(gid, nick(m.name));
                    this.onchange();
                }
                return this.to(gid, { t: 'wait' });
            }
            if (g.players.length >= E.MAX)
                return this.to(gid, { t: 'no', why: 'full' });
            g.players.push(E.newPlayer(nick(m.name), this.freeAv(m.av), 'net', gid));
            this.seenAt.set(gid, Date.now());
            return this.changed();
        }
        if (m.t === 'bye') {
            this.seenAt.delete(gid);
            if (g.phase === 'lobby')
                g.players.splice(i, 1);
            else
                p.off = true;
            return this.changed();
        }
        this.seenAt.set(gid, Date.now());
        if (p.off)
            this.back(p);
        switch (m.t) {
            case 'hi':
                this.to(gid, m.p === PROTO ? { t: 'state', s: E.viewOf(g, i, this.code) } : { t: 'no', why: 'ver' });
                break;
            case 'ping':
                this.to(gid, m.v === g.v ? { t: 'pong' } : { t: 'state', s: E.viewOf(g, i, this.code) });
                break;
            case 'me':
                this.edit(i, m.name, m.av);
                break;
            case 'ready':
                if (g.phase === 'lobby' && p.ready !== !!m.on) {
                    p.ready = !!m.on;
                    this.changed();
                }
                break;
            case 'act': {
                // Telefon powtarza prośbę, dopóki nie zobaczy jej numeru w `ack`. Każdy numer działa raz.
                const fresh = Number.isFinite(m.k) && m.k > p.ack;
                if (fresh)
                    p.ack = m.k;
                if (fresh && E.apply(g, i, m.a))
                    this.changed();
                else
                    this.to(gid, { t: 'state', s: E.viewOf(g, i, this.code) });
            }
        }
    }
    tick() {
        const g = this.g, now = Date.now(), dt = now - this.tickAt;
        this.tickAt = now;
        if (dt > 5000) {
            for (const k of this.seenAt.keys())
                this.seenAt.set(k, now);
            this.link.wake();
            return;
        } // telefon gospodarza spał
        let ch = false;
        for (const p of g.players)
            if (p.kind === 'net' && !p.off && now - (this.seenAt.get(p.gid) ?? 0) > GONE) {
                p.off = true;
                ch = true;
            }
        if (ch)
            this.changed();
        if (now < this.botAt)
            return;
        const auto = (p) => p.kind === 'bot' || p.auto;
        const s = g.phase === 'peek' ? g.players.findIndex(p => auto(p) && !p.ready) : g.phase === 'play' && auto(g.players[g.turn]) ? g.turn : -1;
        if (s < 0)
            return;
        const a = botMove(g, s);
        if (a && E.apply(g, s, a))
            this.changed(g.phase === 'peek' ? 250 : g.step === 'start' ? 1700 : 1300);
    }
    close() { this.onchange = () => { }; clearInterval(this.timer); this.g.players.forEach(p => { if (p.gid)
        this.to(p.gid, { t: 'no', why: 'closed' }); }); setTimeout(() => this.link.close(), 600); }
}
const rndAv = () => E.rnd(4);
export class Guest {
    sv;
    who;
    onchange;
    onno;
    waiting = false;
    s = null;
    pend = null;
    lastK = 0;
    heard = 0;
    at = Date.now();
    n = 0;
    wasLost = true;
    link;
    timer;
    constructor(sv, who, onchange, onno) {
        this.sv = sv;
        this.who = who;
        this.onchange = onchange;
        this.onno = onno;
        this.link = new GuestLink(sv.code, sv.gid, sv.keys, sv.hostPub, m => this.msg(m), () => { sv.hostPub = this.link.hostPub; this.hi(); }, () => this.onchange());
        this.timer = setInterval(() => this.tick(), 1000);
    }
    view() { return this.s; }
    get up() { return this.link.up; }
    get lost() { return Date.now() - this.heard > GONE; }
    get busy() { return !!this.pend; }
    wake() { this.link.wake(); this.hi(); }
    tx(m) { this.link.send(m); }
    hi() { this.tx({ t: 'hi', p: PROTO, ...this.who }); }
    msg(m) {
        const was = this.lost;
        this.heard = Date.now();
        if (m.t === 'no')
            return this.onno(m.why);
        if (m.t === 'wait') {
            if (!this.waiting) {
                this.waiting = true;
                this.onchange();
            }
            return;
        }
        if (m.t === 'state') {
            if (this.s && m.s.v < this.s.v)
                return; // spóźniona wiadomość
            this.waiting = false;
            this.s = m.s;
            if (this.pend && m.s.ack >= this.pend.k)
                this.pend = null;
            return this.onchange();
        }
        if (was)
            this.onchange();
    }
    tick() {
        const now = Date.now();
        if (now - this.at > 5000)
            this.link.wake();
        this.at = now;
        if (this.pend)
            this.tx({ t: 'act', ...this.pend });
        else if (!this.s)
            this.hi();
        else if (++this.n % 3 === 0)
            this.tx({ t: 'ping', v: this.s.v });
        if (this.lost !== this.wasLost) {
            this.wasLost = this.lost;
            this.onchange();
        }
    }
    act(a) { if (this.pend || !this.s)
        return; const k = this.lastK = Math.max(Date.now(), this.lastK + 1, this.s.ack + 1); this.pend = { k, a }; this.tx({ t: 'act', k, a }); this.onchange(); }
    me(name, av) { this.who = { name, av }; this.tx({ t: 'me', name, av }); }
    ready(on) { this.tx({ t: 'ready', on }); }
    close() { this.onchange = this.onno = () => { }; this.tx({ t: 'bye' }); clearInterval(this.timer); setTimeout(() => this.link.close(), 600); }
}
