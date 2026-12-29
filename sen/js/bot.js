import { LOOKS, SLOTS, rnd } from './engine.js';
const AVG = 5.2; // średnia liczba kruków w talii
export function botMove(g, seat) {
    const me = g.players[seat];
    const val = (s, i) => { const c = g.players[s].dream[i]; return me.known.includes(c.id) ? c.n : null; };
    if (g.phase === 'peek') {
        if (me.ready)
            return null;
        if (me.looks.length >= LOOKS)
            return { t: 'ready' };
        const free = [...Array(SLOTS).keys()].filter(i => !me.looks.includes(i));
        return { t: 'look', i: free[rnd(free.length)] };
    }
    if (g.phase !== 'play' || g.turn !== seat)
        return null;
    const mine = me.dream.map((_, i) => val(seat, i)), blind = mine.flatMap((v, i) => v === null ? [i] : []);
    // Nieznaną kartę warto wymienić odrobinę chętniej, bo przy okazji ją poznajemy.
    const worst = mine.map((v, i) => ({ i, v: v ?? AVG + .6 })).sort((a, b) => b.v - a.v)[0];
    const others = g.players.flatMap((p, s) => s === seat ? [] : p.dream.map((_, i) => ({ at: [s, i], v: val(s, i) })));
    switch (g.step) {
        case 'start': {
            const laps = g.turns / g.players.length;
            if (laps >= 2 && blind.length <= 1) {
                const sum = mine.reduce((a, v) => a + (v ?? AVG), 0), soft = AVG * Math.max(.5, 1 - laps * .06);
                const rival = Math.min(...g.players.flatMap((p, s) => s === seat ? [] : [p.dream.reduce((a, _, i) => a + (val(s, i) ?? soft), 0)]));
                if (sum <= 5 || sum + 2 < rival)
                    return { t: 'wake' };
            }
            const top = g.pile[g.pile.length - 1].n;
            return top <= 4 && worst.v - top >= 2 ? { t: 'take', i: worst.i } : { t: 'draw' };
        }
        case 'drawn': {
            const c = g.held[0], gain = worst.v - c.n;
            if (c.k === 'take2')
                return { t: 'use' };
            if (c.k === 'peek' && blind.length)
                return { t: 'use' };
            if (c.k === 'swap' && swapPlan())
                return { t: 'use' };
            return gain >= 1 ? { t: 'keep', i: worst.i } : { t: 'toss' };
        }
        case 'take2': return { t: 'pick', i: g.held[0].n <= g.held[1].n ? 0 : 1 };
        case 'peek': {
            const pool = blind.length ? blind.map(i => [seat, i]) : others.filter(o => o.v === null).map(o => o.at);
            return { t: 'peek', at: pool.length ? pool[rnd(pool.length)] : [seat, 0] };
        }
        case 'seen': return { t: 'done' };
        case 'swap': {
            const p = swapPlan();
            if (p)
                return { t: 'swap', a: p[0], b: p[1] };
            // Nie ma dobrej zamiany: miesza dwie karty przeciwnika.
            const s = (seat + 1) % g.players.length;
            return { t: 'swap', a: [s, 0], b: [s, 1] };
        }
    }
    function swapPlan() {
        const known = others.filter(o => o.v !== null).sort((a, b) => a.v - b.v)[0];
        if (known && worst.v - known.v >= 2)
            return [[seat, worst.i], known.at];
        const dark = others.filter(o => o.v === null);
        if (mine[worst.i] !== null && worst.v >= 7 && dark.length)
            return [[seat, worst.i], dark[rnd(dark.length)].at];
        return null;
    }
}
