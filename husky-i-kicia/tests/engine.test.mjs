import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../engine.js'; import { botMove } from '../bot.js';
const T = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k, ok = a => E.arrange(a).ok;
test('talia: 106 płytek, po 2 z każdej', () => { const m = {}; for (let i = 0; i < 104; i++) { const k = E.col(i) + '-' + E.num(i); m[k] = (m[k] || 0) + 1; } assert.equal(Object.keys(m).length, 52); assert(Object.values(m).every(x => x === 2)); });
test('układy', () => {
  assert(ok([T(0,5),T(1,5),T(2,5)])); assert(!ok([T(0,5),T(0,5,1),T(2,5)])); assert(!ok([T(0,5),T(1,5)]));
  assert(ok([T(0,3),T(0,1),T(0,2)])); assert(!ok([T(0,12),T(0,13),T(0,1)])); assert(!ok([T(0,1),T(1,2),T(0,3)]));
  assert(ok([T(0,1),E.CAT,T(0,3)])); assert(ok([T(0,1),E.CAT,E.HUSKY,T(0,4)])); assert(!ok([T(0,1),E.CAT,T(0,4)]));
  assert(ok([T(0,5),E.CAT,E.HUSKY])); assert(!ok([T(0,5),T(1,5),T(2,5),T(3,5),E.CAT]));
  assert.deepEqual(E.arrange([T(0,12),T(0,13),E.CAT]).vals, [11,12,13]);
  assert(ok([...Array(13)].map((_, i) => T(1, i + 1)))); assert(!ok([...[...Array(13)].map((_, i) => T(1, i + 1)), E.CAT]));
});
test('dzielenie i dopasowanie', () => {
  const S = (...n) => n.map(x => T(0, Math.floor(x), x % 1 ? 1 : 0)), L = a => a.map(p => p.map(E.num));
  assert.deepEqual(L(E.tidy(S(1, 2, 3, 4, 5, 3.5))), [[1, 2, 3], [3, 4, 5]]); assert.deepEqual(L(E.tidy(S(1, 2, 3, 4, 2.5))), [[1, 2], [2, 3, 4]]); assert.deepEqual(L(E.tidy(S(1, 2, 3, 4, 5, 3.5, 4.5))), [[1, 2, 3, 4], [3, 4, 5]]);
  assert.deepEqual(L(E.split(S(1, 2, 4, 5, 6))), [[1, 2], [4, 5, 6]]); assert.equal(E.split([T(0, 4), E.CAT, T(0, 6)]).length, 1);
  for (const x of [S(1, 2, 3, 7), S(1, 2, 3, 3.5), [T(0, 5), T(1, 6)], [T(0, 5), T(1, 5), T(2, 5), T(3, 5), E.CAT]]) assert(!E.matches(x)); assert(E.matches([T(0, 5), T(0, 6)]) && E.matches([E.CAT]) && E.matches([T(0, 5), T(1, 5)]));
});
test('pierwsze wyłożenie', () => {
  const tens = [T(0,10),T(1,10),T(2,10)], low = [T(0,2),T(1,2),T(2,2)], tab = [[T(3,4),T(3,5),T(3,6)]];
  assert(E.check(tab, tens, false, [...tab, tens], 30).ok);
  assert.equal(E.check(tab, low, false, [...tab, low], 30).err, 'meld');
  assert.equal(E.check(tab, [T(3,7),...tens], false, [[...tab[0],T(3,7)],tens], 30).err, 'foreign');
  assert(E.check(tab, [T(3,7)], true, [[...tab[0],T(3,7)]], 30).ok);
});
test('nie wolno oszukiwać', () => {
  const tab = [[T(3,4),T(3,5),T(3,6),E.CAT]];
  assert.equal(E.check(tab, [T(3,7)], true, [[T(3,4),T(3,5),T(3,6),T(3,7)]], 30).err, 'missing'); // joker do ręki
  assert.equal(E.check(tab, [], true, [...tab,[T(0,1),T(0,2),T(0,3)]], 30).err, 'cheat');
  assert.equal(E.check(tab, [T(3,7)], true, tab, 30).err, 'none');
  assert.equal(E.check(tab, [T(3,7),T(0,9),T(0,10)], true, [[T(3,4),T(3,5),T(3,6),T(3,7)],[T(0,9),T(0,10)]], 30).err, 'missing');
  assert(E.check(tab, [T(3,7),T(0,9),T(0,10)], true, [[T(3,4),T(3,5),T(3,6),T(3,7)],[T(0,9),T(0,10),E.CAT]], 30).ok);
  const g = E.newGame({}, [{name:'a'},{name:'b'}]); E.startRound(g); assert.equal(E.draw(g, 1 - g.turn).err, 'turn');
});
test('120 partii komputerów: zawsze komplet płytek, poprawny stół i koniec gry', () => {
  let out = 0, blocked = 0;
  for (let k = 0; k < 120; k++) {
    const n = 2 + k % 3, g = E.newGame({}, Array.from({ length: n }, (_, i) => ({ name: 'B' + i }))); E.startRound(g);
    let guard = 0;
    while (g.phase === 'play') {
      assert(++guard < 1000); const s = g.turn, p = g.players[s], t = botMove(g.table, p.hand, p.melded, 30);
      if (t) assert(E.move(g, s, t).ok); else E.draw(g, s);
      assert.equal(new Set([...g.pool, ...g.table.flat(), ...g.players.flatMap(p => p.hand)]).size, 106); assert(g.table.every(ok));
    }
    assert.equal(g.result.blocked ? 0 : g.result.delta.reduce((a, b) => a + b, 0), 0); g.result.blocked ? blocked++ : out++;
  }
  console.log({ out, blocked });
});
