import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../js/engine.js'; import { botMove } from '../js/bot.js';
const mk = (n, mode = 'hard') => { const g = E.newGame(mode, E.newPlayer('P0', 0, 'host')); for (let i = 1; i < n; i++) g.players.push(E.newPlayer('P' + i, i, 'bot')); return g; };
const all = g => [...g.deck, ...g.pile, ...g.held, ...g.players.flatMap(p => p.dream)];
const C = (k, n, id) => ({ k, n, id });
const go = (n = 2) => { const g = mk(n); E.startRound(g); g.turn = 0; return g; };

test('talia: 54 karty i właściwe kruki', () => {
  const d = E.newDeck(); assert.equal(d.length, 54);
  assert.deepEqual([...Array(10).keys()].map(n => d.filter(c => c.k === 'num' && c.n === n).length), [4, 4, 4, 4, 4, 4, 4, 4, 4, 9]);
  for (const [k, n] of [['take2', 5], ['peek', 6], ['swap', 7]]) assert.equal(d.filter(c => c.k === k && c.n === n).length, 3);
});
test('rozdanie: po 4 karty, jedna odkryta; za mało graczy nie zaczyna', () => {
  assert.equal(E.startRound(mk(1)), false);
  for (const n of [2, 3, 4]) { const g = mk(n); assert.ok(E.startRound(g)); assert.ok(g.players.every(p => p.dream.length === 4)); assert.equal(g.pile.length, 1); assert.equal(g.deck.length, 53 - 4 * n); assert.equal(g.phase, 'play'); }
});
test('tryb klasyczny: dokładnie 2 różne podglądy, tylko własne karty', () => {
  const g = mk(2, 'classic'); E.startRound(g); assert.equal(g.phase, 'peek');
  assert.equal(E.apply(g, 0, { t: 'draw' }), false); assert.equal(E.apply(g, 0, { t: 'ready' }), false);
  assert.ok(E.apply(g, 0, { t: 'look', i: 1 })); assert.equal(E.apply(g, 0, { t: 'look', i: 1 }), false);
  assert.ok(E.apply(g, 0, { t: 'look', i: 3 })); assert.equal(E.apply(g, 0, { t: 'look', i: 0 }), false);
  assert.deepEqual(E.viewOf(g, 0, 'X').players[0].dream.map(c => !!c), [false, true, false, true]);
  assert.ok(E.viewOf(g, 1, 'X').players[0].dream.every(c => c === null));
  assert.ok(E.apply(g, 0, { t: 'ready' })); assert.ok(E.viewOf(g, 0, 'X').players[0].dream.every(c => c === null));
  while (g.phase === 'peek') assert.ok(E.apply(g, 1, botMove(g, 1)));
  assert.equal(g.phase, 'play');
});
test('odkryta karta: tylko wymiana, stara idzie na stos', () => {
  const g = go(), top = g.pile[0], old = g.players[0].dream[2];
  assert.equal(E.apply(g, 1, { t: 'take', i: 2 }), false); assert.equal(E.apply(g, 0, { t: 'take', i: 4 }), false);
  assert.ok(E.apply(g, 0, { t: 'take', i: 2 })); assert.equal(g.players[0].dream[2], top); assert.equal(g.pile.at(-1), old); assert.equal(g.turn, 1);
});
test('stos zakryty: wymiana albo odrzucenie, mocy zwykłej karty nie ma', () => {
  let g = go(); g.deck.push(C('num', 3, 99)); E.apply(g, 0, { t: 'draw' });
  assert.equal(E.apply(g, 0, { t: 'use' }), false); assert.equal(E.apply(g, 0, { t: 'wake' }), false); assert.equal(E.apply(g, 0, { t: 'draw' }), false);
  assert.ok(E.apply(g, 0, { t: 'keep', i: 0 })); assert.equal(g.players[0].dream[0].id, 99);
  g = go(); g.deck.push(C('num', 3, 99)); E.apply(g, 0, { t: 'draw' }); assert.ok(E.apply(g, 0, { t: 'toss' })); assert.equal(g.pile.at(-1).id, 99); assert.equal(g.turn, 1);
});
test('Weź 2: wybór jednej, druga na stos, wybrana specjalna nadal działa', () => {
  const g = go(); g.deck.push(C('swap', 7, 97), C('num', 9, 98), C('take2', 5, 99)); E.apply(g, 0, { t: 'draw' }); assert.ok(E.apply(g, 0, { t: 'use' }));
  assert.deepEqual(g.held.map(c => c.id), [98, 97]); assert.equal(E.viewOf(g, 1, 'X').held.length, 0); assert.equal(E.viewOf(g, 1, 'X').heldN, 2);
  assert.ok(E.apply(g, 0, { t: 'pick', i: 1 })); assert.equal(g.pile.at(-1).id, 98); assert.equal(g.step, 'drawn');
  assert.ok(E.apply(g, 0, { t: 'use' })); assert.equal(g.step, 'swap');
});
test('Podejrzyj 1: widzi tylko podglądający i tylko do potwierdzenia', () => {
  const g = go(3); g.deck.push(C('peek', 6, 99)); E.apply(g, 0, { t: 'draw' }); E.apply(g, 0, { t: 'use' });
  assert.equal(E.apply(g, 0, { t: 'peek', at: [3, 0] }), false); assert.ok(E.apply(g, 0, { t: 'peek', at: [2, 1] }));
  assert.equal(E.viewOf(g, 0, 'X').players[2].dream[1].n, g.players[2].dream[1].n);
  assert.equal(E.viewOf(g, 1, 'X').players[2].dream[1], null); assert.equal(E.viewOf(g, 2, 'X').players[2].dream[1], null);
  assert.ok(E.apply(g, 0, { t: 'done' })); assert.equal(E.viewOf(g, 0, 'X').players[2].dream[1], null); assert.equal(g.turn, 1);
});
test('Zamień 2: dowolne dwie różne karty, bez odkrywania', () => {
  const g = go(3); g.deck.push(C('swap', 7, 99)); E.apply(g, 0, { t: 'draw' }); E.apply(g, 0, { t: 'use' });
  const a = g.players[1].dream[0], b = g.players[2].dream[3];
  assert.equal(E.apply(g, 0, { t: 'swap', a: [1, 0], b: [1, 0] }), false); assert.ok(E.apply(g, 0, { t: 'swap', a: [1, 0], b: [2, 3] }));
  assert.equal(g.players[1].dream[0], b); assert.equal(g.players[2].dream[3], a);
  assert.ok(E.viewOf(g, 0, 'X').players.every(p => p.dream.every(c => c === null)));
});
test('pobudka: koniec od razu, bez kary, najmniej kruków wygrywa, remis dzielony', () => {
  const g = go(3), set = (s, v) => g.players[s].dream = v.map((n, i) => C('num', n, 100 + s * 10 + i));
  set(0, [9, 9, 0, 0]); set(1, [1, 1, 1, 1]); set(2, [4, 0, 0, 0]);
  assert.equal(E.apply(g, 1, { t: 'wake' }), false); assert.ok(E.apply(g, 0, { t: 'wake' }));
  assert.deepEqual(g.result, { by: 0, pts: [18, 4, 4], win: [1, 2] }); assert.deepEqual(g.players.map(p => p.score), [18, 4, 4]); assert.equal(g.phase, 'end');
  assert.ok(E.startRound(g)); assert.equal(g.round, 2); assert.equal(g.players[0].score, 18);
});
test('stos się kończy: odrzucone są tasowane, wierzchnia zostaje', () => {
  const g = go(); g.pile = [...g.deck, g.pile[0]]; g.deck = []; const top = g.pile.at(-1), n = g.pile.length;
  assert.ok(E.apply(g, 0, { t: 'draw' })); assert.equal(g.pile[0], top); assert.equal(g.deck.length, n - 2); assert.ok(g.ev.at(-1).mix);
});
test('śmieciowe ruchy nic nie psują', () => {
  const g = go(), s = JSON.stringify(g);
  for (const a of [null, 5, {}, { t: 'take' }, { t: 'take', i: '1' }, { t: 'take', i: 1.5 }, { t: 'take', i: -1 }, { t: 'swap', a: [0, 0], b: [1, 1] }, { t: 'pick', i: 0 }]) assert.equal(E.apply(g, 0, a), false);
  assert.equal(E.apply(g, 9, { t: 'draw' }), false); assert.equal(JSON.stringify(g), s);
});
test('900 partii botów: karty się nie gubią, nic zakrytego nie wycieka, każda runda się kończy', () => {
  let turns = 0, max = 0; const wins = {};
  for (let r = 0; r < 900; r++) {
    const g = mk(2 + r % 3, r % 2 ? 'hard' : 'classic'); E.startRound(g); let k = 0;
    while (g.phase !== 'end') {
      const s = g.phase === 'peek' ? g.players.findIndex(p => !p.ready) : g.turn, a = botMove(g, s);
      assert.ok(E.apply(g, s, a), JSON.stringify([g.step, a])); assert.ok(++k < 3000, 'runda bez końca');
      const c = all(g); assert.equal(c.length, 54); assert.equal(new Set(c.map(x => x.id)).size, 54);
      if (g.phase !== 'end') g.players.forEach((_, i) => {
        const v = E.viewOf(g, i, 'X'), shown = v.players.flatMap(p => p.dream).filter(Boolean).length;
        assert.ok(!JSON.stringify(v).includes('"id"')); assert.ok(shown <= (g.phase === 'peek' ? 2 : i === g.turn && g.step === 'seen' ? 1 : 0)); if (i !== g.turn) assert.equal(v.held.length, 0);
      });
    }
    turns += g.turns / g.players.length; max = Math.max(max, g.turns); const w = g.result.win.includes(g.result.by); wins[w] = (wins[w] || 0) + 1;
  }
  console.log('średnio okrążeń:', (turns / 900).toFixed(1), 'najdłuższa:', max, 'budzący wygrywa:', wins);
});
