export const SLOTS = 4, LOOKS = 2, MIN = 2, MAX = 4;
/** Kruki na kartach specjalnych. */
export const CROWS = { take2: 5, peek: 6, swap: 7 };
/** Losowa liczba 0..n-1 bez przechyłu. */
export function rnd(n) {
    const lim = Math.floor(2 ** 32 / n) * n, b = new Uint32Array(1);
    do
        crypto.getRandomValues(b);
    while (b[0] >= lim);
    return b[0] % n;
}
export function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
        const j = rnd(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
/** 54 karty: 0-8 po cztery, dziewięć dziewiątek i po trzy karty każdej krainy specjalnej. */
export function newDeck() {
    const out = [], add = (k, n, times) => { for (let i = 0; i < times; i++)
        out.push({ id: out.length, k, n }); };
    for (let n = 0; n <= 8; n++)
        add('num', n, 4);
    add('num', 9, 9);
    add('take2', CROWS.take2, 3);
    add('peek', CROWS.peek, 3);
    add('swap', CROWS.swap, 3);
    return out;
}
export const newPlayer = (name, av, kind, gid) => ({ name, av, kind, gid, ready: kind !== 'net', ack: 0, score: 0, wins: 0, dream: [], looks: [], known: [] });
export const newGame = (mode, host) => ({ v: 1, mode, phase: 'lobby', round: 0, first: -1, turn: 0, turns: 0, step: 'start', deck: [], pile: [], held: [], seen: null, players: [host], ev: [], evn: 0, result: null });
const face = (c) => ({ k: c.k, n: c.n });
function log(g, e) { g.ev.push({ ...e, n: ++g.evn }); if (g.ev.length > 8)
    g.ev.shift(); }
export function startRound(g) {
    if (!['lobby', 'end'].includes(g.phase) || g.players.length < MIN || g.players.length > MAX)
        return false;
    g.deck = shuffle(newDeck());
    g.held = [];
    g.seen = null;
    g.result = null;
    g.turns = 0;
    g.round++;
    for (const p of g.players) {
        p.dream = g.deck.splice(-SLOTS);
        p.looks = [];
        p.known = [];
        p.ready = g.mode !== 'classic';
    }
    g.pile = [g.deck.pop()];
    g.first = g.first < 0 ? rnd(g.players.length) : (g.first + 1) % g.players.length;
    g.turn = g.first;
    g.step = 'start';
    g.phase = g.mode === 'classic' ? 'peek' : 'play';
    log(g, { t: 'deal' });
    return true;
}
/** Powrót do poczekalni: punkty od zera, gracze zostają. */
export function toLobby(g) {
    Object.assign(g, { phase: 'lobby', round: 0, first: -1, deck: [], pile: [], held: [], seen: null, result: null, ev: [] });
    for (const p of g.players) {
        Object.assign(p, { score: 0, wins: 0, dream: [], looks: [], known: [], auto: false });
        p.ready = p.kind !== 'net';
    }
}
function pull(g) {
    let mix = false;
    if (!g.deck.length) {
        const top = g.pile.pop();
        g.deck = shuffle(g.pile);
        g.pile = [top];
        mix = true;
    }
    return { c: g.deck.pop(), mix };
}
const learn = (p, c) => { if (!p.known.includes(c.id))
    p.known.push(c.id); };
/** Wkłada kartę do snu, a starą kładzie na stos odkryty. */
function place(g, seat, i, c) {
    const old = g.players[seat].dream[i];
    g.players[seat].dream[i] = c;
    g.pile.push(old);
    for (const p of g.players)
        p.known = p.known.filter(id => id !== old.id);
    return old;
}
function next(g) { g.held = []; g.seen = null; g.step = 'start'; g.turns++; g.turn = (g.turn + 1) % g.players.length; }
const slot = (i) => Number.isInteger(i) && i >= 0 && i < SLOTS;
const spot = (g, x) => Array.isArray(x) && x.length === 2 && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < g.players.length && slot(x[1]);
/** Jedyne wejście dla ruchów. Zwraca false, gdy ruch jest niezgodny z zasadami; stan się wtedy nie zmienia. */
export function apply(g, seat, a) {
    const me = g.players[seat];
    if (!me || !a || typeof a !== 'object')
        return false;
    if (g.phase === 'peek') {
        if (me.ready)
            return false;
        if (a.t === 'look' && slot(a.i) && !me.looks.includes(a.i) && me.looks.length < LOOKS) {
            me.looks.push(a.i);
            learn(me, me.dream[a.i]);
            return true;
        }
        if (a.t === 'ready' && me.looks.length === LOOKS) {
            me.ready = true;
            if (g.players.every(p => p.ready))
                g.phase = 'play';
            return true;
        }
        return false;
    }
    if (g.phase !== 'play' || seat !== g.turn)
        return false;
    switch (g.step) {
        case 'start':
            if (a.t === 'wake') {
                finish(g, seat);
                return true;
            }
            if (a.t === 'draw') {
                const { c, mix } = pull(g);
                g.held = [c];
                g.step = 'drawn';
                log(g, { t: 'draw', s: seat, mix });
                return true;
            }
            if (a.t === 'take' && slot(a.i)) {
                const c = g.pile.pop(), out = place(g, seat, a.i, c);
                for (const p of g.players)
                    learn(p, c); // odkrytą kartę widzieli wszyscy
                log(g, { t: 'take', s: seat, i: a.i, inn: face(c), out: face(out) });
                next(g);
                return true;
            }
            return false;
        case 'drawn': {
            const c = g.held[0];
            if (a.t === 'keep' && slot(a.i)) {
                const out = place(g, seat, a.i, c);
                learn(me, c);
                log(g, { t: 'keep', s: seat, i: a.i, out: face(out) });
                next(g);
                return true;
            }
            if (a.t === 'toss') {
                g.pile.push(c);
                log(g, { t: 'toss', s: seat, out: face(c) });
                next(g);
                return true;
            }
            if (a.t === 'use' && c.k !== 'num') {
                g.pile.push(c);
                g.held = [];
                let mix = false;
                if (c.k === 'take2')
                    for (let i = 0; i < 2; i++) {
                        const p = pull(g);
                        g.held.push(p.c);
                        mix ||= p.mix;
                    }
                g.step = c.k;
                log(g, { t: 'use', s: seat, out: face(c), mix });
                return true;
            }
            return false;
        }
        case 'take2':
            if (a.t === 'pick' && (a.i === 0 || a.i === 1)) {
                const out = g.held[1 - a.i];
                g.held = [g.held[a.i]];
                g.pile.push(out);
                g.step = 'drawn';
                log(g, { t: 'pick', s: seat, i: a.i, out: face(out) });
                return true;
            }
            return false;
        case 'peek':
            if (a.t === 'peek' && spot(g, a.at)) {
                g.seen = [a.at[0], a.at[1]];
                learn(me, g.players[a.at[0]].dream[a.at[1]]);
                g.step = 'seen';
                log(g, { t: 'peek', s: seat, at: g.seen });
                return true;
            }
            return false;
        case 'seen':
            if (a.t === 'done') {
                next(g);
                return true;
            }
            return false;
        case 'swap':
            if (a.t === 'swap' && spot(g, a.a) && spot(g, a.b) && (a.a[0] !== a.b[0] || a.a[1] !== a.b[1])) {
                const A = [a.a[0], a.a[1]], B = [a.b[0], a.b[1]], x = g.players[A[0]].dream, y = g.players[B[0]].dream;
                [x[A[1]], y[B[1]]] = [y[B[1]], x[A[1]]];
                log(g, { t: 'swap', s: seat, a: A, b: B });
                next(g);
                return true;
            }
            return false;
    }
}
export const crows = (p) => p.dream.reduce((s, c) => s + c.n, 0);
function finish(g, by) {
    const pts = g.players.map(crows), min = Math.min(...pts), win = pts.flatMap((x, i) => x === min ? [i] : []);
    g.players.forEach((p, i) => { p.score += pts[i]; if (win.includes(i))
        p.wins++; });
    g.result = { by, pts, win };
    g.phase = 'end';
    g.held = [];
    g.seen = null;
    log(g, { t: 'wake', s: by });
}
/** Wycinek stanu dla jednego gracza. Tylko tędy dane wychodzą z telefonu gospodarza. */
export function viewOf(g, seat, code) {
    const me = g.players[seat], end = g.phase === 'end', mine = g.phase === 'play' && g.turn === seat;
    const open = (s, i) => end
        || (g.phase === 'peek' && s === seat && !me.ready && me.looks.includes(i))
        || (mine && g.step === 'seen' && g.seen[0] === s && g.seen[1] === i);
    return {
        v: g.v, seat, code, mode: g.mode, phase: g.phase, round: g.round, turn: g.turn, step: g.step,
        deck: g.deck.length, top: g.pile.length ? face(g.pile[g.pile.length - 1]) : null,
        held: mine ? g.held.map(face) : [], heldN: g.held.length, looks: me.looks.length, ack: me.ack,
        players: g.players.map((p, s) => ({
            name: p.name, av: p.av, kind: p.kind, ready: p.ready, off: !!p.off, auto: !!p.auto, score: p.score, wins: p.wins,
            dream: p.dream.map((c, i) => open(s, i) ? face(c) : null)
        })),
        ev: [...g.ev], result: g.result
    };
}
