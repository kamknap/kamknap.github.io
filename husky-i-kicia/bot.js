// Prosty przeciwnik: wykłada układy z ręki, dokłada do stołu i zabiera wolne końcówki.
import { arrange, tidy, split, check, isJ, num, col } from './engine.js';

function setsFrom(hand) {
  const js = hand.filter(isJ), t = hand.filter(x => !isJ(x)), out = [];
  const by = {}; for (const x of t) by[col(x) + '-' + num(x)] ??= x;
  for (let v = 1; v <= 13; v++) {
    const g = [0, 1, 2, 3].map(c => by[c + '-' + v]).filter(x => x !== undefined);
    for (let m = 1; m < 16; m++) {
      const s = g.filter((_, i) => m >> i & 1);
      if (s.length >= 3 || (s.length === 2 && js.length)) out.push(s.length < 3 ? [...s, js[0]] : s);
    }
  }
  for (let c = 0; c < 4; c++) for (let a = 1; a <= 11; a++) {
    const s = []; let used = 0;
    for (let v = a; v <= 13; v++) {
      const x = by[c + '-' + v];
      if (x !== undefined) s.push(x); else if (used < js.length && s.length) s.push(js[used++]); else break;
      if (s.length >= 3) out.push(s.slice());
    }
  }
  const seen = new Set();
  return out.filter(s => { const k = s.slice().sort((a, b) => a - b).join(); return arrange(s).ok && !seen.has(k) && seen.add(k); });
}
function best(hand, score) {
  let top = { s: 0, sets: [] }, steps = 0;
  (function go(h, sets, s) {
    if (s > top.s) top = { s, sets };
    if (++steps > 3000) return;
    for (const x of setsFrom(h)) go(h.filter(t => !x.includes(t)), [...sets, x], s + score(x));
  })(hand, [], 0);
  return top.sets;
}
export function botMove(table, hand, melded, meld) {
  let h = hand.slice(), T = table.map(s => s.slice());
  const take = ids => { h = h.filter(x => !ids.includes(x)); };
  if (!melded) {
    for (const s of best(h, s => arrange(s).sum)) { T.push(s); take(s); }
    return check(table, hand, false, T, meld).ok ? T : null;
  }
  for (const s of best(h, s => s.length - 1.5 * s.filter(isJ).length)) { T.push(s); take(s); }
  for (let again = true; again;) {
    again = false;
    for (const x of h.slice()) {                                  // dokładanie pojedynczych płytek
      if (isJ(x) && h.length > 1) continue;
      for (let i = 0; i < T.length; i++) {
        const parts = tidy([...T[i], x]);
        if (parts.every(p => arrange(p).ok)) { T.splice(i, 1, ...parts); take([x]); again = true; break; }
      }
    }
    const pairs = [];
    const plain = h.filter(x => !isJ(x));
    plain.forEach((a, i) => plain.slice(i + 1).forEach(b => { if (arrange([a, b]).kind || (col(a) === col(b) && Math.abs(num(a) - num(b)) === 2)) pairs.push([a, b]); }));
    out: for (const p of pairs) for (let i = 0; i < T.length; i++) {
      if (T[i].length < 4 || T[i].some(isJ)) continue;
      for (const x of T[i]) {
        const rest = split(T[i].filter(y => y !== x));
        if (rest.every(r => arrange(r).ok) && arrange([...p, x]).ok) { T.splice(i, 1, ...rest, [...p, x]); take(p); again = true; break out; }
      }
    }
  }
  return check(table, hand, true, T, meld).ok ? T : null;
}
