// Losowe partie i losowe śmieci z sieci: płytki nie mogą zginąć ani się powielić, a stół musi być zawsze poprawny.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../engine.js'; import { Host } from '../game.js'; import { botMove } from '../bot.js'; import { LEVELS } from '../board.js';
const R = n => Math.floor(Math.random() * n), pick = a => a[R(a.length)];
const sound = g => {
  const all = [...g.table.flat(), ...g.pool, ...g.players.flatMap(p => p.hand)]; assert.equal(all.length, 106); assert.equal(new Set(all).size, 106);
  assert(g.table.every(s => E.arrange(s).ok)); assert.equal(g.pos.length, g.table.length); const [C, W] = LEVELS[g.lv], u = new Set();
  g.table.forEach((s, i) => s.forEach((_, k) => { const [r, c] = g.pos[i], q = r + ':' + (c + k); assert(!u.has(q) && r >= 0 && r < W && c >= 0 && c + k < C); u.add(q); }));
};
const junk = g => pick([null, 5, 'x', [], [[]], [[1, 1, 1]], [g.table.flat()], g.table.map(s => s.slice(1)), [...g.table, [0, 2, 4]], [...g.table, g.players[1].hand.slice(0, 3)], [null], [['0', '2', '4']], { length: 2 }]);
test('gospodarz wytrzymuje losowe partie i złe wiadomości', () => {
  for (let k = 0; k < 40; k++) {
    const n = 2 + k % 3, g = E.newGame({ time: 60, penalty: k % 2 ? 1 : 3, meld: k % 5 ? 30 : 0 }, Array.from({ length: n }, (_, i) => ({ name: 'G' + i, av: i, kind: i ? 'net' : 'me', gid: 'g' + i })));
    const h = new Host({ g, code: 'ABCDEF', online: false }, () => {}); clearInterval(h.timer); let sent = [];
    const say = (i, m) => h.msg('g' + i, { p: 4, v: g.v, ...m }, x => sent.push(x)); for (let i = 1; i < n; i++) say(i, { t: 'hi' }); h.start();
    for (let t = 0; t < 1500 && g.phase === 'play'; t++) {
      const i = g.turn, p = g.players[i], act = a => i ? say(i, { t: 'act', tn: g.tn, a }) : h.act(g.tn, a, 0);
      if (R(3) === 0) { const o = 1 + R(n - 1), J = junk(g), tn = g.tn; say(o, { t: 'draft', tn, table: J, pos: pick([null, [[0, 0]], 'x']), lv: pick([0, 99, -1, 'x']), q: Date.now() + t }); say(o, { t: 'em', k: pick([-1, 3, 99, 105, 200, 299, 'x', null]) }); say(o, { t: 'act', tn, a: pick([null, { table: J }, { table: J, pos: J, lv: 99 }, { late: true, table: J }, {}]) }); sound(g); if (g.tn !== tn) continue; }
      const m = botMove(g.table, p.hand, p.melded, g.cfg.meld); act(m ? { table: m, pos: R(2) ? m.map(() => [R(9) - 2, R(20) - 3]) : undefined, lv: R(8) } : R(5) ? {} : { late: true }); sound(g);
      if (i) for (const x of sent.splice(0)) if (x.t === 'state') { assert(!JSON.stringify(x.s.players).includes('"hand"') || x.s.phase === 'end'); }
    }
    assert.equal(g.phase, 'end'); assert.equal(g.players.reduce((a, p) => a + p.score, 0) <= 0, true);
  }
});
test('komputer myśli krótko', () => { let top = 0; for (let k = 0; k < 150; k++) { const d = E.shuffle([...Array(106).keys()]); d.splice(d.indexOf(104), 1); d.splice(d.indexOf(105), 1); const h = [104, 105, ...d.slice(0, 10 + R(26))], t = performance.now(); botMove([], h, false, 30); top = Math.max(top, performance.now() - t); } console.log('najdłużej ms', Math.round(top)); assert(top < 3000); });
