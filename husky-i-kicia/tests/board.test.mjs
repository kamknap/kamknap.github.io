import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../engine.js'; import { botMove } from '../bot.js'; import { carry, settle, join, LEVELS } from '../board.js';
const T = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k, run = (c, a, z) => Array.from({ length: z - a + 1 }, (_, i) => T(c, a + i));
const clean = b => { const [C, R] = LEVELS[b.lv], u = new Set(); for (const s of b.sets) s.t.forEach((_, i) => { const k = s.r + ':' + (s.c + i); assert(!u.has(k), 'nachodzą'); u.add(k); assert(s.r >= 0 && s.r < R && s.c >= 0 && s.c + i < C, 'poza stołem'); }); };
test('nowy układ zostaje tam, gdzie go położono', () => { const b = carry([], [run(0, 1, 3)], 0, 0, [2, 8]); assert.deepEqual([b.sets[0].r, b.sets[0].c], [2, 8]); });
test('dołożona z lewej płytka nie przesuwa reszty', () => { const b = carry([{ t: run(0, 4, 6), r: 2, c: 5 }], [run(0, 3, 6)], 0); assert.deepEqual([b.sets[0].r, b.sets[0].c], [2, 4]); });
test('nietknięte układy stoją w miejscu', () => { const o = [{ t: run(0, 1, 3), r: 1, c: 0 }, { t: run(1, 1, 3), r: 0, c: 9 }], b = carry(o, [run(0, 1, 6), run(1, 1, 3)], 0); assert.deepEqual(b.sets[1], o[1]); clean(b); });
test('nowy układ odsuwa ten, który tam leżał', () => { const b = carry([{ t: run(0, 1, 3), r: 1, c: 4 }, { t: run(1, 1, 3), r: 0, c: 0 }], [run(0, 1, 3), run(1, 1, 3), run(2, 1, 3)], 0, 2, [1, 5]); assert.deepEqual([b.sets[2].r, b.sets[2].c], [1, 5]); assert.deepEqual([b.sets[1].r, b.sets[1].c], [0, 0]); assert(Math.abs(b.sets[0].c - 4) + Math.abs(b.sets[0].r - 1) <= 4); clean(b); });
test('stół rośnie z liczbą płytek i nic się nie rozjeżdża', () => { let b = { sets: [], lv: 0 }; for (let c = 0; c < 4; c++) for (const [x, y] of [[1, 3], [4, 6], [7, 9], [10, 13]]) { b = carry(b.sets, [...b.sets.map(s => s.t), run(c, x, y)], b.lv); clean(b); assert.deepEqual(settle(b.sets.map(s => s.t), b.sets.map(s => [s.r, s.c]), b.lv), b); } assert(b.lv >= 2); });
test('złe położenia z sieci są poprawiane', () => { for (const p of [null, 'x', [[0, 0]], [[0, 0], [0, 1]], [[-5, 99], [1e9, -1]], [[0.5, 1], [2, 2]]]) clean(settle([run(0, 1, 3), run(1, 1, 3)], p, 99)); });
test('60 partii: układy nigdy nie nachodzą na siebie', () => {
  let top = 0;
  for (let k = 0; k < 60; k++) { const g = E.newGame({}, [{}, {}, {}, {}].slice(0, 2 + k % 3)); E.startRound(g); let b = { sets: [], lv: 0 };
    while (g.phase === 'play') { const p = g.players[g.turn], t = botMove(g.table, p.hand, p.melded, 30); if (t) { E.move(g, g.turn, t); b = carry(b.sets, g.table, b.lv); clean(b); assert.deepEqual(b.sets.map(s => s.t), g.table); } else E.draw(g, g.turn); } top = Math.max(top, b.lv); }
  console.log('największy poziom stołu', top);
});
test('zabranie płytki ze środka: obie części zostają na swoich polach', () => { const o = [{ t: run(0, 1, 7), r: 1, c: 2 }, { t: run(1, 1, 3), r: 0, c: 0 }], b = carry(o, [run(0, 1, 3), run(0, 5, 7), run(1, 1, 3), [T(0, 4)]], 0, 3, [2, 5], [0, 0, 1]); assert.deepEqual(b.sets.map(s => [s.r, s.c]), [[1, 2], [1, 6], [0, 0], [2, 5]]); });
test('dołożenie skradzionej płytki do pojedynczej: cel zostaje w miejscu', () => { const o = [{ t: run(0, 4, 7), r: 0, c: 0 }, { t: [T(1, 7)], r: 2, c: 9 }], b = carry(o, [run(0, 4, 6), [T(1, 7), T(0, 7)]], 0, -1, null, [0, 1]); assert.equal(b.sets[0].c, 0); assert.equal(b.sets[1].r, 2); assert(Math.abs(b.sets[1].c - 9) <= 1); });
test('samo przekładanie nie powiększa stołu', () => { const S = [run(0, 1, 5), run(1, 1, 5), run(2, 1, 5), run(3, 1, 3)], b = carry(S.map((t, i) => ({ t, r: i % 3, c: i > 2 ? 7 : 0 })), [run(0, 1, 4), ...S.slice(1), [T(0, 5)]], 0, 4, [2, 11], [0, 1, 2, 3]); assert.equal(b.lv, 0); });
test('joker nie przeskakuje po zabraniu sąsiada', () => { assert.deepEqual(E.arrange([E.CAT, T(0, 5), T(0, 6)]).order, [E.CAT, T(0, 5), T(0, 6)]); assert.deepEqual(E.arrange([E.CAT, T(0, 5), T(0, 6)]).vals, [4, 5, 6]); assert.deepEqual(E.arrange([E.CAT, T(0, 1), T(0, 2)]).vals, [1, 2, 3]); });
test('druga taka sama liczba dzieli ciąg, także z jokerem, a części stoją obok siebie', () => {
  const X = T(2, 11, 1), s = run(2, 6, 13), j = s.map(x => x === T(2, 8) ? E.CAT : x);
  for (const r of [s, j]) { const p = E.tidy([...r, X]); assert.deepEqual(p.map(q => q.length), [6, 3]); assert(p.every(q => E.arrange(q).ok));
    for (const c of [0, 2, 5]) { const b = carry([{ t: r, r: 1, c }], p, 0, -1, null, [0, 0]); assert.deepEqual(b.sets.map(q => [q.r, q.c]), [[1, Math.min(c, 3)], [1, Math.min(c, 3) + 7]]); clean(b); } }
  assert.equal(E.matches([...j, T(1, 11)]), false); assert.equal(E.matches([...j, T(2, 6, 1)]), false);
  assert.deepEqual(E.tidy([...j, T(2, 10, 1), X]).map(q => q.length).reduce((a, b) => a + b), 10);
});
