import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../engine.js'; import { botMove } from '../bot.js'; import { carry, settle, join, LEVELS } from '../board.js';
const T = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k, run = (c, a, z) => Array.from({ length: z - a + 1 }, (_, i) => T(c, a + i));
const clean = b => { const [C, R] = LEVELS[b.lv], u = new Set(); for (const s of b.sets) s.t.forEach((_, i) => { const k = s.r + ':' + (s.c + i); assert(!u.has(k), 'nachodzą'); u.add(k); assert(s.r >= 0 && s.r < R && s.c >= 0 && s.c + i < C, 'poza stołem'); }); };
test('nowy układ zostaje tam, gdzie go położono', () => { const b = carry([], [run(0, 1, 3)], 0, 0, [3, 12]); assert.deepEqual([b.sets[0].r, b.sets[0].c], [3, 12]); });
test('dołożona z lewej płytka nie przesuwa reszty', () => { const b = carry([{ t: run(0, 4, 6), r: 2, c: 5 }], [run(0, 3, 6)], 0); assert.deepEqual([b.sets[0].r, b.sets[0].c], [2, 4]); });
test('nietknięte układy stoją w miejscu', () => { const o = [{ t: run(0, 1, 3), r: 1, c: 0 }, { t: run(1, 1, 3), r: 1, c: 4 }], b = carry(o, [run(0, 1, 6), run(1, 1, 3)], 0); assert.deepEqual(b.sets[1], o[1]); clean(b); });
test('złe położenia z sieci są poprawiane', () => { for (const p of [null, 'x', [[0, 0]], [[0, 0], [0, 1]], [[-5, 99], [1e9, -1]], [[0.5, 1], [2, 2]]]) clean(settle([run(0, 1, 3), run(1, 1, 3)], p, 99)); });
test('60 partii: układy nigdy nie nachodzą na siebie', () => {
  let top = 0;
  for (let k = 0; k < 60; k++) { const g = E.newGame({}, [{}, {}, {}, {}].slice(0, 2 + k % 3)); E.startRound(g); let b = { sets: [], lv: 0 };
    while (g.phase === 'play') { const p = g.players[g.turn], t = botMove(g.table, p.hand, p.melded, 30); if (t) { E.move(g, g.turn, t); b = carry(b.sets, g.table, b.lv); clean(b); assert.deepEqual(b.sets.map(s => s.t), g.table); } else E.draw(g, g.turn); } top = Math.max(top, b.lv); }
  console.log('największy poziom stołu', top);
});
