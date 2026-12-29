import * as E from './engine.js'; import { AV, AVN, SIGN, SIGNN, husky, cat } from './art.js';
import { Host, Guest } from './game.js'; import { rid, Direct } from './net.js';

const $ = (q, r = document) => r.querySelector(q), app = $('#app'), modal = $('#modal');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage['hk_' + k]) ?? d } catch { return d } };
const store = (k, v) => { try { v === null ? localStorage.removeItem('hk_' + k) : localStorage['hk_' + k] = JSON.stringify(v) } catch {} };
const me = load('me', { name: '', av: 0 }), pref = load('pref', { sound: true, sort: 'run' });
const cfg0 = load('cfg', { ...E.DEFAULTS });
let ses = null, V = null, U = null, drag = null, stale = false, stream = null, lock = null, link = null;

// --- drobiazgi ---
let tt; function toast(t, ms = 2600) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); }
let ac; function beep(...f) {
  if (!pref.sound) return;
  try { ac ??= new AudioContext(); ac.resume(); f.forEach((h, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .1; o.type = 'triangle'; o.frequency.value = h; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .13); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .14); }); } catch {}
}
const pl = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const tiles = n => `${n} ${pl(n, 'płytka', 'płytki', 'płytek')}`;
const standalone = () => matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function awake(on) { try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } else if (!on) { lock?.release(); lock = null; } } catch { lock = null; } }
function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => toast('Ta przeglądarka nie pozwala na pełny ekran. Dodaj grę do ekranu głównego.')); }
function tile(id, o = {}) {
  if (E.isJ(id)) return `<button class="tile jo ${o.k || ''}" data-id="${id}" aria-label="Joker ${id === E.HUSKY ? 'husky' : 'kot'}${o.val ? ' jako ' + o.val : ''}">${id === E.HUSKY ? husky() : cat()}${o.val ? `<b class="c${o.c}">${o.val}</b>` : ''}</button>`;
  return `<button class="tile c${E.col(id)} ${o.k || ''}" data-id="${id}" aria-label="${E.num(id)} ${SIGNN[E.col(id)]}">${E.num(id)}${SIGN[E.col(id)]}</button>`;
}
const T = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k;
function page(html, back) { stopCam(); app.innerHTML = `<div class="page">${back ? `<div class="top"><button class="back" data-a="${back[0]}" aria-label="Wróć">‹</button><h2>${back[1]}</h2></div>` : ''}${html}</div>`; }
function show(html, cls = '') { modal.innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; }
const hide = () => { modal.hidden = true; modal.innerHTML = ''; };

// --- ekrany ---
const word = (w, cols) => `<span>${[...w].map((l, i) => `<i class="tile c${cols[i % cols.length]}" style="font-style:normal">${l}${SIGN[cols[i % cols.length]]}</i>`).join('')}</span>`;
function home() {
  leaveQuiet(); U = null; const sv = load('save', null), gs = load('guest', null);
  app.innerHTML = `<div class="page home"><div class="hero"><div class="pets">${husky()}${cat()}</div><div class="word"><h1 aria-label="Husky i Kicia">${word('HUSKY', [2, 0, 2, 0, 2])}${word('KICIA', [1, 3, 1, 3, 1])}</h1></div></div>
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
  page(`${g.host ? (g.online ? `<div class="stack" style="background:var(--night);border-radius:18px;padding:18px"><p style="text-align:center">Kod gry</p><p class="big">${g.code}</p><button class="btn ${free ? 'main' : ''}" data-a="share">Wyślij link</button><button class="btn link" data-a="roomqr">Pokaż kod QR z linkiem</button><p class="dim" style="text-align:center;font-size:15px">${g.up ? 'Połączono. Czekam na graczy.' : 'Łączę z internetem…'}</p></div>` : `<button class="btn ${free ? 'main' : ''}" data-a="pair">Dodaj telefon kodem QR</button><p class="dim">Oba telefony muszą być w tej samej sieci Wi-Fi lub na hotspocie jednego z nich. Internet nie jest potrzebny.</p>`) : ''}
  <div class="stack">${seats}</div><p class="dim">${T0}, ${g.cfg.rounds} ${pl(g.cfg.rounds, 'runda', 'rundy', 'rund')}, ${g.cfg.meld ? 'pierwsze wyłożenie od 30 punktów' : 'bez progu na start'}.</p><div class="grow"></div>
  ${g.host ? `<button class="btn ${free ? '' : 'main'}" data-a="start" ${g.players.length < 2 ? 'disabled' : ''}>Zacznij grę</button>${g.online ? '<button class="btn link" data-a="pair">Dodaj telefon bez internetu</button>' : ''}` : `<p style="text-align:center">${g.lost ? 'Szukam gospodarza…' : 'Czekamy, aż gospodarz zacznie grę.'}</p>`}`, ['leave', 'Poczekalnia']);
}

// --- sesje ---
function leaveQuiet() { stopCam(); if (ses) { ses.close(); ses = null; } V = null; hide(); awake(false); }
function host(o) {
  leaveQuiet(); ses = new Host(o, update); awake(true); update();
}
function guest(o) {
  leaveQuiet(); awake(true); if (!o.direct) store('guest', { code: o.code, gid: o.gid });
  page(`<div class="grow"></div><div class="stack" style="text-align:center;justify-items:center"><div style="width:120px">${cat()}</div><h2>Szukam gry ${o.direct ? '' : esc(o.code)}</h2><p class="dim" id="wait">Gospodarz musi mieć grę otwartą na ekranie.</p></div><div class="grow"></div>`, ['leave', 'Łączenie']);
  ses = new Guest({ ...o, me: { name: me.name || 'Gość', av: me.av } }, update, why => {
    ses.close = () => {}; clearInterval(ses.timer); ses.room?.close(); ses.direct?.close(); ses = null; store('guest', null); home();
    show(`<h2>Nie jesteś w grze</h2><p>${{ full: 'W tej grze nie ma już wolnych miejsc.', started: 'Ta gra już trwa. Poproś o nową.', kick: 'Gospodarz usunął Cię z gry.', closed: 'Gospodarz zakończył grę.', ver: 'Macie różne wersje gry. Zamknijcie ją i otwórzcie ponownie przy włączonym internecie na obu telefonach.' }[why] || 'Tej gry już nie ma.'}</p><button class="btn main" data-a="hide">Zamknij</button>`);
  });
  setTimeout(() => { const w = $('#wait'); if (w && ses && !V) w.textContent = 'Nadal nie widać gry. Sprawdź kod, internet na obu telefonach i czy gospodarz ma otwartą poczekalnię.'; }, 12000);
}
function update() {
  if (!ses) return; const v = ses.view(); if (!v) return; const was = V; V = v;
  if (v.host) { const sv = ses.save(); store('save', v.phase === 'lobby' || (v.phase === 'end' && v.round >= v.cfg.rounds) ? null : sv); }
  if (v.phase === 'lobby') { if ($('#qrstep')) return; return lobby(); }
  if (!U || U.tn !== v.tn || U.seat !== v.seat) newTurn(was);
  if (drag) { stale = true; return; }
  if (stream || $('#qrstep')) return;
  render(); overlay();
}
function newTurn(was) {
  const v = V, seen = U && U.seat === v.seat ? new Set(U.order) : null;
  let order = U && U.seat === v.seat && seen.size && v.hand.some(x => seen.has(x)) ? U.order.filter(x => v.hand.includes(x)) : [];
  const fresh = v.hand.filter(x => !order.includes(x)); order.push(...fresh);
  if (drag) { drag.end(); drag = null; }
  U = { tn: v.tn, seat: v.seat, D: v.table.map(s => s.slice()), hist: [], sel: new Set(), order, fresh: new Set(order.length > fresh.length ? fresh : []), snap: null, sent: false, manual: U?.seat === v.seat && U.manual };
  if (!U.manual) sort(pref.sort);
  if (v.pass && v.phase === 'play' && (!was || was.seat !== v.seat || was.phase !== 'play')) { U.curtain = true; ses.hold = true; }
  if (mine() && !U.curtain) { beep(660, 880); navigator.vibrate?.(60); }
  if (v.phase === 'end') { v.result.winners.includes(v.seat) ? beep(523, 659, 784, 1046) : beep(440, 370); }
}
const mine = () => V && V.phase === 'play' && V.turn === V.seat && !V.paused && !V.lost;
const rack = () => { const on = new Set(U.D.flat()); return U.order.filter(x => V.hand.includes(x) && !on.has(x)); };
const own = id => V.hand.includes(id);
const state = () => E.check(V.table, V.hand, V.players[V.seat].melded, U.D, V.cfg.meld);
function sort(mode) {
  const j = x => E.isJ(x) ? 1000 + x : 0;
  U.order.sort((a, b) => mode === 'run' ? (j(a) || a) - (j(b) || b) : (j(a) || E.num(a) * 10 + E.col(a)) - (j(b) || E.num(b) * 10 + E.col(b)));
}

// --- stół ---
function render() {
  const v = V, my = mine(), D = my || U.hist.length ? U.D : v.draft || v.table, st = my ? state() : null, base = new Set(v.table.flat());
  const lastIds = new Set(v.last?.type === 'play' ? v.last.ids : []), hand = rack(), melded = v.players[v.seat].melded;
  const scroll = $('.table')?.scrollTop || 0;
  app.innerHTML = `<div class="game"><div class="players">${v.players.map((p, i) => `<div class="pl ${i === v.turn && v.phase === 'play' ? 'on' : ''} ${p.off ? 'off' : ''}">${AV[p.av]}<div><span class="nm">${esc(p.name)}</span><small>${p.off ? 'brak sieci' : tiles(i === v.seat ? hand.length : p.n)}</small></div></div>`).join('')}<div class="pool" aria-label="W puli ${v.pool}">${v.pool}<small>w puli</small></div><button class="menu" data-a="menu" aria-label="Menu">☰</button></div>
  <div class="table">${D.length || my ? '' : `<div class="empty">${cat()}<p>Stół jest pusty. Czekamy na pierwszy ruch.</p></div>`}${D.map((s, i) => { const a = E.arrange(s); return `<div class="set ${a.ok ? '' : 'bad'}" data-set="${i}">${a.order.map((x, k) => tile(x, { val: a.kind && s.length > 1 ? a.vals[k] : 0, c: a.cols[k], k: (U.sel.has(x) ? 'sel ' : '') + (!base.has(x) ? 'mine' : lastIds.has(x) && !U.hist.length ? 'new' : '') })).join('')}</div>`; }).join('')}${my ? `<button class="drop" data-a="newset">${U.sel.size ? 'Połóż tu nowy układ' : D.length ? 'Nowy układ' : 'Wybierz płytki i połóż je tutaj'}</button>` : ''}</div>
  <div class="info"><p>${status(st, hand)}</p><span class="sec" id="sec"></span></div><div class="rackwrap"><div class="bar"><i id="bar"></i></div><div class="rack">${hand.map(x => tile(x, { k: (U.sel.has(x) ? 'sel ' : '') + (U.fresh.has(x) ? 'new' : '') })).join('')}</div></div>
  <div class="acts"><button class="btn" data-a="sort">${pref.sort === 'run' ? 'Układaj 7 7 7' : 'Układaj 7 8 9'}</button>${my && U.hist.length ? '<button class="btn" data-a="undo">Cofnij</button>' : ''}<button class="btn main" data-a="end" ${my && !U.sent ? '' : 'disabled'}>${!my ? 'Zaczekaj' : st.played.length || U.hist.length ? 'Zatwierdź' : v.pool ? 'Dobierz płytkę' : 'Pasuj'}</button></div></div>`;
  fit(); $('.table').scrollTop = scroll; clock();
}
function status(st, hand) {
  const v = V, p = v.players[v.turn], L = v.last, name = esc(p?.name);
  if (v.phase === 'end') return 'Koniec rundy.';
  if (v.lost) return 'Brak połączenia z gospodarzem. Łączę ponownie…';
  if (v.paused === 'net') return `${esc(v.players.find(p => p.off)?.name || 'Gracz')} nie ma połączenia. Czas stoi, gra poczeka.`;
  if (v.paused) return 'Gra wstrzymana.';
  if (U.sent) return 'Wysyłam ruch…';
  if (!mine()) return `Ruch: ${name}. ` + (L && L.seat === v.seat ? (L.late ? `Czas minął, dobierasz ${tiles(L.n).replace('płytka', 'płytkę')}.` : L.type === 'draw' ? 'Nowa płytka ma niebieską obwódkę.' : '') : '');
  if (st.err === 'foreign') return 'Najpierw wyłóż własne układy za 30 punktów. Cudze ruszysz w następnym ruchu.';
  if (st.err === 'bad') return v.players[v.seat].melded ? 'Popraw układy w czerwonej ramce.' : `Wyłożone ${st.sum} z ${v.cfg.meld} punktów. Popraw czerwone układy.`;
  if (st.err === 'meld') return `Wyłożone ${st.sum} z ${v.cfg.meld} punktów.`;
  if (st.err === 'none' && U.hist.length) return 'Dołóż choć jedną płytkę z ręki albo cofnij zmiany.';
  if (st.ok) return hand.length ? 'Układ jest poprawny.' : 'Ostatnia płytka na stole. Zatwierdź i wygrywasz!';
  const o = L && v.players[L.seat];
  const what = L && L.seat !== v.seat ? (L.type === 'play' ? `${esc(o.name)} wykłada ${tiles(L.ids.length).replace('płytka', 'płytkę')}. ` : L.type === 'draw' ? `${esc(o.name)} dobiera. ` : `${esc(o.name)} pasuje. `) : '';
  return what + (v.players[v.seat].melded ? 'Twój ruch.' : `Twój ruch. Na start potrzebujesz ${v.cfg.meld} punktów.`);
}
function fit() {
  const t = $('.table'), r = $('.rack'); if (!t) return;
  const land = innerWidth > innerHeight && innerHeight <= 520;
  for (let s = land ? 38 : 48; s >= 24; s -= 2) { r.style.setProperty('--r', s + 'px'); if (r.scrollHeight <= r.clientHeight + 1 && r.clientHeight <= innerHeight * (land ? .37 : .3)) break; }
  for (let s = land ? 36 : 42; s >= 25; s--) { t.style.setProperty('--tt', s + 'px'); if (t.scrollHeight <= t.clientHeight + 1) break; }
}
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
  ${v.host ? `<button class="btn main" data-a="start">${fin ? 'Zagraj jeszcze raz' : 'Następna runda'}</button>` : `<p class="dim" style="text-align:center">${v.lost ? 'Brak połączenia z gospodarzem.' : 'Gospodarz zaczyna kolejną grę.'}</p>`}<button class="btn link" data-a="peek">Zobacz stół</button><button class="btn link" data-a="leave">Zakończ</button>`);
}

// --- czas ---
const leftMs = () => !V || V.phase !== 'play' ? null : V.host ? ses.g.left : V.left === null ? null : V.left - (V.paused || V.lost ? 0 : Date.now() - ses.leftAt);
let lastS = null;
function clock() {
  const ms = leftMs(), s = $('#sec'), b = $('#bar'); if (!s) return;
  if (ms === null) { s.textContent = ''; b.style.transform = 'scaleX(0)'; return; }
  const n = Math.max(0, Math.ceil(ms / 1000)), hot = n <= 10; s.textContent = n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : n; s.className = 'sec' + (hot ? ' hot' : ''); b.className = hot ? 'hot' : ''; b.style.transform = `scaleX(${Math.max(0, Math.min(1, ms / V.cfg.time / 1000))})`;
  if (mine() && !U.curtain && n !== lastS && n <= 5 && n > 0) beep(500); lastS = n;
  if (ms <= 0 && mine() && !U.sent && !U.curtain) {          // koniec czasu: liczy się ostatni poprawny układ
    if (drag) { drag.end(); drag = null; }
    const t = U.snap; U.sent = true; if (t) toast('Czas minął. Zapisałem Twój ostatni poprawny układ.'); ses.act(V.tn, t ? { table: t, late: true } : { late: true });
  }
}
setInterval(clock, 250);

// --- ruchy ---
function edit(fn) {
  if (!mine() || U.sent) return; const before = U.D.map(s => s.slice()); fn(); U.D = U.D.filter(s => s.length);
  if (JSON.stringify(before) === JSON.stringify(U.D)) { U.sel.clear(); return render(); }
  U.hist.push(before); U.sel.clear(); after();
}
function after() { if (state().ok) U.snap = U.D.map(s => s.slice()); beep(320); ses.draft(V.tn, U.D, V.seat); render(); }
function put(ids, to) {                                   // to: numer układu, 'new' albo 'rack'
  if (!mine()) return;
  if (to === 'rack' && ids.some(x => !own(x))) { toast('Płytki ze stołu nie wracają do ręki.'); return render(); }
  edit(() => {
    const src = U.D.map(s => s.filter(x => !ids.includes(x))), touched = U.D.map((s, i) => src[i].length !== s.length);
    if (typeof to === 'number') { src[to].push(...ids); touched[to] = true; } else if (to === 'new') { src.push(ids.slice()); touched.push(true); }
    U.D = src.flatMap((s, i) => !s.length ? [] : touched[i] ? E.tidy(s) : [s]);
  });
}
function tap(id) {
  if (!mine()) { if (V.phase === 'play' && !own(id)) return; U.sel.has(id) ? U.sel.delete(id) : U.sel.add(id); return render(); }
  const inSet = U.D.findIndex(s => s.includes(id)), sel = [...U.sel];
  if (inSet >= 0 && sel.length && !U.D[inSet].some(x => U.sel.has(x))) return put(sel, inSet);
  U.sel.has(id) ? U.sel.delete(id) : U.sel.add(id); render();
}
app.addEventListener('pointerdown', e => {
  const el = e.target.closest('.game .tile'); if (!el || drag || !e.isPrimary || U?.sent) return;
  const id = +el.dataset.id, x0 = e.clientX, y0 = e.clientY; let g = null, ids = null, tgt = null;
  try { el.releasePointerCapture(e.pointerId); } catch {}
  const can = mine() || (V.phase === 'play' && el.closest('.rack'));
  const hit = (x, y) => { const h = document.elementFromPoint(x, y); return h?.closest('.set') || h?.closest('.rack') || (h?.closest('.table') ? $('.drop') : null); };
  const mv = ev => {
    if (ev.pointerId !== e.pointerId || !can) return;
    if (!g) {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
      ids = U.sel.has(id) ? [...U.sel] : [id]; g = document.createElement('div'); g.className = 'ghost'; g.style.setProperty('--t', Math.max(44, el.offsetWidth) + 'px');
      ids.forEach(i => { const s = $(`.tile[data-id="${i}"]`); g.append(Object.assign(s.cloneNode(true), { className: s.className.replace('sel', '') })); s.classList.add('lift'); }); document.body.append(g);
    }
    g.style.transform = `translate(${ev.clientX - g.offsetWidth / 2}px,${ev.clientY - g.offsetHeight * (ev.pointerType === 'mouse' ? .5 : 1.05)}px)`;
    const t = hit(ev.clientX, ev.clientY - (ev.pointerType === 'mouse' ? 0 : g.offsetHeight * .5)); if (t !== tgt) { tgt?.classList.remove('over'); tgt = t; tgt?.classList.add('over'); }
  };
  const end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); g?.remove(); };
  const done = () => { end(); drag = null; if (stale) { stale = false; update(); } };
  const cancel = ev => { if (ev.pointerId !== e.pointerId) return; done(); render(); };
  const up = ev => {
    if (ev.pointerId !== e.pointerId) return; const t = tgt, was = g; done();
    if (!was) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 12) tap(id); return; }
    if (!t) return render();
    if (t.matches('.rack')) {
      const lift = was.offsetHeight, over = [...document.querySelectorAll('.rack .tile')].map(x => [x, x.getBoundingClientRect()]).find(([, r]) => ev.clientX < r.right && ev.clientX > r.left - 6 && ev.clientY - (ev.pointerType === 'mouse' ? 0 : lift * .5) < r.bottom && ev.clientY > r.top)?.[0];
      const at = over ? +over.dataset.id : null;
      if (ids.every(own)) { if (!ids.includes(at)) { U.order = U.order.filter(x => !ids.includes(x)); const k = at === null ? U.order.length : U.order.indexOf(at); U.order.splice(k, 0, ...ids); U.manual = true; } }
      if (ids.some(x => U.D.some(s => s.includes(x)))) return put(ids, 'rack');
      U.sel.clear(); return render();
    }
    put(ids, t.matches('.set') ? +t.dataset.set : 'new');
  };
  drag = { end }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
});
function endTurn() {
  if (!mine() || U.sent) return; const s = state();
  if (!s.ok && (s.played.length || U.hist.length)) return toast({ bad: 'Każdy układ musi mieć co najmniej 3 pasujące płytki.', meld: `Pierwsze wyłożenie to co najmniej ${V.cfg.meld} punktów. Masz ${s.sum}.`, foreign: 'Przed pierwszym wyłożeniem nie ruszaj cudzych układów.', none: 'Dołóż płytkę z ręki albo cofnij zmiany.' }[s.err] || 'Ten układ nie przejdzie. Cofnij zmiany.', 3400);
  U.sent = true; const r = ses.act(V.tn, s.ok ? { table: U.D } : {}); if (!r.ok && U) { U.sent = false; toast('Tego ruchu nie można wykonać.'); } else if (U.sent) render();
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
<h2>Sterowanie</h2><p>Przeciągaj płytki albo stuknij kilka, a potem stuknij układ lub puste pole na stole. Ciąg sam się posortuje i podzieli, gdy dołożysz do środka drugą taką samą liczbę.</p>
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
  show(`<h2>Menu</h2>${v.host && v.phase === 'play' ? '<button class="btn" data-a="pause">Wstrzymaj grę</button>' : ''}${v.host && net ? '<button class="btn" data-a="pair">Połącz telefon ponownie</button>' : ''}${ses.direct ? '<button class="btn" data-a="scanjoin">Połącz ponownie kodem QR</button>' : ''}<button class="btn" data-a="sound">Dźwięk: ${pref.sound ? 'włączony' : 'wyłączony'}</button>${document.fullscreenEnabled && !standalone() ? `<button class="btn" data-a="full">${document.fullscreenElement ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran'}</button>` : ''}<button class="btn" data-a="leaveask">Wyjdź z gry</button><button class="btn main" data-a="hide">Graj dalej</button>`); modal.dataset.k = 'menu';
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
  newset() { if (U.sel.size) put([...U.sel], 'new'); }, end: endTurn, undo() { if (U.hist.length) { U.D = U.hist.pop(); U.snap = null; U.sel.clear(); after(); } },
  sort() { pref.sort = pref.sort === 'run' ? 'group' : 'run'; store('pref', pref); U.manual = false; sort(pref.sort); render(); },
  curtain() { U.curtain = false; ses.hold = false; app.style.filter = ''; hide(); delete modal.dataset.k; render(); },
  pause() { hide(); ses.pause(true); }, unpause() { hide(); delete modal.dataset.k; ses.pause(false); }, peek() { U.closed = true; hide(); delete modal.dataset.k; toast('Wynik wróci po stuknięciu menu.'); },
  sound() { pref.sound = !pref.sound; store('pref', pref); menu(); }, async doinstall() { prompt?.prompt(); prompt = null; }
};
A.menu = () => { if (V.phase === 'end') { U.closed = false; delete modal.dataset.k; return overlay(); } menu(); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) return A[b.dataset.a](b);
  if (e.target.closest('.tile')) { if (e.detail === 0 && e.target.closest('.game')) tap(+e.target.closest('.tile').dataset.id); return; }   // klawiatura
  const s = e.target.closest('.game .set'); if (s && U?.sel.size) return put([...U.sel], +s.dataset.set);
  if (e.target.closest('.table') && U?.sel.size && mine()) return put([...U.sel], 'new');
  if (e.target.closest('.rack') && U?.sel.size && mine() && [...U.sel].some(x => U.D.some(s => s.includes(x)))) put([...U.sel], 'rack');
});
document.addEventListener('contextmenu', e => e.target.closest('.tile') && e.preventDefault());
addEventListener('resize', () => { if ($('.game')) fit(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ses) { awake(true); ses.room?.wake(); ses.hi?.(); } });
addEventListener('hashchange', start);
function start() { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{6}$/.test(c)) { history.replaceState(null, '', location.pathname); leaveQuiet(); join(c); } else if (!ses) home(); }
start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.();
