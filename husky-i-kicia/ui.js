import * as E from './engine.js'; import { face, flyingRat, MOODS, lines, moodSound, SAY, RAT, AV, AVN, SIGN, SIGNN, husky, cat } from './art.js'; import * as sfx from './sfx.js';
import { Host, Guest } from './game.js'; import { rid, Direct } from './net.js'; import { LEVELS, carry, clean, join as onGrid } from './board.js';

const $ = (q, r = document) => r.querySelector(q), app = $('#app'), stage = $('#stage'), modal = $('#modal');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage['hk_' + k]) ?? d } catch { return d } };
const store = (k, v) => { try { v === null ? localStorage.removeItem('hk_' + k) : localStorage['hk_' + k] = JSON.stringify(v) } catch {} };
const me = load('me', { name: '', av: 0 }), pref = load('pref', { sound: true });
const cfg0 = load('cfg', { ...E.DEFAULTS });
let ses = null, V = null, U = null, drag = null, stale = false, stream = null, lock = null, link = null;

// --- drobiazgi ---
let tt; function toast(t, ms = 2600) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }
const snd = n => pref.sound && n && sfx.play(n);
addEventListener('pointerdown', () => sfx.wake(), { capture: true });
function buzz(p) { try { navigator.vibrate?.(p); } catch {} }
const pl = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const tiles = n => `${n} ${pl(n, 'płytka', 'płytki', 'płytek')}`;
const standalone = () => matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function awake(on) { try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } else if (!on) { lock?.release(); lock = null; } } catch { lock = null; } }
// Gra jest pozioma. Gdy telefon ma blokadę obrotu, obracamy sam obraz, a dotyk przeliczamy.
let rot = false, land = false;
function orient() {
  const game = !!$('.game') && !$('#qrstep'), W = innerWidth, H = innerHeight; rot = game && pref.view !== 'free' && H > W; land = game && (rot || W > H);
  stage.className = (rot ? 'rot ' : '') + (land ? 'land' : '') + (game && stage.classList.contains('my') ? ' my' : '') + (land && Math.max(W, H) < 700 ? ' tiny' : ''); stage.style.cssText = rot ? `width:${H}px;height:${W}px;left:${W}px` : '';
}
function lockLand(on) { try { on && pref.view !== 'free' ? screen.orientation.lock('landscape').catch(() => {}) : screen.orientation.unlock(); } catch {} }
const toStage = (x, y) => rot ? [y, innerWidth - x] : [x, y], toView = (x, y) => rot ? [innerWidth - y, x] : [x, y];
const srect = el => { const r = el.getBoundingClientRect(); return rot ? { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width } : { x: r.left, y: r.top, w: r.width, h: r.height }; };
function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => $('.game') && lockLand(true)).catch(() => toast('Ta przeglądarka nie pozwala na pełny ekran. Dodaj grę do ekranu głównego.')); }
function tile(id, o = {}) {
  if (E.isJ(id)) return `<button class="tile jo ${o.k || ''}" data-id="${id}" aria-label="Joker ${id === E.HUSKY ? 'husky' : 'kot'}${o.val ? ' jako ' + o.val : ''}">${id === E.HUSKY ? husky() : cat()}${o.val ? `<b class="c${o.c}">${o.val}</b>` : ''}</button>`;
  return `<button class="tile c${E.col(id)} ${o.k || ''}" data-id="${id}" aria-label="${E.num(id)} ${SIGNN[E.col(id)]}">${E.num(id)}${SIGN[E.col(id)]}</button>`;
}
const T = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k;
function page(html, back) { stopCam(); queueMicrotask(orient); app.innerHTML = `<div class="page">${back ? `<div class="top"><button class="back" data-a="${back[0]}" aria-label="Wróć">‹</button><h2>${back[1]}</h2></div>` : ''}${html}</div>`; }
function show(html, cls = '') { modal.innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; orient(); }
const hide = () => { modal.hidden = true; modal.innerHTML = ''; orient(); };

// --- ekrany ---
function home() {
  leaveQuiet(); U = null; const sv = load('save', null), gs = load('guest', null);
  queueMicrotask(orient); app.innerHTML = `<div class="page home"><div class="hero"><div class="locket"><div class="oval">${husky()}</div><i></i><div class="oval">${cat()}</div></div><h1>Husky <span>&amp;</span> Kicia</h1></div>
  <div class="stack">${sv ? `<button class="btn main" data-a="resume">Wróć do przerwanej gry</button>` : gs ? `<button class="btn main" data-a="rejoin">Wróć do gry ${esc(gs.code)}</button>` : ''}
  <button class="btn ${sv || gs ? '' : 'main'}" data-a="create">Stwórz grę</button><button class="btn" data-a="join">Dołącz do gry</button>
  <div style="display:flex;gap:10px"><button class="btn link" data-a="help">Zasady</button><button class="btn link" data-a="install">${standalone() ? 'Gra w samolocie' : 'Pełny ekran i samolot'}</button></div></div></div>`;
}
const chips = (n, opts, v) => `<div class="chips">${opts.map(([x, l]) => `<label><input type="radio" name="${n}" value="${x}" ${x === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const who = () => `<div><label class="lab" for="nm">Twoje imię</label><input class="inp" id="nm" name="name" maxlength="14" autocomplete="off" value="${esc(me.name)}" placeholder="Np. Kamil"></div><fieldset><legend>Twój zwierzak</legend><div class="chips">${AV.map((a, i) => `<label><input type="radio" name="av" value="${i}" aria-label="${AVN[i]}" ${i === me.av ? 'checked' : ''}><span style="padding:0 8px">${a}</span></label>`).join('')}</div></fieldset>`;
function create() {
  const c = cfg0, mode = load('mode', 'online');
  page(`<form id="f" class="stack" style="gap:20px"><fieldset><legend>Jak gracie?</legend>${chips('mode', [['online', 'Przez internet'], ['direct', 'Bez internetu'], ['local', 'Jeden telefon'], ['bots', 'Z komputerem']], mode)}<p class="dim" id="mh" style="margin-top:8px"></p></fieldset>
  <fieldset><legend>Liczba graczy</legend>${chips('players', [[2, 2], [3, 3], [4, 4]], c.players)}</fieldset><div id="who" class="stack" style="gap:20px">${who()}</div><div id="names" class="stack"></div>
  <fieldset><legend>Czas na ruch</legend>${chips('time', [[30, '30 s'], [45, '45 s'], [60, '1 min'], [90, '1,5 min'], [120, '2 min'], [180, '3 min'], [0, 'Bez limitu']], c.time)}</fieldset>
  <fieldset><legend>Rundy</legend>${chips('rounds', [[1, 1], [3, 3], [5, 5]], c.rounds)}</fieldset>
  <fieldset><legend>Pierwsze wyłożenie</legend>${chips('meld', [[30, '30 punktów'], [0, 'Bez progu']], c.meld)}</fieldset>
  <fieldset><legend>Gdy skończy się czas</legend>${chips('penalty', [[1, 'Dobierasz 1 płytkę'], [3, 'Dobierasz 3 płytki']], c.penalty)}</fieldset>
  <button class="btn main">Stwórz grę</button></form>`, ['home', 'Nowa gra']);
  const f = $('#f'), sync = () => {
    const m = f.mode.value, n = +f.players.value, L = m === 'local';
    $('#mh').textContent = { online: 'Każdy na swoim telefonie. Wyślesz drugiej osobie link albo kod.', direct: 'Dwa telefony w jednej sieci Wi-Fi albo na hotspocie, bez internetu. Połączycie się kodami QR.', local: 'Podajecie sobie telefon. Działa wszędzie, także w samolocie.', bots: 'Trening bez internetu.' }[m];
    $('#who').hidden = L; const old = [...f.querySelectorAll('[name=pn]')].map(x => x.value);
    $('#names').innerHTML = L ? '<span class="lab" style="margin:0">Imiona graczy</span>' + [...Array(n)].map((_, i) => `<input class="inp" name="pn" maxlength="14" aria-label="Gracz ${i + 1}" placeholder="Gracz ${i + 1}" value="${esc(old[i] ?? (i ? '' : me.name))}">`).join('') : '';
  }; f.onchange = e => e.target.type === 'radio' && sync(); sync();
  f.onsubmit = e => {
    e.preventDefault(); const m = f.mode.value; saveMe(f); store('mode', m);
    for (const k of ['players', 'time', 'rounds', 'meld', 'penalty']) cfg0[k] = +f[k].value; store('cfg', cfg0);
    const names = [...f.querySelectorAll('[name=pn]')].map((x, i) => x.value.trim() || 'Gracz ' + (i + 1));
    store('guest', null); host(Host.create({ ...cfg0 }, m, { name: me.name || 'Gospodarz', av: me.av }, names));
    if (m === 'local' || m === 'bots') ses.start();
  };
}
const saveMe = f => { me.name = f.name.value.trim(); me.av = +f.av.value; store('me', me); };
function join(code = '') {
  page(`<form id="f" class="stack" style="gap:20px">${who()}<div><label class="lab" for="cd">Kod gry</label><input class="inp code" id="cd" name="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}" placeholder="KOD"></div><button class="btn main">Dołącz przez internet</button><button type="button" class="btn line" data-a="scanjoin">Połącz kodem QR bez internetu</button></form>`, ['home', 'Dołącz do gry']);
  const f = $('#f'); f.onsubmit = e => {
    e.preventDefault(); saveMe(f); const c = f.code.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 6) return toast('Kod gry ma 6 znaków.'); guest({ code: c, gid: gidFor(c) });
  };
}
const gidFor = c => { const g = load('guest', null); return g?.code === c ? g.gid : 'g' + rid(15); };
function lobby() {
  const g = V, free = g.cfg.players - g.players.length, T0 = g.cfg.time ? (g.cfg.time < 60 ? g.cfg.time + ' s' : String(g.cfg.time / 60).replace('.', ',') + ' min') + ' na ruch' : 'bez limitu czasu';
  const seats = g.players.map((p, i) => `<div class="seat" ${p.off ? 'style="opacity:.5"' : ''}>${AV[p.av]}<span>${esc(p.name)}${p.off ? ' (rozłączony)' : ''}</span>${g.host && i ? `<button data-a="kick" data-i="${i}">Usuń</button>` : ''}</div>`).join('') + (free > 0 ? `<div class="seat free"><span>${free} ${pl(free, 'wolne miejsce', 'wolne miejsca', 'wolnych miejsc')}</span>${g.host ? '<button data-a="addbot">Dodaj komputer</button>' : ''}</div>` : '');
  page(`${g.host ? (g.online ? `<div class="stack card"><p style="text-align:center">Kod gry</p><p class="big">${g.code}</p><button class="btn ${free ? 'main' : ''}" data-a="share">Wyślij link</button><button class="btn link" data-a="roomqr">Pokaż kod QR z linkiem</button><p class="dim" style="text-align:center;font-size:15px">${g.up ? 'Połączono. Czekam na graczy.' : 'Łączę z internetem…'}</p></div>` : `<button class="btn ${free ? 'main' : ''}" data-a="pair">Dodaj telefon kodem QR</button><p class="dim">Oba telefony muszą być w tej samej sieci Wi-Fi lub na hotspocie jednego z nich. Internet nie jest potrzebny.</p>`) : ''}
  <div class="stack">${seats}</div><p class="dim">${T0}, ${g.cfg.rounds} ${pl(g.cfg.rounds, 'runda', 'rundy', 'rund')}, ${g.cfg.meld ? 'pierwsze wyłożenie od 30 punktów' : 'bez progu na start'}.</p><div class="grow"></div>
  ${g.host ? `<button class="btn ${free ? '' : 'main'}" data-a="start" ${g.players.length < 2 ? 'disabled' : ''}>Zacznij grę</button>${g.online ? '<button class="btn link" data-a="pair">Dodaj telefon bez internetu</button>' : ''}` : `<p style="text-align:center">${g.lost ? 'Szukam gospodarza…' : 'Czekamy, aż gospodarz zacznie grę.'}</p>`}`, ['leave', 'Poczekalnia']);
}

// --- sesje ---
function leaveQuiet() { stopCam(); if (ses) { ses.close(); ses = null; } V = null; hide(); awake(false); lockLand(false); app.style.filter = ''; document.querySelectorAll('.bubble,.rat').forEach(b => b.remove()); delete modal.dataset.k; }
function host(o) {
  leaveQuiet(); ses = new Host(o, update); ses.onemote = bubble; awake(true); update();
}
function guest(o) {
  leaveQuiet(); awake(true); if (!o.direct) store('guest', { code: o.code, gid: o.gid });
  page(`<div class="grow"></div><div class="stack" style="text-align:center;justify-items:center"><div style="width:120px">${cat()}</div><h2>Szukam gry ${o.direct ? '' : esc(o.code)}</h2><p class="dim" id="wait">Gospodarz musi mieć grę otwartą na ekranie.</p></div><div class="grow"></div>`, ['leave', 'Łączenie']);
  ses = new Guest({ ...o, me: { name: me.name || 'Gość', av: me.av } }, update, why => {
    ses.close = () => {}; clearInterval(ses.timer); ses.room?.close(); ses.direct?.close(); ses = null; if (why !== 'ver') store('guest', null); home();   // po aktualizacji można wrócić do tej samej gry
    show(`<h2>Nie jesteś w grze</h2><p>${{ full: 'W tej grze nie ma już wolnych miejsc.', started: 'Ta gra już trwa. Poproś o nową.', kick: 'Gospodarz usunął Cię z gry.', closed: 'Gospodarz zakończył grę.', ver: 'Macie różne wersje gry. Zamknijcie ją i otwórzcie ponownie przy włączonym internecie na obu telefonach.' }[why] || 'Tej gry już nie ma.'}</p><button class="btn main" data-a="hide">Zamknij</button>`);
  });
  ses.onemote = bubble;
  setTimeout(() => { const w = $('#wait'); if (w && ses && !V) w.textContent = 'Nadal nie widać gry. Sprawdź kod, internet na obu telefonach i czy gospodarz ma otwartą poczekalnię.'; }, 12000);
}
function update() {
  if (!ses) return; const v = ses.view(); if (!v) return; const was = V; V = v;
  if (v.host) { const sv = ses.save(); store('save', (v.phase === 'lobby' && !v.online) || (v.phase === 'end' && v.round >= v.cfg.rounds) ? null : sv); }
  if (v.phase === 'lobby') { if ($('#qrstep')) return; return lobby(); }
  if (!U || U.tn !== v.tn || U.seat !== v.seat) newTurn(was);
  if (drag) { stale = true; return; }
  if (stream || $('#qrstep')) return;
  const drew = was && was.tn !== v.tn && v.phase === 'play' && v.last?.type === 'draw' ? v.last.seat : -1;
  render(); overlay(); if (drew >= 0) { snd('dobiera'); if (drew !== v.seat) flyBack(drew); } else if (was && was.tn !== v.tn && v.last?.type === 'play' && v.last.seat !== v.seat) snd('stuk');
}
function newTurn(was) {
  const v = V, had = U && U.seat === v.seat && U.id === v.id;
  if (drag) { drag.end(); drag = null; }
  const seen = had ? new Set(U.hand) : null, fresh = seen ? v.hand.filter(x => !seen.has(x)) : [];
  U = { tn: v.tn, seat: v.seat, id: v.id, hand: v.hand.slice(), D: onGrid(v.table, v.pos), lv: v.lv || 0, hist: [], sel: new Set(), fresh: fresh.length ? new Set(fresh) : had && was?.turn !== v.seat ? U.fresh : new Set(), deal: !had && v.phase === 'play' && !v.table.length && v.players[v.seat].n >= 14, snap: null, sent: false, closed: false };
  if (!was || was.phase !== 'play') lockLand(true);
  if (v.pass && v.phase === 'play' && (!was || was.seat !== v.seat || was.phase !== 'play')) { U.curtain = true; ses.hold = true; }
  if (mine() && !U.curtain) announce();
  if (v.phase === 'end') { v.pass || v.result.winners.includes(v.seat) ? snd('wygrana') : snd('przegrana'); }
}
const mine = () => V && V.phase === 'play' && V.turn === V.seat && !V.paused && !V.lost;
const own = id => V.hand.includes(id), tbl = D => D.map(s => s.t), psn = D => D.map(s => [s.r, s.c]);
const state = () => E.check(V.table, V.hand, V.players[V.seat].melded, tbl(U.D), V.cfg.meld);

// Ręka to rzędy miejsc jak na prawdziwej podstawce: płytka leży tam, gdzie ją położysz, także z przerwą.
let racks = load('racks', {});
const rackKey = () => `${V.id}:${V.seat}`;
const order = mode => { const j = x => E.isJ(x) ? 1000 + x : 0; return V.hand.slice().sort((a, b) => mode === 'run' ? (j(a) || a) - (j(b) || b) : (j(a) || E.num(a) * 10 + E.col(a)) - (j(b) || E.num(b) * 10 + E.col(b))); };
function fill(list, rows) { const cols = Math.max(rows === 2 ? 10 : 7, Math.ceil((list.length + 4) / rows)), a = Array(rows * cols).fill(null); list.forEach((x, i) => a[i] = x); return { rows, cols, a }; }
// Po ułożeniu gotowe układy (3 i więcej) dostają kratkę przerwy z obu stron i nie łamią się między rzędami.
function groups(mode) {
  const list = order(mode), used = new Set(), at = new Map();
  for (const a of list) {
    if (used.has(a) || E.isJ(a)) continue; const m = [a];
    for (const x of list) if (!E.isJ(x) && !used.has(x) && (mode === 'run' ? E.col(x) === E.col(a) && E.num(x) === E.num(m[m.length - 1]) + 1 : E.num(x) === E.num(a) && !m.some(y => E.col(y) === E.col(x)))) m.push(x);
    if (m.length > 2) { m.forEach(x => used.add(x)); at.set(a, m); }
  }
  const out = []; let loose = null;
  for (const x of list) { if (at.has(x)) { out.push(at.get(x)); loose = null; } else if (!used.has(x)) { if (!loose) out.push(loose = []); loose.push(x); loose.loose = true; } }
  return out;
}
function sorted(mode, rows) {
  const G = groups(mode), base = fill(order(mode), rows);
  for (let cols = base.cols; cols <= base.cols + 4; cols++) {
    const a = Array(rows * cols).fill(null); let i = 0, ok = true;
    for (const g of G) {
      if (i % cols) i++;                                  // przerwa, a na początku rzędu niepotrzebna
      if (!g.loose && g.length <= cols && i % cols + g.length > cols) i += cols - i % cols;
      for (const x of g) a[i++] = x;
      if (i > a.length) { ok = false; break; }
    }
    if (ok && a.includes(null)) return { rows, cols, a, mode };
  }
  return { ...base, mode };
}
function rack() {
  const k = rackKey(), n = V.hand.length, rows = !land || (n > 18 && stage.classList.contains('tiny')) ? 3 : 2; let R = racks[k];
  if (!R) R = sorted('run', rows);
  else if (R.mode && (R.rows !== rows || V.hand.some(x => !R.a.includes(x)))) R = sorted(R.mode, rows);   // ręka ułożona przyciskiem układa się sama po dobraniu
  else if (R.rows !== rows) R = fill([...R.a.filter(x => own(x)), ...V.hand.filter(x => !R.a.includes(x))], rows);
  R.a = R.a.map(x => x !== null && own(x) ? x : null);
  const miss = V.hand.filter(x => !R.a.includes(x));
  while (R.a.filter(x => x === null).length < miss.length + 1) {          // za ciasno: dokładamy kolumnę
    const a = []; for (let r = 0; r < rows; r++) a.push(...R.a.slice(r * R.cols, (r + 1) * R.cols), null); R.cols++; R.a = a;
  }
  for (const x of miss) { let i = R.a.length; while (i && R.a[i - 1] === null) i--; if (i >= R.a.length) i = R.a.indexOf(null); R.a[i] = x; }
  if (!racks[k] || miss.length || racks[k] !== R) keep(R); return R;
}
function keep(R) { const k = rackKey(), g = V.id + ':'; racks = Object.fromEntries(Object.entries(racks).filter(([x]) => x.startsWith(g))); racks[k] = R; store('racks', racks); }
function shelve(ids, at) {                                // kładzie płytki od miejsca at, zajęte rozsuwa na boki
  const R = rack(), a = R.a.map(x => ids.includes(x) ? null : x);
  ids.forEach((id, i) => {
    const k = Math.min(at + i, a.length - 1);
    if (a[k] !== null) { let e = a.indexOf(null, k); if (e >= 0) { for (; e > k; e--) a[e] = a[e - 1]; } else { e = a.lastIndexOf(null, k); for (; e < k; e++) a[e] = a[e + 1]; } }
    a[k] = id;
  });
  keep({ ...R, a, mode: null });
}

const icon = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = { undo: icon('M9 5L4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3'), all: icon('M7 5L2 10l5 5M13 5l-5 5 5 5M8 10h8a5.500 5.500 0 0 1 0 11h-4'), menu: icon('M4 7h16M4 12h16M4 17h16') };

// --- stół ---
function render() {
  const before = $('.game') ? shots() : null, v = V, my = mine(), changed = U.hist.length > 0, src = my || changed ? { D: U.D, lv: U.lv } : v.draft ? { D: onGrid(v.draft.table, v.draft.pos), lv: v.draft.lv } : { D: onGrid(v.table, v.pos), lv: v.lv || 0 };
  const D = src.D, st = my ? state() : null, base = new Set(v.table.flat()), on = new Set(tbl(U.D).flat());
  const lastIds = new Set(v.last?.type === 'play' ? v.last.ids : []), old = $('.table'), sc = old && [old.scrollLeft, old.scrollTop];
  if (!$('.game')) { app.innerHTML = '<div class="game"></div>'; orient(); }
  const R = rack(), left = v.hand.filter(x => !on.has(x)).length, [C, Rw] = LEVELS[src.lv];
  const count = (p, i) => i === v.seat ? left : i === v.turn && v.draft ? p.n - v.draft.table.flat().filter(x => !base.has(x)).length : p.n;   // na żywo, także przed zatwierdzeniem
  app.innerHTML = `<div class="game"><div class="players n${v.players.length}">${v.players.map((p, i) => `<div class="pl ${i === v.turn && v.phase === 'play' ? 'on' : ''} ${p.off ? 'off' : ''}" aria-label="${esc(p.name)}: ${tiles(count(p, i))}">${AV[p.av]}<span class="nm">${esc(p.name)}</span><b>${p.off ? '–' : count(p, i)}</b></div>`).join('')}</div>
  <div class="table">${D.length ? '' : `<p class="empty">${my ? 'Przeciągnij płytki z ręki w dowolne miejsce stołu' : 'Stół jest pusty. Czekamy na pierwszy ruch.'}</p>`}<div class="board" data-c="${C}" data-r="${Rw}" style="--cc:${C};--rr:${Rw}">${D.map((s, i) => { const a = E.arrange(s.t); return `<div class="set ${a.ok ? '' : 'bad'}" data-set="${i}" style="--x:${s.c};--y:${s.r}">${a.order.map((x, k) => tile(x, { val: a.kind && s.t.length > 1 ? a.vals[k] : 0, c: a.cols[k], k: (U.sel.has(x) ? 'sel ' : '') + (!base.has(x) ? 'mine' : lastIds.has(x) && !changed ? (v.last.seat === v.seat ? 'new soft' : 'new') : '') })).join('')}</div>`; }).join('')}<div class="spot" hidden></div></div></div>
  <div class="info"><div class="bar"><i id="bar"></i></div><p>${status(st, left)}</p><span class="pool">Pula ${v.pool}</span><span class="sec" id="sec"></span></div>
  <div class="rackwrap"><div class="rack" style="--cols:${R.cols};--rows:${R.rows}">${R.a.map((x, i) => `<div class="slot" data-slot="${i}">${x === null || on.has(x) ? '' : tile(x, { k: (U.sel.has(x) ? 'sel ' : '') + (U.fresh.has(x) ? 'new' : '') })}</div>`).join('')}</div></div>
  <div class="acts"><button class="btn" data-a="sort" data-m="run" aria-label="Ułóż rękę w ciągi">789</button><button class="btn" data-a="sort" data-m="group" aria-label="Ułóż rękę w grupy">777</button><button class="btn" data-a="undo" aria-label="Cofnij" ${my && changed && !U.sent ? '' : 'disabled'}>${ICON.undo}</button><button class="btn" data-a="undoall" aria-label="Cofnij wszystko" ${my && changed && !U.sent ? '' : 'disabled'}>${ICON.all}</button><button class="btn" data-a="menu" aria-label="Menu">${ICON.menu}</button>${v.pass ? '' : '<button class="btn emo" data-a="emotes" aria-label="Wyślij reakcję">' + face(v.players[v.seat].av, 'smiech') + '</button>'}<button class="btn main" data-a="end" ${my && !U.sent ? '' : 'disabled'}>${!my ? 'Zaczekaj' : st.played.length || (st.err && st.err !== 'none') ? 'Zatwierdź' : v.pool ? 'Dobierz' : 'Pasuj'}</button></div></div>`;
  stage.classList.toggle('my', !!my && !U.curtain); fit(); if (sc) $('.table').scrollTo(...sc); clock(); if (!U.curtain) glide(before || new Map());
}
function status(st, hand) {
  const v = V, p = v.players[v.turn], L = v.last, name = esc(p?.name);
  if (v.phase === 'end') return 'Koniec rundy.';
  if (v.lost) return 'Brak połączenia z gospodarzem. Łączę ponownie…';
  if (v.paused === 'net') return `${esc(v.players.find(p => p.off)?.name || 'Gracz')} nie ma połączenia. Czas stoi, gra poczeka.`;
  if (v.paused) return 'Gra wstrzymana.';
  if (U.sent) return 'Wysyłam ruch…';
  if (!mine()) return `Ruch: ${name}. ` + (L && L.seat === v.seat ? (L.late && L.n ? `Czas minął, dobierasz ${tiles(L.n).replace('płytka', 'płytkę')}.` : L.type === 'draw' ? 'Dobrana płytka świeci na różowo.' : '') : '');
  if (st.err === 'foreign') return 'Najpierw wyłóż własne układy za 30 punktów. Cudze ruszysz w następnym ruchu.';
  if (st.err === 'bad') return v.players[v.seat].melded ? 'Popraw układy w czerwonej ramce.' : `Wyłożone ${st.sum} z ${v.cfg.meld} punktów. Popraw czerwone układy.`;
  if (st.err === 'meld') return `Wyłożone ${st.sum} z ${v.cfg.meld} punktów.`;
  if (st.err === 'none' && U.hist.length) return 'Dołóż płytkę z ręki albo dobierz z puli.';
  if (st.ok) return hand ? 'Układ jest poprawny.' : 'Ostatnia płytka na stole. Wygrywasz!';
  const o = L && v.players[L.seat];
  const what = L && L.seat !== v.seat ? (L.type === 'play' ? `${esc(o.name)} wykłada ${tiles(L.ids.length).replace('płytka', 'płytkę')}. ` : L.type === 'draw' ? `${esc(o.name)} dobiera. ` : `${esc(o.name)} pasuje. `) : '';
  return what + (v.players[v.seat].melded ? 'Twój ruch.' : `Twój ruch. Na start potrzebujesz ${v.cfg.meld} punktów.`);
}
function fit() {
  const t = $('.table'), r = $('.rackwrap'), b = $('.board'), k = $('.rack'); if (!t) return;
  const cs = getComputedStyle(r), w = r.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), cols = +k.style.getPropertyValue('--cols');
  k.style.setProperty('--r', Math.max(18, Math.min(land ? 38 : 48, Math.floor(w / cols * 10) / 10 - 3)) + 'px');
  const C = +b.dataset.c, R = +b.dataset.r, s = Math.min((t.clientWidth - 8) / C, (t.clientHeight - 6) / (R * RATIO)); b.style.setProperty('--tt', (land ? s : Math.max(s, 31)) + 'px');
}
const RATIO = 1.36;                                       // wysokość pola do szerokości
function overlay() {
  const v = V, m = modal.dataset.k;
  if (v.phase === 'end' && !U.closed) { if (m !== 'end' + v.v + v.lost) { results(); modal.dataset.k = 'end' + v.v + v.lost; } return; }
  if (U.curtain) { const p = v.players[v.seat]; show(`<div class="pet">${AV[p.av]}</div><h2>Teraz gra ${esc(p.name)}</h2><p>Podaj telefon. Nikt inny nie powinien widzieć płytek.</p><button class="btn main" data-a="curtain">Pokaż moje płytki</button>`, 'curtain'); app.style.filter = 'blur(22px)'; modal.dataset.k = 'cur'; return; }
  if (v.paused === 'host') { if (m !== 'pause') { show(`<h2>Pauza</h2><p>Czas stoi w miejscu.</p>${v.host ? '<button class="btn main" data-a="unpause">Graj dalej</button>' : '<p class="dim">Gospodarz wznowi grę.</p>'}`); modal.dataset.k = 'pause'; } return; }
  if (['end', 'cur', 'pause'].some(k => m?.startsWith(k))) { hide(); delete modal.dataset.k; }
}
function results() {
  const v = V, r = v.result, fin = v.round >= v.cfg.rounds, top = Math.max(...v.players.map(p => p.score));
  const w = fin && v.cfg.rounds > 1 ? v.players.map((p, i) => p.score === top ? i : -1).filter(i => i >= 0) : r.winners, names = w.map(i => esc(v.players[i].name)).join(' i ');
  show(`<div class="pet">${AV[v.players[w[0]].av]}</div><h2 style="text-align:center">${w.length > 1 ? 'Wygrywają' : 'Wygrywa'} ${names}</h2><p style="text-align:center">${r.blocked ? 'Pula się skończyła i nikt nie miał ruchu, więc liczą się punkty na ręce.' : 'Ostatnia płytka wyłożona.'} ${v.cfg.rounds > 1 ? `Runda ${v.round} z ${v.cfg.rounds}.` : ''}</p>
  <table class="score"><tr><th>Gracz</th><th>Na ręce</th><th>Runda</th><th>Razem</th></tr>${v.players.map((p, i) => `<tr><td>${esc(p.name)}</td><td>${r.left[i]}</td><td>${r.delta[i] > 0 ? '+' : ''}${r.delta[i]}</td><td>${p.score}</td></tr>`).join('')}</table>
  ${v.host ? `<button class="btn main" data-a="start">${fin ? 'Zagraj jeszcze raz' : 'Następna runda'}</button>` : `<p class="dim" style="text-align:center">${v.lost ? 'Brak połączenia z gospodarzem.' : 'Gospodarz zaczyna kolejną grę.'}</p>`}${v.players.some(p => p.kind === 'net') ? '<button class="btn" data-a="emotes">Wyślij reakcję</button>' : ''}<button class="btn link" data-a="peek">Zobacz stół</button><button class="btn link" data-a="leave">Zakończ</button>`);
}

// --- reakcje ---
function emotes() {
  const av = V.players[V.seat].av;
  const foes = V.players.map((p, i) => [p, i]).filter(([, i]) => i !== V.seat);
  show(`<div class="throws">${foes.map(([p, i]) => `<button class="btn main" data-a="emote" data-k="${RAT + i}">${flyingRat()}<span>${foes.length > 1 ? 'Szczurem w: ' + esc(p.name) : 'Rzuć szczurem'}</span></button>`).join('')}</div><div class="faces">${MOODS.map(([m, l], i) => `<button data-a="emote" data-k="${i}" aria-label="${l}">${face(av, m)}</button>`).join('')}</div><div class="says">${lines(av).map((l, i) => [l, i]).sort((x, y) => (y[1] >= 14) - (x[1] >= 14)).map(([[l, z], i]) => `<button class="btn" data-a="emote" data-k="${i + SAY}">${l}${z ? '<i aria-label="z dźwiękiem">♪</i>' : ''}</button>`).join('')}</div><button class="btn link" data-a="emoteoff">Zamknij</button>`, 'emotes'); modal.dataset.k = 'emo';
}
// Rzut szczurem. Trafiony widzi go na swoim ekranie, reszta widzi, jak obrywa jego postać.
function throwRat(seat, to) {
  const p = V?.players[to], c = document.querySelectorAll('.pl')[seat], t = $('.table'); if (!p || !c || !t || seat === to) return;
  document.querySelectorAll('.rat').forEach(e => e.remove());
  const me = to === V.seat && !V.pass, a = srect(c), q = srect(t), W = stage.clientWidth, H = stage.clientHeight, x = me ? W / 2 : q.x + q.w * .66, y = me ? H * .46 : q.y + q.h * .52, size = me ? H * .8 : Math.min(q.h * .5, 130);
  const box = document.createElement('div'); box.className = 'rat'; const F = Math.min(q.h * .72, 190);
  box.innerHTML = `${me ? '' : `<div class="hit" style="width:${F}px;left:${x - F / 2}px;top:${y - F / 2}px">${face(p.av, 'szok')}</div>`}<div class="fly" style="width:${size}px;left:${x - size / 2}px;top:${y - size / 2}px">${flyingRat()}</div>`; stage.append(box);
  const fly = $('.fly', box), hit = $('.hit', box), dx = a.x + a.w / 2 - x, dy = a.y + a.h / 2 - y, T = 750, end = () => box.remove(); snd('rzut');
  if (calm.matches) { setTimeout(end, 1500); return; }
  fly.animate([{ translate: `${dx}px ${dy}px`, scale: .15, rotate: '-540deg' }, { translate: `${dx * .4}px ${dy * .4 - q.h * .35}px`, scale: .6, rotate: '-200deg', offset: .55 }, { translate: '0 0', scale: 1, rotate: '0deg' }], { duration: T, easing: 'ease-in', fill: 'both' });
  hit?.animate([{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }], { duration: 220 });
  setTimeout(() => {
    if (!box.isConnected) return; snd('plask'); if (me) buzz([140, 40, 60]);
    const w = document.createElement('b'); w.className = 'splat'; w.textContent = 'PLASK!'; w.style.cssText = `left:${x - (me ? size * .62 : F * .85)}px;top:${y - (me ? size * .12 : F * .1)}px`; box.append(w);
    app.animate([[0, 0], [-9, 5], [8, -5], [-5, 3], [3, -2], [0, 0]].map(([i, j]) => ({ translate: `${i * (me ? 1.4 : .5)}px ${j * (me ? 1.4 : .5)}px` })), { duration: 340 });
    if (hit) { hit.innerHTML = face(p.av, 'furia'); hit.animate([{ rotate: '0deg', translate: '0 0' }, { rotate: '16deg', translate: '16px 4px' }, { rotate: '-7deg', translate: '-4px 0' }, { rotate: '0deg', translate: '0 0' }], { duration: 480 }); }
    fly.animate([{ scale: '1.25 .75' }, { scale: '.94 1.08' }, { scale: '1 1' }], { duration: 320 });
    fly.animate([{ translate: '0 0', opacity: 1 }, { translate: `0 ${H * .12}px`, opacity: 1, offset: .45 }, { translate: `0 ${H * .8}px`, opacity: .9 }], { duration: 1000, delay: 750, easing: 'ease-in', fill: 'forwards' }).onfinish = end;
  }, T);
}
function bubble(seat, k) {
  if (k >= RAT) return throwRat(seat, k - RAT);
  const p = V?.players[seat], t = $('.table'); if (!p || !t) return; const line = k >= SAY ? lines(p.av)[k - SAY] : null, mood = MOODS[k]?.[0]; if (!line && !mood) return;
  $(`.bubble[data-seat="${seat}"]`)?.remove(); const e = document.createElement('div'), q = srect(t); e.className = 'bubble' + (line ? '' : ' face m-' + mood); e.dataset.seat = seat; e.setAttribute('role', 'status');
  e.innerHTML = line ? `${face(p.av, '')}<span>${line[0]}</span>` : `${face(p.av, mood)}<span>${esc(p.name)}</span>`;
  const w = q.w / V.players.length; e.style.left = q.x + 8 + seat * w + 'px'; e.style.top = q.y + q.h - 8 + 'px'; e.style.maxWidth = w - 12 + 'px';
  stage.append(e); snd((line ? line[1] : moodSound(p.av, mood)) || 'pop'); setTimeout(() => e.remove(), 3600);
}

// --- animacje: każda płytka płynie ze starego miejsca na nowe ---
let origin = null;                                        // skąd leci upuszczona płytka
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function shots() { const m = new Map(); for (const q of ['.game .tile', '.fx .tile']) document.querySelectorAll(q).forEach(t => m.set(+t.dataset.id, srect(t))); return m; }
const mid = r => [r.x + r.w / 2, r.y + r.h / 2];
function glide(before) {
  document.querySelectorAll('.fx').forEach(x => x.remove()); const from = origin; origin = null; if (calm.matches) { U.deal = false; return; }
  const fx = document.createElement('div'); fx.className = 'fx'; stage.append(fx);
  const chip = i => { const c = document.querySelectorAll('.pl')[i]; return c && srect(c.querySelector('svg')); }, pool = srect($('.pool')); let deal = 0;
  document.querySelectorAll('.game .tile').forEach(t => {
    const id = +t.dataset.id, onTable = !!t.closest('.table'); let a = from?.get(id) || before.get(id), ms = 260, wait = 0;
    if (!a) {
      if (!onTable) { if (!U.deal && !U.fresh.has(id)) return; a = pool; ms = U.deal ? 380 : 620; wait = U.deal ? deal++ * 38 : 60; }
      else { const s = V.draft ? V.turn : V.last?.seat; if (s === undefined || !before.size) return; a = chip(s); ms = 420; if (!a) return; }
    }
    const b = srect(t), [ax, ay] = mid(a), [bx, by] = mid(b), dx = ax - bx, dy = ay - by; if (Math.hypot(dx, dy) < 2 && Math.abs(a.w - b.w) < 1) return;
    const box = srect(t.closest('.table,.rackwrap')), inside = ax > box.x && ax < box.x + box.w && ay > box.y && ay < box.y + box.h; let e = t;
    if (!inside || wait) { e = t.cloneNode(true); e.classList.remove('sel'); e.style.cssText = `--t:${b.w}px;position:absolute;left:${b.x}px;top:${b.y}px`; fx.append(e); t.style.visibility = 'hidden'; }
    const an = e.animate([{ translate: `${dx}px ${dy}px`, scale: a.w / b.w }, ...(ms > 400 ? [{ translate: `${dx * .3}px ${dy * .3 - 24}px`, scale: 1.25, offset: .6 }] : []), { translate: '0px 0px', scale: 1 }], { duration: ms, delay: wait, easing: 'cubic-bezier(.22,.9,.3,1)', fill: 'backwards' });
    if (e !== t) an.onfinish = () => { e.remove(); t.style.visibility = ''; };
  });
  U.deal = false;
}
function flyBack(seat) {                                  // przeciwnik dobiera: zakryta płytka leci z puli do niego
  const c = document.querySelectorAll('.pl')[seat], p = $('.pool'); if (!c || !p || calm.matches) return; const a = srect(p), b = srect(c), e = document.createElement('div');
  e.className = 'tile back'; e.style.cssText = `--t:26px;position:absolute;z-index:30;left:${a.x + a.w / 2 - 13}px;top:${a.y - 8}px`; e.innerHTML = SIGN[0]; stage.append(e);
  e.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${(b.x + b.w / 2 - a.x - a.w / 2) / 2}px -46px`, rotate: '-14deg' }, { translate: `${b.x + b.w / 2 - a.x - a.w / 2}px ${b.y - a.y}px`, rotate: '0deg', scale: .6 }], { duration: 700, easing: 'ease-in-out' }).onfinish = () => e.remove();
}
function announce() {
  $('.turn')?.remove(); const e = document.createElement('div'); e.className = 'turn'; e.innerHTML = `${face(V.players[V.seat].av, 'smiech')}<b>Twój ruch</b>`; stage.append(e); setTimeout(() => e.remove(), 1700); snd('tura'); buzz([90, 60, 160]);
}
function nope(el) { snd('nie'); buzz(40); el?.animate([0, -7, 6, -4, 3, 0].map(x => ({ translate: x + 'px 0' })), { duration: 320 }); }

// --- czas ---
// Gość liczy od ostatniej wiadomości gospodarza. Obie liczby muszą pochodzić z tego samego miejsca (ses), nie z kopii w V.
const leftMs = () => { if (!V || V.phase !== 'play' || !ses) return null; if (V.host) return ses.g.left; const s = ses.s; return s.left === null ? null : s.left - (V.paused || V.lost ? 0 : Date.now() - ses.leftAt); };
let lastS = null;
function clock() {
  const ms = leftMs(), s = $('#sec'), b = $('#bar'); if (!s) return;
  if (ms === null) { s.textContent = ''; b.style.transform = 'scaleX(0)'; return; }
  const n = Math.max(0, Math.ceil(ms / 1000)), hot = n <= 10; s.textContent = n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : n; s.className = 'sec' + (hot ? ' hot' : ''); b.className = hot ? 'hot' : ''; b.style.transform = `scaleX(${Math.max(0, Math.min(1, ms / V.cfg.time / 1000))})`;
  if (mine() && !U.curtain && n !== lastS && n <= 5 && n > 0) snd('tik'); lastS = n;
  if (ms <= 0 && mine() && !U.sent && !U.curtain) {          // koniec czasu: liczy się ostatni poprawny układ
    if (drag) { drag.end(); drag = null; }
    const t = U.snap; U.sent = true; if (t) toast('Czas minął. Zapisałem Twój ostatni poprawny układ.'); ses.act(V.tn, t ? { table: tbl(t.D), pos: psn(t.D), lv: t.lv, late: true } : { late: true });
  }
}
setInterval(clock, 250);

// --- ruchy ---
const copy = D => D.map(s => ({ ...s, t: s.t.slice() }));
function commit(b) {
  if (!mine() || U.sent) return; U.hist.push({ D: copy(U.D), lv: U.lv }); U.D = b.sets; U.lv = b.lv; U.sel.clear(); after();
}
// Ostatni poprawny układ tego ruchu. Po wycofaniu wszystkich płytek nie ma czego zapisywać.
function lastGood() {
  for (const h of [{ D: U.D, lv: U.lv }, ...U.hist.slice().reverse()]) { const r = E.check(V.table, V.hand, V.players[V.seat].melded, tbl(h.D), V.cfg.meld); if (r.ok) return { D: copy(h.D), lv: h.lv }; if (r.err === 'none') return null; }
  return null;
}
// Położenia układów w kolejności stołu gospodarza. Bez wyłożenia układy muszą być te same, inaczej zostają stare położenia.
function sameSpots() {
  const k = s => s.slice().sort((a, b) => a - b).join(), m = new Map(U.D.map(s => [k(s.t), [s.r, s.c]])), p = V.table.map(s => m.get(k(s)));
  return p.length === U.D.length && p.every(Boolean) ? { pos: p, lv: U.lv } : {};
}
function after() { U.snap = lastGood(); snd('stuk'); ses.draft(V.tn, tbl(U.D), V.seat, psn(U.D), U.lv); render();
  const won = u => mine() && !u.sent && state().ok && V.hand.every(x => u.D.some(s => s.t.includes(x))), u = U;
  if (won(u)) setTimeout(() => { if (U === u && won(u)) endTurn(); }, 450);          // ostatnia płytka na stole: wygrana bez zatwierdzania
}
// Gdzie trafią płytki: dołączą do pasującego układu albo staną w tym polu, a to, co tam leżało, się odsunie.
function target(ids, r, c, over) {
  const rest = U.D.map(s => s.t.filter(x => !ids.includes(x)));
  let i = U.D.findIndex((s, k) => rest[k].length && s.r === r && over >= s.c && over < s.c + s.t.length && E.matches([...rest[k], ...ids]));
  if (i < 0 && !U.D.some((s, k) => rest[k].length && s.r === r && over >= s.c && over < s.c + s.t.length)) i = U.D.findIndex((s, k) => s.r === r && rest[k].length === s.t.length && (c === s.c + s.t.length || c + ids.length === s.c) && E.arrange([...s.t, ...ids]).kind);
  return i >= 0 ? { set: i } : { at: [r, c] };
}
function layout(ids, to) {
  const next = [], home = []; let fresh = -1;
  U.D.forEach((s, i) => { const t = s.t.filter(x => !ids.includes(x)); if (to?.set === i) next.push(...E.tidy([...t, ...ids])); else if (t.length) next.push(...(t.length === s.t.length ? [t] : E.split(t))); while (home.length < next.length) home.push(i); });
  if (to?.at) fresh = next.push(U.D.some(s => ids.every(x => s.t.includes(x))) ? ids.slice() : [...ids.filter(x => !E.isJ(x)), ...ids.filter(E.isJ)]) - 1;
  return carry(U.D, next, U.lv, fresh, to?.at, home);
}
function put(ids, to) {                                   // to: { set: numer } albo { at: [rząd, kolumna] }
  if (!mine() || U.sent) return;
  const all = to.at ? ids : [...U.D[to.set].t.filter(x => !ids.includes(x)), ...ids];
  if (!E.matches(all)) { U.sel.clear(); render(); toast('Te płytki do siebie nie pasują.'); return nope(to.at ? $('.rackwrap') : $(`[data-set="${to.set}"]`)); }
  const b = layout(ids, to);
  if (JSON.stringify(b.sets) === JSON.stringify(U.D)) { U.sel.clear(); return render(); }
  commit(b);
}
function toRack(ids, at) {
  if (ids.some(x => !own(x))) { toast('Płytki ze stołu nie wracają do ręki.'); render(); return nope($('.rackwrap')); }
  if (at !== null) shelve(ids, at);
  if (!ids.some(x => U.D.some(s => s.t.includes(x)))) { U.sel.clear(); snd('stuk'); return render(); }
  commit(layout(ids, null));
}
// Najdłuższy pasujący kawałek wokół płytki w tym samym rzędzie ręki.
function chunk(id) {
  const R = rack(), on = new Set(tbl(U.D).flat()), k = R.a.indexOf(id), row = Math.floor(k / R.cols) * R.cols, ok = i => i >= row && i < row + R.cols && R.a[i] !== null && !on.has(R.a[i]);
  let a = k, b = k, best = [id]; while (ok(a - 1)) a--; while (ok(b + 1)) b++;
  for (let i = a; i <= k; i++) for (let j = k; j <= b; j++) { const s = R.a.slice(i, j + 1); if (s.length > best.length && E.arrange(s).kind) best = s; }
  return best;
}
function tap(id) {
  const inSet = U.D.findIndex(s => s.t.includes(id)), sel = [...U.sel];
  if (!mine() && !own(id)) return;
  if (mine() && inSet >= 0 && sel.length && !U.D[inSet].t.some(x => U.sel.has(x))) return put(sel, { set: inSet });
  U.sel.has(id) ? U.sel.delete(id) : U.sel.add(id); render();
}
function cellAt(x, y) {                                   // pole stołu pod punktem
  const b = $('.board'), q = srect(b), C = +b.dataset.c, R = +b.dataset.r, w = q.w / C, h = q.h / R;
  return { r: Math.max(0, Math.min(R - 1, Math.floor((y - q.y) / h))), c: Math.max(0, Math.min(C - 1, Math.floor((x - q.x) / w))), C };
}
app.addEventListener('pointerdown', e => {
  const el = e.target.closest('.game .tile'); if (!el || drag || !e.isPrimary || U?.sent) return;
  const id = +el.dataset.id, touch = e.pointerType !== 'mouse', [x0, y0] = toStage(e.clientX, e.clientY), onTable = !!el.closest('.table');
  let g = null, ids = null, tgt = null, grab = 0, cell = 0, long = false;
  $('.turn')?.remove();
  try { el.releasePointerCapture(e.pointerId); } catch {}
  const can = mine() || (V.phase === 'play' && !onTable);
  const hold = can ? setTimeout(() => { long = true; U.sel = new Set(onTable ? U.D.find(s => s.t.includes(id))?.t : chunk(id)); document.querySelectorAll('.game .tile').forEach(t => t.classList.toggle('sel', U.sel.has(+t.dataset.id))); buzz(25); }, 340) : 0;
  let seen = '', wait = 0;
  const place = sets => document.querySelectorAll('.set').forEach(e => { const k = [...e.children].findIndex(t => !ids?.includes(+t.dataset.id)), f = +e.children[k]?.dataset.id, s = sets.find(s => s.t.includes(f)); if (s) { e.style.setProperty('--x', s.c + s.t.indexOf(f) - k); e.style.setProperty('--y', s.r); } });
  const mark = (key, q) => { if (key === seen) return; seen = key; clearTimeout(wait); document.querySelectorAll('.over').forEach(z => z.classList.remove('over')); const s = $('.spot'); if (s) s.hidden = true; document.querySelectorAll('.set .tile').forEach(t => { t.style.translate = ''; }); if (U && $('.board') && mine()) place(U.D); q?.(); };
  const aim = (x, y) => {                                 // co jest pod środkiem trzymanej płytki
    const wrap = srect($('.rackwrap')), tb = srect($('.table'));
    if (y >= wrap.y && x >= wrap.x - 10 && x <= wrap.x + wrap.w + 10) {
      let best = null, bd = Infinity; document.querySelectorAll('.slot').forEach(s => { const q = srect(s), d = (q.x + q.w / 2 - x) ** 2 + (q.y + q.h / 2 - y) ** 2; if (d < bd) { bd = d; best = s; } });
      tgt = { slot: Math.max(0, +best.dataset.slot - grab) }; return mark('r' + best.dataset.slot, () => best.classList.add('over'));
    }
    if (mine() && x >= tb.x && x <= tb.x + tb.w && y >= tb.y && y <= tb.y + tb.h) {
      const q = cellAt(x, y), c = Math.max(0, Math.min(q.C - ids.length, q.c - grab)); tgt = target(ids, q.r, c, q.c);
      if (tgt.set !== undefined) return mark('s' + tgt.set, () => {
        const e = $(`[data-set="${tgt.set}"]`), parts = E.tidy([...U.D[tgt.set].t.filter(z => !ids.includes(z)), ...ids]); e?.classList.add('over');
        if (e && parts.length > 1) wait = setTimeout(() => {          // ciąg się rozsuwa i robi miejsce na płytkę
          const b = layout(ids, tgt); if (b.lv !== U.lv) return; place(b.sets); const at = new Map(b.sets.flatMap(s => s.t.map((z, k) => [z, [s.r, s.c + k]]))), kids = [...e.children], k0 = kids.findIndex(t => !ids.includes(+t.dataset.id)), [r0, c0] = at.get(+kids[k0].dataset.id);
          kids.forEach((t, k) => { const p = at.get(+t.dataset.id); if (p && p[0] === r0 && !ids.includes(+t.dataset.id)) t.style.translate = `calc(var(--tt) * ${p[1] - c0 - (k - k0)}) 0`; });
        }, 120);
      });
      return mark('t' + tgt.at, () => { const s = $('.spot'), ok = E.matches(ids); s.hidden = false; s.className = 'spot' + (ok ? '' : ' no'); s.style.cssText = `--x:${c};--y:${q.r};--n:${ids.length}`; if (ok) { const b = layout(ids, tgt); if (b.lv === U.lv) wait = setTimeout(() => place(b.sets), 160); } });
    }
    tgt = null; mark('');
  };
  const mv = ev => {
    if (ev.pointerId !== e.pointerId || !can) return; const [x, y] = toStage(ev.clientX, ev.clientY);
    if (!g) {
      if (Math.hypot(x - x0, y - y0) < 8) return; clearTimeout(hold);
      ids = U.sel.has(id) ? [...document.querySelectorAll('.game .tile.sel')].map(t => +t.dataset.id) : [id]; if (!ids.includes(id)) ids = [id]; grab = ids.indexOf(id);
      g = document.createElement('div'); g.className = 'ghost'; cell = Math.max(38, srect(el).w, mine() ? parseFloat($('.board').style.getPropertyValue('--tt')) - 2 : 0); g.style.setProperty('--t', cell + 'px');
      ids.forEach(i => { const s = $(`.game .tile[data-id="${i}"]`); g.append(Object.assign(s.cloneNode(true), { className: s.className.replace('sel', '') })); s.classList.add('lift'); }); stage.append(g);
    }
    const cy = y - (touch ? cell * .95 : 0); g.style.transform = `translate(${x - (grab + .5) * (cell + 2)}px,${cy - cell * .65}px)`; aim(x, cy);
  };
  const end = () => { clearTimeout(hold); clearTimeout(wait); seen = ' '; document.querySelectorAll('.over').forEach(z => z.classList.remove('over')); const s = $('.spot'); if (s) s.hidden = true; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); g?.remove(); };
  const done = () => { end(); drag = null; if (stale) { stale = false; const tn = U.tn; update(); return tn === U.tn; } return true; };
  const cancel = ev => { if (ev.pointerId !== e.pointerId) return; done(); render(); };
  const up = ev => {
    if (ev.pointerId !== e.pointerId) return; const t = tgt, was = g; if (g) origin = new Map([...g.children].map(x => [+x.dataset.id, srect(x)])); if (!done()) return;
    if (!was) { if (long) render(); else if (Math.hypot(...toStage(ev.clientX, ev.clientY).map((q, i) => q - [x0, y0][i])) < 12) tap(id); return; }
    if (!t) return render(); t.slot !== undefined ? toRack(ids, t.slot) : put(ids, t);
  };
  drag = { end }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
});
function endTurn() {
  if (!mine() || U.sent) return; const s = state();
  if (s.err && s.err !== 'none') return toast({ bad: 'Każdy układ musi mieć co najmniej 3 pasujące płytki.', meld: `Pierwsze wyłożenie to co najmniej ${V.cfg.meld} punktów. Masz ${s.sum}.`, foreign: 'Przed pierwszym wyłożeniem nie ruszaj cudzych układów.' }[s.err] || 'Ten układ nie przejdzie. Cofnij zmiany.', 3400);
  U.sent = true; const r = ses.act(V.tn, s.ok ? { table: tbl(U.D), pos: psn(U.D), lv: U.lv } : sameSpots()); if (!r.ok && U) { U.sent = false; toast('Tego ruchu nie można wykonać.'); } else if (U.sent) render();
}

// --- kody QR ---
function qr(txt) { const q = qrcode(0, txt.length > 260 ? 'L' : 'M'); q.addData(txt); q.make(); return `<div class="qr">${q.createSvgTag({ scalable: true, margin: 0 })}</div>`; }
function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; }
async function cam() { if (stream?.active) return stream; stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); return stream; }
function scan(ok) {                                       // podgląd z aparatu, aż ok(tekst) zwróci true
  const v = $('video'); if (!v) return; v.srcObject = stream; v.play().catch(() => {}); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  (function step() {
    if (!v.isConnected) return;
    if (v.videoWidth) { const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; x.drawImage(v, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); if (r?.data && ok(r.data)) return; }
    setTimeout(step, 120);
  })();
}
const camErr = () => { stopCam(); show('<h2>Potrzebny aparat</h2><p>Aparat czyta kod QR z drugiego telefonu. Zezwól na aparat w ustawieniach tej strony i spróbuj ponownie.</p><button class="btn main" data-a="hide">Zamknij</button>'); };
const pasteBox = l => `<details><summary class="dim">Aparat nie działa? Przepisz przez tekst</summary><div class="stack" style="margin-top:10px"><input class="inp" id="ptxt" aria-label="${l}" placeholder="${l}"><button class="btn" data-a="paste">Użyj</button></div></details>`;
let onText = null;
const linkErr = () => toast('Nie udało się połączyć. Sprawdź, czy oba telefony są w tej samej sieci Wi-Fi.', 5000);
async function pair() {                                   // gospodarz: pokaż kod, potem odczytaj odpowiedź
  try { await cam(); } catch { if (!load('nocam', false)) return camErr(); }
  link?.close(); const h = ses, d = link = new Direct(() => {}, up => { if (up) { h.attach(d); link = null; hide(); stopCam(); toast('Telefon połączony.'); setTimeout(() => ses === h && update(), 300); } });
  const code = await d.offer(); if (ses !== h) return;
  show(`<div id="qrstep" class="stack"><h2>Drugi telefon skanuje ten kod</h2><p>Na drugim telefonie wybierzcie: Dołącz do gry, a potem Połącz kodem QR.</p>${qr(code)}<button class="btn main" data-a="pair2">Dalej: zeskanuj odpowiedź</button><button class="btn link" data-a="stoppair">Anuluj</button><details><summary class="dim">Kod jako tekst</summary><p style="word-break:break-all;-webkit-user-select:text;user-select:text;font-size:13px" id="ctxt">${esc(code)}</p></details></div>`);
}
function pair2() {
  show(`<div id="qrstep" class="stack"><h2>Zeskanuj odpowiedź</h2><p>Skieruj aparat na kod na drugim telefonie.</p><video playsinline muted></video>${pasteBox('Kod odpowiedzi')}<button class="btn link" data-a="stoppair">Anuluj</button></div>`);
  let used = false; onText = t => { if (used || !t.startsWith('HK1A,')) return false; used = true; link.accept(t).then(() => { const v = $('#qrstep h2'); if (v) v.textContent = 'Łączę telefony…'; const d = link; setTimeout(() => { if (d && !d.up && link === d) { linkErr(); stoppair(); } }, 15000); }, () => { used = false; toast('Ten kod nie pasuje. Zacznijcie parowanie od nowa.'); }); return true; }; scan(t => onText(t));
}
function stoppair() { link?.close(); link = null; stopCam(); hide(); if (ses) update(); }
async function scanjoin() {                               // gość: odczytaj kod, pokaż odpowiedź
  const f = $('#f'); if (f) saveMe(f);
  try { await cam(); } catch { if (!load('nocam', false)) return camErr(); }
  show(`<div id="qrstep" class="stack"><h2>Zeskanuj kod gospodarza</h2><p>Gospodarz tworzy grę bez internetu i wybiera: Dodaj telefon kodem QR.</p><video playsinline muted></video>${pasteBox('Kod gospodarza')}<button class="btn link" data-a="stoppair">Anuluj</button></div>`);
  let used = false; onText = t => {
    if (used || !t.startsWith('HK1O,')) return false; used = true; const old = ses;
    const d = link = new Direct(() => {}, (up, why) => { if (up) { link = null; stopCam(); hide(); let gid = load('dgid', null); if (!gid) store('dgid', gid = 'd' + rid(15)); old?.relink && V ? (old.relink(d), update()) : guest({ direct: d, gid }); } else if (ses?.direct === d && why) dropped(); });
    d.answer(t).then(a => show(`<div id="qrstep" class="stack"><h2>Pokaż ten kod gospodarzowi</h2><p>Gdy gospodarz go zeskanuje, gra połączy się sama.</p>${qr(a)}<button class="btn link" data-a="stoppair">Anuluj</button><details><summary class="dim">Kod jako tekst</summary><p style="word-break:break-all;-webkit-user-select:text;user-select:text;font-size:13px" id="ctxt">${esc(a)}</p></details></div>`), () => { used = false; toast('Nie udało się odczytać tego kodu.'); }); return true;
  }; scan(t => onText(t));
}
function dropped() { show('<h2>Połączenie przerwane</h2><p>Gra czeka u gospodarza, nic nie przepadło. Gospodarz wybiera w menu: Połącz telefon ponownie, a Ty skanujesz nowy kod.</p><button class="btn main" data-a="scanjoin">Zeskanuj kod</button><button class="btn link" data-a="leave">Wyjdź z gry</button>'); modal.dataset.k = 'drop'; }

// --- pomoc ---
const ex = a => `<div class="ex">${a.map(x => tile(x)).join('')}</div>`;
const help = () => page(`<div class="rules"><p>Wygrywa ten, kto pierwszy wyłoży wszystkie płytki. Każdy zaczyna z 14.</p>
<h2>Grupa</h2><p>3 lub 4 płytki z tą samą liczbą, każda w innym kolorze.</p>${ex([T(0, 7), T(1, 7), T(2, 7)])}<h2>Ciąg</h2><p>Co najmniej 3 kolejne liczby w jednym kolorze. Po 13 nie ma już 1.</p>${ex([T(3, 4), T(3, 5), T(3, 6), T(3, 7)])}
<h2>Pierwsze wyłożenie</h2><p>Układy tylko z własnych płytek, razem za co najmniej 30 punktów. Joker liczy się jak płytka, którą zastępuje. Dopiero w kolejnym ruchu wolno zmieniać układy na stole.</p>
<h2>Twój ruch</h2><p>Dołóż co najmniej jedną płytkę albo dobierz jedną z puli. Układy na stole możesz dowolnie dzielić i łączyć, byle na koniec każdy był poprawny. Płytki ze stołu nie wracają do ręki.</p>
<h2>Jokery</h2>${ex([E.HUSKY, E.CAT])}<p>Husky i kot zastępują dowolną płytkę. Możesz zabrać jokera ze stołu, jeśli układ bez niego nadal jest poprawny, ale musisz go użyć w tym samym ruchu.</p>
<h2>Koniec i punkty</h2><p>Przegrani tracą sumę liczb ze swoich płytek, joker na ręce to 30. Zwycięzca dostaje tę sumę. Gdy pula się skończy i wszyscy spasują, wygrywa najniższa suma na ręce.</p>
<h2>Sterowanie</h2><p>Przeciągnij płytkę w dowolne miejsce stołu albo ręki. Możesz też stuknąć kilka płytek, a potem miejsce, gdzie mają trafić. Strzałka cofa jeden krok, a podwójna strzałka cały ruch. Przytrzymaj płytkę, żeby złapać cały układ i go przesunąć. Na ręce przytrzymanie łapie wszystkie pasujące płytki leżące obok siebie. Gdy upuścisz układ na zajęte miejsce, to, co tam leżało, odsunie się obok. Niepasujące płytki się nie skleją. Przyciski 789 i 777 układają rękę w ciągi albo grupy i oddzielają kratką te gotowe do wyłożenia.</p>
<p>Znak pod liczbą odpowiada kolorowi: łapa to czarny, serce czerwony, kość niebieski, ryba pomarańczowy.</p>
<p>Gdy skończy się czas, zapisuje się Twój ostatni poprawny układ. Gdy ktoś straci sieć, zegar staje.</p></div>`, ['home', 'Zasady']);
let prompt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
const install = () => page(`<div class="rules">${standalone() ? '' : `<h2>Pełny ekran</h2><p>${iOS ? 'W Safari stuknij Udostępnij, a potem Do ekranu początkowego. Gra uruchomiona z ikony nie pokazuje przycisków przeglądarki.' : 'Zainstaluj grę, a po uruchomieniu z ikony znikną przyciski przeglądarki. W Chrome możesz też wybrać w menu: Dodaj do ekranu głównego.'}</p>${prompt ? '<button class="btn main" data-a="doinstall">Zainstaluj grę</button>' : ''}${document.fullscreenEnabled ? '<button class="btn" data-a="full">Pełny ekran teraz</button>' : ''}`}
<h2>Gra bez internetu</h2><p id="off">Sprawdzam, czy gra jest zapisana w telefonie…</p><p>Przygotujcie oba telefony w domu: dodajcie grę do ekranu głównego i raz otwórzcie ją z ikony przy włączonym internecie.</p>
<p>W samolocie włączcie tryb samolotowy, a potem Wi-Fi. Na Androidzie włącz hotspot, a drugi telefon niech się z nim połączy. Komunikat o braku internetu jest w porządku.</p>
<p>Jedna osoba tworzy grę i wybiera Bez internetu, druga wybiera Dołącz do gry i Połącz kodem QR. Każdy telefon skanuje kod drugiego.</p>
<p>Niektóre telefony i linie lotnicze nie pozwalają na hotspot w trybie samolotowym. Wtedy wybierzcie Jeden telefon i podawajcie go sobie. Najlepiej sprawdźcie to raz w domu.</p></div>`, ['home', standalone() ? 'Gra w samolocie' : 'Pełny ekran i samolot']) ?? offline();
async function offline() { const e = $('#off'), ok = 'caches' in window && (await caches.keys()).some(k => k.startsWith('husky-kicia-')); if (e) e.textContent = ok ? 'Gra jest zapisana w tym telefonie i otworzy się bez internetu.' : 'Gra nie jest jeszcze zapisana. Zostań tu chwilę z włączonym internetem i otwórz ten ekran ponownie.'; }
const url = () => `${location.origin}${location.pathname}#${V.code}`;
function menu() {
  const v = V, net = v.players.some(p => p.kind === 'net');
  show(`<h2>Menu</h2>${v.host && v.phase === 'play' ? '<button class="btn" data-a="pause">Wstrzymaj grę</button>' : ''}${v.host && net ? '<button class="btn" data-a="pair">Połącz telefon ponownie</button>' : ''}${ses.direct ? '<button class="btn" data-a="scanjoin">Połącz ponownie kodem QR</button>' : ''}${mine() && U.D.length ? '<button class="btn" data-a="clean">Posprzątaj stół</button>' : ''}<button class="btn" data-a="view">Widok: ${pref.view === 'free' ? 'obraca się z telefonem' : 'zawsze poziomy'}</button><button class="btn" data-a="sound">Dźwięk: ${pref.sound ? 'włączony' : 'wyłączony'}</button>${document.fullscreenEnabled && !standalone() ? `<button class="btn" data-a="full">${document.fullscreenElement ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran'}</button>` : ''}<button class="btn" data-a="leaveask">Wyjdź z gry</button><button class="btn main" data-a="hide">Graj dalej</button>`); modal.dataset.k = 'menu';
}

const A = {
  home, create, join: () => join(), help, install, hide, menu, full: () => { full(); hide(); }, pair, pair2, stoppair, scanjoin,
  leave() { if (V && !V.host) store('guest', null); if (V?.host) store('save', null); home(); },
  leaveask() { show(`<h2>Wyjść z gry?</h2><p>${V.host ? (V.players.some(p => p.kind === 'net') ? 'Ty prowadzisz tę grę, więc zakończy się dla wszystkich.' : 'Ta partia przepadnie.') : 'Gra zatrzyma się i poczeka, aż wrócisz tym samym kodem.'}</p><button class="btn main" data-a="hide">Zostań</button><button class="btn" data-a="${V.host ? 'leave' : 'quit'}">Wyjdź</button>`); },
  quit: home, resume() { const s = load('save', null); s ? host(s) : home(); }, rejoin() { guest(load('guest', null)); },
  start() { hide(); delete modal.dataset.k; ses.start(); }, addbot: () => ses.addBot(), kick: e => ses.kick(+e.dataset.i),
  share() { const d = { title: 'Husky i Kicia', text: `Zagraj ze mną! Kod gry: ${V.code}`, url: url() }; navigator.share ? navigator.share(d).catch(() => {}) : navigator.clipboard.writeText(d.url).then(() => toast('Link skopiowany.'), () => toast(d.url, 6000)); },
  roomqr() { show(`<div id="qrstep" class="stack"><h2>Zeskanuj aparatem drugiego telefonu</h2>${qr(url())}<button class="btn main" data-a="stoppair">Zamknij</button></div>`); },
  paste() { const t = $('#ptxt').value.trim(); if (!onText?.(t)) toast('To nie jest właściwy kod.'); },
  end: endTurn, undo() { if (U.hist.length && mine() && !U.sent) { const h = U.hist.pop(); U.D = h.D; U.lv = h.lv; U.snap = null; U.sel.clear(); after(); } },
  undoall() { if (!U.hist.length || !mine() || U.sent) return; U.D = onGrid(V.table, V.pos); U.lv = V.lv || 0; U.hist = []; U.snap = null; U.sel.clear(); after(); toast('Wszystko wróciło na miejsce.'); },
  sort(e) { const R = rack(); keep(sorted(e.dataset.m, R.rows)); U.sel.clear(); render(); },
  emotes, emote(e) { ses.emote(+e.dataset.k); A.emoteoff(); }, emoteoff() { hide(); delete modal.dataset.k; overlay(); },
  clean() { hide(); delete modal.dataset.k; if (mine() && U.D.length) commit(clean(tbl(U.D))); },
  view() { pref.view = pref.view === 'free' ? 'land' : 'free'; store('pref', pref); lockLand(pref.view !== 'free'); hide(); render(); },
  curtain() { U.curtain = false; ses.hold = false; app.style.filter = ''; hide(); delete modal.dataset.k; render(); announce(); },
  pause() { hide(); ses.pause(true); }, unpause() { hide(); delete modal.dataset.k; ses.pause(false); }, peek() { U.closed = true; hide(); delete modal.dataset.k; toast('Wynik wróci po stuknięciu menu.'); },
  sound() { pref.sound = !pref.sound; store('pref', pref); menu(); }, async doinstall() { prompt?.prompt(); prompt = null; }
};
A.menu = () => { if (V.phase === 'end') { U.closed = false; delete modal.dataset.k; return overlay(); } menu(); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) return A[b.dataset.a](b);
  if (e.target.closest('.tile')) { if (e.detail === 0 && e.target.closest('.game')) tap(+e.target.closest('.tile').dataset.id); return; }   // klawiatura
  if (!U?.sel.size || !e.target.closest('.game')) return; const sel = [...U.sel], s = e.target.closest('.set'), k = e.target.closest('.slot');
  if (s) return put(sel, { set: +s.dataset.set });
  if (k) return toRack(sel, +k.dataset.slot);
  if (e.target.closest('.table') && mine()) { const q = cellAt(...toStage(e.clientX, e.clientY)); put(sel, target(sel, q.r, Math.max(0, Math.min(q.C - sel.length, q.c)), q.c)); }
});
document.addEventListener('contextmenu', e => e.target.closest('.tile') && e.preventDefault());
addEventListener('resize', () => { if (!$('.game')) return orient(); const was = land; orient(); if (drag) return fit(); was === land || !U ? fit() : render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ses) { awake(true); ses.room?.wake(); ses.hi?.(); } });
addEventListener('hashchange', start);
function start() { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{6}$/.test(c)) { history.replaceState(null, '', location.pathname); if (ses && V?.code === c) return; if (!ses && load('save', null)?.code === c) { home(); return toast('To kod Twojej gry. Wróć do niej przyciskiem poniżej.', 4000); } leaveQuiet(); join(c); } else if (!ses) home(); }
start();
if ('serviceWorker' in navigator) { const had = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !ses && !$('#f')) location.reload(); }); }
navigator.storage?.persist?.();
