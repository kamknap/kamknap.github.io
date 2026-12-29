// Zasady gry. Czysta logika, bez DOM i sieci: używa jej gospodarz, gość i komputer.
export const HUSKY = 104, CAT = 105;
export const isJ = id => id >= 104;
export const col = id => Math.floor(id / 26);            // 0 czarny, 1 czerwony, 2 niebieski, 3 pomarańczowy
export const num = id => Math.floor((id % 26) / 2) + 1;
export const points = id => isJ(id) ? 30 : num(id);
export const DEFAULTS = { players: 2, time: 60, meld: 30, rounds: 1, penalty: 1 };

function rnd(n) {                                        // losowanie bez skrzywienia
  const max = Math.floor(2 ** 32 / n) * n, b = new Uint32Array(1);
  do crypto.getRandomValues(b); while (b[0] >= max);
  return b[0] % n;
}
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Układa płytki w grupę lub ciąg. Jokery same trafiają w wolne miejsca.
export function arrange(ids) {
  const js = ids.filter(isJ), t = ids.filter(x => !isJ(x));
  const run = asRun(t, js, ids), group = asGroup(t, js);
  const best = run && group ? (run.sum > group.sum ? run : group) : run || group;
  if (!best) return { ok: false, kind: null, order: ids.slice(), vals: ids.map(x => isJ(x) ? 0 : num(x)), cols: ids.map(x => isJ(x) ? -1 : col(x)), sum: 0 };
  best.ok = ids.length >= 3;
  return best;
}
function asGroup(t, js) {
  const n = t.length + js.length;
  if (n > 4 || !t.length) return null;
  const v = num(t[0]), cs = t.map(col);
  if (t.some(x => num(x) !== v) || new Set(cs).size !== cs.length) return null;
  const s = t.slice().sort((a, b) => col(a) - col(b));
  const free = [0, 1, 2, 3].filter(c => !cs.includes(c));
  return { kind: 'group', order: [...s, ...js], vals: Array(n).fill(v), cols: [...s.map(col), ...js.map((_, i) => free[i])], sum: v * n };
}
function asRun(t, js, given) {
  const n = t.length + js.length;
  if (n > 13 || !t.length) return null;
  const c = col(t[0]), s = t.slice().sort((a, b) => num(a) - num(b)), vs = s.map(num);
  if (t.some(x => col(x) !== c) || new Set(vs).size !== vs.length) return null;
  let lo = vs[0], hi = vs[vs.length - 1], spare = js.length - (hi - lo + 1 - t.length);
  if (spare < 0) return null;
  while (spare && hi < 13) { hi++; spare--; }
  while (spare && lo > 1) { lo--; spare--; }
  // Jeśli płytki już leżą w dobrej kolejności, joker zostaje na swoim miejscu.
  const all = [...t, ...js], src = given.length === all.length ? given : all, k = src.findIndex(x => !isJ(x)), b = num(src[k]) - k, sum = (lo + hi) * n / 2;
  if (js.length && b > 0 && b + n <= 14 && src.every((x, i) => isJ(x) || num(x) === b + i)) return { kind: 'run', order: src.slice(), vals: src.map((_, i) => b + i), cols: src.map(() => c), sum };
  const order = [], vals = [], q = js.slice();
  for (let v = lo; v <= hi; v++) { const i = vs.indexOf(v); order.push(i < 0 ? q.shift() : s[i]); vals.push(v); }
  return { kind: 'run', order, vals, cols: vals.map(() => c), sum: vals.reduce((a, b) => a + b, 0) };
}

// Układa po dołożeniu. Druga taka sama liczba dzieli ciąg: 1 2 3 4 5 + 3 daje 1 2 3 oraz 3 4 5.
export function tidy(ids) {
  const a = arrange(ids); if (a.kind) return [a.order];
  if (!ids.some(isJ)) {
    const t = ids.slice().sort((x, y) => num(x) - num(y)), dup = t.filter((x, i) => i && num(x) === num(t[i - 1])).map(num);
    if (dup.length) {
      const lo = Math.min(...dup), hi = Math.max(...dup), A = [], B = [], used = new Set();
      for (const x of t) { const n = num(x); if (n < lo || (n <= hi && !used.has(n))) { A.push(x); used.add(n); } else B.push(x); }
      if (A.length > 1 && B.length > 1 && arrange(A).kind === 'run' && arrange(B).kind === 'run') return [A, B];
    }
  }
  for (let k = ids.length - 1; k > 1; k--) {               // z jokerem w środku: dokładamy po jednej do gotowego ciągu
    if (arrange(ids.slice(0, k)).kind !== 'run') continue;
    let parts = [arrange(ids.slice(0, k)).order];
    for (const x of ids.slice(k)) parts = parts && insert(parts, x);
    if (parts) return parts;
  }
  return [ids.slice()];
}
function insert(parts, x) {
  if (isJ(x)) return null;
  for (let i = 0; i < parts.length; i++) { const a = arrange([...parts[i], x]); if (a.kind) return parts.map((p, j) => j === i ? a.order : p); }
  for (let i = 0; i < parts.length; i++) {
    const a = arrange(parts[i]), k = a.kind === 'run' && a.cols[0] === col(x) ? a.vals.indexOf(num(x)) : -1;
    if (k > 0 && k < a.order.length - 1) return [...parts.slice(0, i), [...a.order.slice(0, k), x], a.order.slice(k), ...parts.slice(i + 1)];
  }
  return null;
}
// Po zabraniu płytki ze środka: 1 2 . 4 5 6 rozpada się na dwa kawałki.
export function split(ids) {
  if (arrange(ids).kind || ids.every(isJ)) return ids.length ? [ids.slice()] : [];
  const out = []; let s = [];
  for (const x of ids) { if (s.length && !arrange([...s, x]).kind && ![...s, x].every(isJ)) { out.push(s); s = []; } s.push(x); }
  out.push(s); return out;
}
export const matches = ids => ids.every(isJ) || tidy(ids).every(p => arrange(p).kind);

const key = s => s.slice().sort((a, b) => a - b).join();

// Czy ruch jest dozwolony. err: kod powodu, bad: numery złych układów.
export function check(prev, hand, melded, next, meld) {
  if (!Array.isArray(next) || !next.every(Array.isArray)) return { ok: false, err: 'cheat', played: [], bad: [], sum: 0 };
  const before = prev.flat(), after = next.flat(), H = new Set(hand), B = new Set(before);
  const played = after.filter(x => !B.has(x));
  if (new Set(after).size !== after.length || played.some(x => !H.has(x)) || next.some(s => !s.length)) return { ok: false, err: 'cheat', played, bad: [], sum: 0 };
  if (before.some(x => !after.includes(x))) return { ok: false, err: 'missing', played, bad: [], sum: 0 };
  const bad = next.map((s, i) => arrange(s).ok ? -1 : i).filter(i => i >= 0);
  let sum = 0, foreign = false;
  if (!melded) {
    const old = new Set(prev.map(key));
    for (const s of next) {
      if (old.has(key(s))) continue;
      if (s.some(x => B.has(x))) foreign = true; else sum += arrange(s).ok ? arrange(s).sum : 0;
    }
  }
  const err = foreign ? 'foreign' : bad.length ? 'bad' : !played.length ? 'none' : !melded && sum < meld ? 'meld' : null;
  return { ok: !err, err, played, bad, sum };
}

export function newGame(cfg, players) {
  const g = { cfg: { ...DEFAULTS, ...cfg }, players: players.map(p => ({ ...p, score: 0, hand: [], melded: false })), round: 0, v: 1, tn: 0, starter: rnd(players.length), phase: 'lobby', table: [], pool: [] };
  return g;
}
export function startRound(g) {
  g.pool = shuffle([...Array(106).keys()]);
  g.table = []; g.passes = 0; g.last = null; g.result = null; g.phase = 'play';
  g.round++;
  if (g.round > 1) g.starter = (g.starter + 1) % g.players.length;
  for (const p of g.players) { p.hand = g.pool.splice(0, 14); p.melded = g.cfg.meld === 0; }
  g.turn = g.starter; g.tn++; g.v++;
}
function next(g) { g.turn = (g.turn + 1) % g.players.length; g.tn++; g.v++; }
export function move(g, seat, table) {
  if (g.phase !== 'play' || seat !== g.turn) return { ok: false, err: 'turn' };
  const p = g.players[seat], r = check(g.table, p.hand, p.melded, table, g.cfg.meld);
  if (!r.ok) return r;
  g.table = table.map(s => arrange(s).order);
  p.hand = p.hand.filter(x => !r.played.includes(x));
  p.melded = true; g.passes = 0;
  g.last = { seat, type: 'play', ids: r.played };
  if (!p.hand.length) finish(g, seat); else next(g);
  return r;
}
export function draw(g, seat, n = 1) {
  if (g.phase !== 'play' || seat !== g.turn) return { ok: false, err: 'turn' };
  const got = g.pool.splice(0, n);
  g.players[seat].hand.push(...got);
  g.passes = got.length ? 0 : g.passes + 1;
  g.last = { seat, type: got.length ? 'draw' : 'pass', n: got.length, ids: [] };
  if (g.passes >= g.players.length) finish(g, null); else next(g);
  return { ok: true, got };
}
// Wygrany dostaje sumę strat pozostałych. Przy pustej puli liczy się różnica do najniższego wyniku.
function finish(g, winner) {
  const left = g.players.map(p => p.hand.reduce((a, x) => a + points(x), 0));
  const low = Math.min(...left), blocked = winner === null;
  const winners = blocked ? left.map((v, i) => v === low ? i : -1).filter(i => i >= 0) : [winner];
  const d = left.map(v => -(v - (blocked ? low : 0)));
  const pot = -d.reduce((a, b) => a + b, 0);
  winners.forEach(i => { d[i] = Math.floor(pot / winners.length); });
  g.players.forEach((p, i) => { p.score += d[i]; });
  g.result = { winners, delta: d.map(x => x || 0), left, blocked };
  g.phase = 'end'; g.tn++; g.v++;
}
