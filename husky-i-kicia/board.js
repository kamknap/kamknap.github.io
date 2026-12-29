// Położenie układów na stole. Siatka jest wspólna dla wszystkich telefonów, więc każdy widzi ten sam stół.
import { arrange } from './engine.js';
export const LEVELS = [[20, 5], [24, 6], [28, 7], [32, 8], [36, 9]];   // [kolumny, rzędy]; stół rośnie, gdy brakuje miejsca
const fits = (done, r, c, n, [C, R]) => r >= 0 && r < R && c >= 0 && c + n <= C && !done.some(s => s.r === r && c < s.c + s.t.length + 1 && s.c < c + n + 1);
export function spot(done, want, n, lv) {                 // najbliższe wolne miejsce, z odstępem 1 pola od sąsiada
  for (; lv < LEVELS.length; lv++) {
    const [C, R] = LEVELS[lv]; let best = null, bd = Infinity;
    for (let r = 0; r < R; r++) for (let c = 0; c + n <= C; c++) {
      const d = want ? ((r - want[0]) * 1.4) ** 2 + (c - want[1]) ** 2 : r * C + c;
      if (d < bd && fits(done, r, c, n, LEVELS[lv])) { best = [r, c]; bd = d; }
    }
    if (best) return { at: best, lv };
  }
  return null;
}
// Przenosi położenia ze starego stołu na nowy. Nietknięte układy stoją, zmienione zostają jak najbliżej.
export function carry(old, next, lv, fresh = -1, want = null) {
  const jobs = next.map((ids, i) => {
    const t = arrange(ids).order; let at = null, same = false;
    if (i === fresh) at = want;
    else {
      let top = 0;
      for (const o of old) {
        const n = t.filter(x => o.t.includes(x)).length; if (n <= top) continue; top = n;
        const k = t.findIndex(x => o.t.includes(x)); at = [o.r, o.c + o.t.indexOf(t[k]) - k]; same = n === t.length && n === o.t.length;
      }
    }
    return { i, t, at, rank: same ? 0 : at ? 1 : 2 };
  });
  const done = [];
  for (const j of jobs.slice().sort((a, b) => a.rank - b.rank || a.i - b.i)) {
    const s = spot(done, j.at, j.t.length, lv);
    if (!s) return pack(next);
    lv = s.lv; done.push({ i: j.i, t: j.t, r: s.at[0], c: s.at[1] });
  }
  return { sets: done.sort((a, b) => a.i - b.i).map(({ t, r, c }) => ({ t, r, c })), lv };
}
function pack(next) {                                      // awaryjnie: ciasno, od lewego górnego rogu
  const lv = LEVELS.length - 1, done = [];
  for (const ids of next) { const t = arrange(ids).order, s = spot(done, null, t.length, lv); done.push({ t, r: s ? s.at[0] : 0, c: s ? s.at[1] : 0 }); }
  return { sets: done, lv };
}
export const join = (table, pos) => table.map((t, i) => ({ t, r: pos?.[i]?.[0] ?? 0, c: pos?.[i]?.[1] ?? 0 }));
// Gospodarz nie ufa położeniom z sieci: poprawia te poza stołem lub nachodzące na siebie.
export function settle(table, pos, lv) {
  const ok = Array.isArray(pos) && pos.length === table.length && pos.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger));
  return carry(ok ? table.map((t, i) => ({ t: arrange(t).order, r: pos[i][0], c: pos[i][1] })) : [], table, Number.isInteger(lv) && lv >= 0 && lv < LEVELS.length ? lv : 0);
}
