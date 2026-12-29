// Położenie układów na stole. Siatka jest wspólna dla wszystkich telefonów, więc każdy widzi ten sam stół.
import { arrange } from './engine.js';
export const LEVELS = [[13, 3], [17, 4], [21, 5], [25, 6], [29, 7], [33, 8]];   // [kolumny, rzędy]: im więcej płytek, tym większy stół i mniejsze klocki
const FULL = .6, TOP = LEVELS.length - 1;
const fits = (done, r, c, n) => !done.some(s => s.r === r && c < s.c + s.t.length + 1 && s.c < c + n + 1);
export function spot(done, want, n, lv) {                 // najbliższe wolne miejsce, z odstępem 1 pola od sąsiada
  const [C, R] = LEVELS[lv]; let best = null, bd = Infinity;
  for (let r = 0; r < R; r++) for (let c = 0; c + n <= C; c++) {
    const d = want ? ((r - want[0]) * 1.4) ** 2 + (c - want[1]) ** 2 : r * C + c;
    if (d < bd && fits(done, r, c, n)) { best = [r, c]; bd = d; }
  }
  return best;
}
const shift = (p, lv) => p && [p[0] + (lv % 2 ? 0 : 1), p[1] + 2];          // większy stół dostaje brzeg z każdej strony
// Przenosi położenia na nowy stół. Nowy układ dostaje swoje miejsce, a te, które tam leżały, odsuwają się obok.
// home[i] mówi, z którego starego układu pochodzi układ i. Bez tego zgadujemy po wspólnych płytkach.
export function carry(old, next, lv, fresh = -1, want = null, home = []) {
  let jobs = next.map((ids, i) => {
    const t = arrange(ids).order; let at = null, same = false;
    if (i === fresh) at = want;
    else {
      let top = 0; const h = old[home[i]], from = h && t.some(x => h.t.includes(x)) ? [h] : old;
      for (const o of from) {
        const n = t.filter(x => o.t.includes(x)).length; if (n <= top) continue; top = n;
        const k = t.findIndex(x => o.t.includes(x)); at = [o.r, o.c + o.t.indexOf(t[k]) - k]; same = n === t.length && n === o.t.length;
      }
    }
    return { i, t, at, rank: i === fresh ? 0 : same ? 2 : at ? 1 : 3 };
  }).sort((a, b) => a.rank - b.rank || a.i - b.i);
  const apart = () => {                                    // części rozdzielonego ciągu stają obok siebie w tym samym rzędzie
    for (const h of new Set(home)) {
      const g = jobs.filter(j => j.i !== fresh && home[j.i] === h && j.at).sort((a, b) => a.at[1] - b.at[1] || a.i - b.i), C = LEVELS[lv][0]; if (g.length < 2) continue;
      const c = g.map(j => j.at[1]); let moved = false; for (let k = 1; k < g.length; k++) { const m = c[k - 1] + g[k - 1].t.length + 1; if (c[k] < m) { c[k] = m; moved = true; } }
      if (!moved) continue; const over = Math.max(0, c[c.length - 1] + g[g.length - 1].t.length - C); if (over > c[0]) continue;
      g.forEach((j, k) => { j.at = [j.at[0], c[k] - over]; });
    }
  };
  apart();
  const need = next.reduce((a, s) => a + s.length + 1, 0), size = a => a.reduce((n, s) => n + s.length, 0), same = size(next) <= size(old.map(s => s.t));   // samo przekładanie nie zmienia wielkości stołu, póki się mieści
  for (;;) {
    const [C, R] = LEVELS[lv], done = [];
    if (same || need <= C * R * FULL || lv === TOP) for (const j of jobs) { const p = spot(done, j.at, j.t.length, lv); if (!p) break; done.push({ i: j.i, t: j.t, r: p[0], c: p[1] }); }
    if (done.length === jobs.length) return { sets: done.sort((a, b) => a.i - b.i).map(({ t, r, c }) => ({ t, r, c })), lv };
    if (lv === TOP) return pack(next);
    lv++; jobs = jobs.map(j => ({ ...j, at: shift(j.at, lv) })); apart();
  }
}
function pack(next) {                                      // awaryjnie: ciasno, od lewego górnego rogu
  const done = [];
  for (const ids of next) { const t = arrange(ids).order, s = spot(done, null, t.length, TOP); done.push({ t, r: s ? s[0] : 0, c: s ? s[1] : 0 }); }
  return { sets: done, lv: TOP };
}
// Sprzątanie: ciągi według koloru, potem grupy według liczb.
export function clean(sets) {
  const k = s => { const a = arrange(s); return (a.kind === 'run' ? 0 : a.kind ? 1000 : 2000) + (a.kind === 'run' ? a.cols[0] * 100 : 0) + (a.vals[0] || 0); };
  return carry([], sets.slice().sort((a, b) => k(a) - k(b)), 0);
}
export const join = (table, pos) => table.map((t, i) => ({ t, r: pos?.[i]?.[0] ?? 0, c: pos?.[i]?.[1] ?? 0 }));
// Gospodarz nie ufa położeniom z sieci: poprawia te poza stołem lub nachodzące na siebie.
export function settle(table, pos, lv) {
  const ok = Array.isArray(pos) && pos.length === table.length && pos.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger));
  return carry(ok ? table.map((t, i) => ({ t: arrange(t).order, r: pos[i][0], c: pos[i][1] })) : [], table, Number.isInteger(lv) && lv >= 0 && lv < LEVELS.length ? lv : 0);
}
