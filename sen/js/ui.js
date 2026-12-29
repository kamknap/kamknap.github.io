import * as E from './engine.js';
import { cleanCode, idOf, newKeys, rid } from './net.js';
import { Guest, Host, NICK } from './game.js';
import { AV_NAMES, cardName, faceClass, installArt } from './art.js';
import { sfx, unlock } from './sfx.js';
const $ = (q, r = document) => r.querySelector(q);
const app = $('#app'), sheetEl = $('#sheet'), toastEl = $('#toast'), wakeEl = $('#wake');
const esc = (s) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const read = (k) => { try {
    return JSON.parse(localStorage[k]);
}
catch {
    return null;
} };
const store = (k, v) => { try {
    v === null ? localStorage.removeItem(k) : localStorage[k] = JSON.stringify(v);
}
catch { /* tryb prywatny: gra działa, tylko nic nie zapamięta */ } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const crows = (n) => `${n} ${n === 1 ? 'kruk' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'kruki' : 'kruków'}`;
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' i ' + a[a.length - 1];
const set = { fx: true, turn: 'both', ...read('sen_set') };
const me = { name: '', av: 0, ...read('sen_me') };
const play = (s) => { if (set.fx)
    sfx[s](); };
const vibe = (p) => { try {
    navigator.vibrate?.(p);
}
catch { /* telefon nie pozwala */ } };
function notice() { if (set.turn === 'both' || set.turn === 'sound')
    sfx.turn(); if (set.turn === 'both' || set.turn === 'vibe')
    vibe([60, 70, 90]); }
const ICON = {
    rules: '<path d="M5 4h9a4 4 0 0 1 4 4v12H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10M9 8h5"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    exit: '<path d="M14 4H6v16h8M10 12h10M17 8.5l3.5 3.5-3.5 3.5"/>',
    copy: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M5 16V6a2 2 0 0 1 2-2h8"/>',
    share: '<path d="M12 15V4M8 7.5L12 3.5l4 4M6 11v9h12v-9"/>',
    eye: '<path d="M2.5 12Q12 3 21.5 12Q12 21 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const crow = '<svg class="crow" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 17l6-6c1-5 4-7.5 7-7.5 2.5 0 4 1.5 4.2 3L23 8l-3.5 1C19 14 16 17.5 11 17.5L6 18zM11 18v3M14 17v4"/></svg>';
const inner = (f) => `<b>${f.n}</b><i>${esc(cardName(f))}</i>`;
const faceEl = (f, cls = '') => `<span class="card up ${cls}"><span class="in"><span class="fr ${faceClass(f)}">${inner(f)}</span></span></span>`;
// ---------- sesja ----------
let ses = null, shown = 'home', hint = '';
let release = null;
/** Jeden pokój może być otwarty tylko w jednej karcie, inaczej dwie karty walczyłyby o ten sam stan. */
function lock(code) {
    if (!navigator.locks)
        return Promise.resolve(true);
    return new Promise(ok => { void navigator.locks.request('sen-' + code, { ifAvailable: true }, l => { ok(!!l); return l ? new Promise(r => { release = r; }) : undefined; }); });
}
const setHash = (c) => history.replaceState(null, '', c ? '#' + c : location.pathname + location.search);
async function begin(code, make) {
    if (!await lock(code)) {
        hint = 'Ten pokój jest już otwarty w innej karcie na tym telefonie. Zamknij tamtą kartę i spróbuj ponownie.';
        return home();
    }
    setHash(code);
    history.pushState(null, '');
    view = null;
    ses = make();
    awake();
    refresh();
}
async function hostNew() {
    const code = rid(6);
    await begin(code, () => { const h = new Host(E.newGame('classic', E.newPlayer(me.name, me.av, 'host')), code, keys, () => saveHost(h)); return h; });
}
let keys;
function saveHost(h) { store('sen_host', h.save()); refresh(); }
const hostBack = (s) => begin(s.code, () => { const h = new Host(s.g, s.code, s.keys, () => saveHost(h)); return h; });
async function guestGo(code) {
    let s = read('sen_seat');
    if (s?.code !== code) {
        const k = await newKeys();
        s = { code, gid: await idOf(k.pub), keys: k, hostPub: null, at: 0 };
    }
    const sv = s;
    await begin(code, () => new Guest(sv, me, () => { sv.at = Date.now(); store('sen_seat', sv); refresh(); }, why => { store('sen_seat', null); quit(NO[why]); }));
}
const NO = {
    ver: 'Macie różne wersje gry. Zamknijcie ją na obu telefonach, otwórzcie ponownie i spróbujcie jeszcze raz.',
    started: 'W tym pokoju trwa już gra. Dołączysz, gdy gospodarz wybierze „Nowa gra”.', full: 'Ten pokój jest pełny. Grać mogą najwyżej 4 osoby.',
    kick: 'Gospodarz usunął Cię z pokoju.', closed: 'Gospodarz zamknął pokój.', deny: 'Gospodarz nie wpuścił Cię do tego pokoju.'
};
function quit(msg = '') { ses?.close(); ses = null; view = null; release?.(); release = null; sheet(''); wakeEl.hidden = true; delete document.body.dataset.dawn; setHash(''); hint = msg; home(); }
let wl = null;
async function awake() { try {
    if (ses && document.visibilityState === 'visible' && !wl) {
        wl = await navigator.wakeLock.request('screen');
        wl.addEventListener('release', () => { wl = null; });
    }
}
catch { /* ekran może gasnąć */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') {
    awake();
    ses?.wake();
} });
addEventListener('online', () => ses?.wake());
addEventListener('popstate', () => { if (ses) {
    history.pushState(null, '');
    sheetEl.hidden ? leaveSheet() : closeSheet();
} });
addEventListener('hashchange', () => { if (!ses)
    location.reload(); });
function refresh() {
    if (!ses)
        return;
    const v = ses.view();
    if (!v)
        return joining();
    if (v.phase === 'lobby') {
        view = null;
        if (shown === 'table') {
            sheet('');
            delete document.body.dataset.dawn;
        }
        return lobby(v);
    }
    incoming(v);
    claimSheet();
}
// ---------- ekran startowy ----------
const avatarPick = (sel, taken = []) => `<div class="pick" role="radiogroup" aria-label="Awatar">${AV_NAMES.map((n, i) => `<button type="button" role="radio" aria-checked="${i === sel}" data-av="${i}" ${taken.includes(i) ? 'disabled' : ''} class="pav"><span class="av av${i}"></span>${taken.includes(i) ? 'zajęty' : n}</button>`).join('')}</div>`;
const nameField = () => `<label class="field"><span>Twój nick</span><input id="nick" maxlength="${NICK}" autocomplete="nickname" autocapitalize="words" enterkeyhint="done" placeholder="np. Ania" value="${esc(me.name)}"></label>`;
function home() {
    shown = 'home';
    const code = cleanCode(location.hash.slice(1)), h = read('sen_host'), s = read('sen_seat'), fresh = (x) => x && Date.now() - x.at < 864e5;
    const back = fresh(h) && (!fresh(s) || h.at > s.at) ? h.code : fresh(s) ? s.code : '';
    app.className = 'home';
    app.innerHTML = `
    <header class="hero"><div class="orb"></div><h1>Sen</h1><p>Zbierz sen, w którym jest najmniej kruków, i zdąż zawołać pobudkę.</p></header>
    ${hint ? `<p class="note" role="alert">${esc(hint)}</p>` : ''}
    ${back && back !== code ? `<button class="btn soft" data-do="back">Wróć do pokoju ${back}</button>` : ''}
    ${avatarPick(me.av)}${nameField()}
    ${code ? `<button class="btn main" data-do="join">Dołącz do pokoju ${esc(code)}</button><button class="btn link" data-do="nolink">Utwórz własny pokój</button>`
        : `<button class="btn main" data-do="new">Utwórz pokój</button>
    <form class="codeform"><label class="field"><span>Masz kod pokoju?</span><input id="code" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="np. K7MPQ2"></label><button class="btn soft">Dołącz</button></form>`}
    <nav class="foot"><button class="btn link" data-do="rules">Zasady</button><button class="btn link" data-do="settings">Dźwięki i wibracje</button></nav>`;
    hint = '';
}
/** Zapamiętuje nick i awatar. Bez nicku prosi o wpisanie. */
function takeName() {
    const n = $('#nick');
    me.name = (n?.value ?? me.name).replace(/\s+/g, ' ').trim().slice(0, NICK);
    if (!me.name) {
        n?.focus();
        toast('Wpisz nick, żeby inni wiedzieli, kto gra.');
        return false;
    }
    store('sen_me', me);
    return true;
}
app.addEventListener('submit', e => { e.preventDefault(); const c = cleanCode($('#code').value); if (c.length < 6)
    return toast('Kod ma 6 znaków.'); if (takeName())
    openRoom(c); });
function openRoom(code) { const h = read('sen_host'); void (h?.code === code ? hostBack(h) : guestGo(code)); }
let joinAt = 0;
function joining() {
    if (shown !== 'join') {
        shown = 'join';
        joinAt = Date.now();
    }
    const g = ses, late = Date.now() - joinAt > 12000;
    app.className = 'join';
    app.innerHTML = `<div class="orb big"></div><h2>${g.waiting ? 'Czekasz na zgodę gospodarza' : `Szukam pokoju ${esc(g.sv.code)}`}</h2>
    <p>${g.waiting ? 'Gra już trwa. Gospodarz widzi prośbę i może oddać Ci miejsce rozłączonego gracza.' : !g.up ? 'Łączę z internetem…' : late ? 'Nikt nie odpowiada. Sprawdź kod i upewnij się, że gospodarz ma otwartą grę na ekranie.' : 'To zwykle trwa kilka sekund.'}</p>
    <button class="btn soft" data-do="cancel">Anuluj</button>`;
}
setInterval(() => { if (shown === 'join' && ses && !ses.view())
    joining(); }, 3000);
// ---------- poczekalnia ----------
const MODES = { classic: ['Klasyczny', 'Na starcie każdy podgląda 2 ze swoich kart.'], hard: ['Trudny', 'Nikt niczego nie podgląda. Śnisz w ciemno.'] };
const link = () => `${location.origin}${location.pathname}#${ses.view().code}`;
function lobby(v) {
    shown = 'lobby';
    const h = ses instanceof Host ? ses : null, mine = v.players[v.seat], n = v.players.length;
    const wait = v.players.filter(p => !p.ready || p.off).map(p => p.name);
    app.className = 'lobby';
    app.innerHTML = `${bar('Pokój')}${netNote()}
    <section class="invite"><p class="code" aria-label="Kod pokoju">${v.code}</p>
      <div class="row"><button class="btn soft" data-do="copylink">${icon('copy')}Kopiuj link</button><button class="btn soft" data-do="copycode">${icon('copy')}Kopiuj kod</button>${'share' in navigator ? `<button class="btn soft sq" data-do="share" aria-label="Wyślij zaproszenie">${icon('share')}</button>` : ''}</div></section>
    <section class="modes" role="radiogroup" aria-label="Tryb gry">${['classic', 'hard'].map(m => `<button role="radio" aria-checked="${v.mode === m}" data-mode="${m}" ${h ? '' : 'disabled'}><strong>${MODES[m][0]}</strong>${MODES[m][1]}</button>`).join('')}</section>
    <ul class="seats">${v.players.map((p, i) => `<li class="${i === v.seat ? 'me' : ''}"><span class="av av${p.av}"></span><span class="nm">${esc(p.name)}<small>${p.off ? 'brak połączenia' : p.kind === 'bot' ? 'bot' : p.kind === 'host' ? 'gospodarz' : p.ready ? 'gra' : 'jeszcze niegotowe'}</small></span>
      ${i === v.seat ? '<button class="btn link" data-do="edit">Zmień</button>' : h ? `<button class="btn link" data-kick="${i}" aria-label="Usuń: ${esc(p.name)}">Usuń</button>` : ''}<span class="tick ${p.ready && !p.off ? 'on' : ''}" aria-label="${p.ready ? 'gotowe' : 'niegotowe'}"></span></li>`).join('')}
      ${n < E.MAX ? `<li class="free"><span class="av"></span><span class="nm">Wolne miejsce<small>${E.MAX - n === 1 ? 'zostało jedno' : `zostały ${E.MAX - n}`}</small></span>${h ? '<button class="btn link" data-do="bot">Dodaj bota</button>' : ''}</li>` : ''}</ul>
    <div class="cta">${h ? `<button class="btn main" data-do="start" ${h.canStart() ? '' : 'disabled'}>Start</button><p>${n < 2 ? 'Potrzebne są co najmniej 2 osoby. Wyślij link albo dodaj bota.' : wait.length ? `Czekamy na: ${esc(list(wait))}` : 'Wszyscy gotowi.'}</p>`
        : `<button class="btn ${mine.ready ? 'soft' : 'main'}" data-do="ready">${mine.ready ? 'Jeszcze nie teraz' : 'Gotowe, gramy'}</button><p>${mine.ready ? 'Grę zaczyna gospodarz.' : 'Potwierdź, że możesz zaczynać.'}</p>`}</div>`;
}
const bar = (t) => `<header class="top"><button class="ib" data-do="leave" aria-label="Wyjdź">${icon('exit')}</button><span>${t}</span><button class="ib" data-do="rules" aria-label="Zasady">${icon('rules')}</button><button class="ib" data-do="settings" aria-label="Ustawienia">${icon('gear')}</button></header>`;
function netNote() {
    const t = !ses.up ? 'Brak połączenia z internetem. Próbuję ponownie…' : ses.lost ? 'Gospodarz jest poza grą. Stan się nie zgubi, poczekaj chwilę.' : '';
    return `<p class="net" ${t ? '' : 'hidden'}>${t}</p>`;
}
// ---------- stół ----------
let view = null, running = false, nextV = null; // view: to, co już narysowane
let sel = { swap: [] }, summary = true;
let cards = [], deckEl, pileEl, heldEl, key = '';
const blank = (attr, label) => `<button class="card" ${attr} aria-label="${label}"><span class="in"><span class="bk"></span><span class="fr"></span></span><span class="eye">${icon('eye')}</span></button>`;
function build(v) {
    const row = (s) => `<div class="dream">${[0, 1, 2, 3].map(i => blank(`data-s="${s}" data-i="${i}"`, `${s === v.seat ? 'Twoja karta' : esc(v.players[s].name) + ', karta'} ${i + 1}`)).join('')}</div>`;
    const opp = v.players.map((_, k) => (v.seat + 1 + k) % v.players.length).slice(0, -1);
    app.className = 'table';
    app.innerHTML = `${bar('')}${netNote()}
    <section class="opps n${opp.length}">${opp.map(s => `<div class="opp" data-seat="${s}"><div class="who"><span class="av av${v.players[s].av}"></span><span class="nm">${esc(v.players[s].name)}<small></small></span></div>${row(s)}</div>`).join('')}</section>
    <section class="mid"><div class="orb"></div>
      <div class="stack"><button class="card deck" data-do="draw" aria-label="Stos zakryty"><span class="in"><span class="bk"></span></span></button><small class="cnt"></small></div>
      <div class="held"></div>
      <div class="stack"><button class="card up pile" data-do="take" aria-label="Stos odkryty"><span class="in"><span class="fr"></span></span></button><small>odkryta</small></div></section>
    <div class="say" aria-live="polite"><strong></strong><span></span></div>
    <section class="mine" data-seat="${v.seat}">${row(v.seat)}</section>
    <footer class="acts"><span class="av av${v.players[v.seat].av}"></span><div class="btns"></div></footer>`;
    cards = v.players.map((_, s) => [0, 1, 2, 3].map(i => $(`.card[data-s="${s}"][data-i="${i}"]`, app)));
    deckEl = $('.deck', app);
    pileEl = $('.pile', app);
    heldEl = $('.held', app);
    shown = 'table';
}
function setFace(el, f) {
    const fr = $('.fr', el);
    clearTimeout(Number(el.dataset.t));
    if (f) {
        fr.className = 'fr ' + faceClass(f);
        fr.innerHTML = inner(f);
        el.classList.add('up');
    }
    else {
        el.classList.remove('up');
        el.dataset.t = String(setTimeout(() => { fr.className = 'fr'; fr.innerHTML = ''; }, 450));
    }
}
function setPile(f) { const fr = $('.fr', pileEl); fr.className = 'fr ' + (f ? faceClass(f) : 'none'); fr.innerHTML = f ? inner(f) : ''; pileEl.setAttribute('aria-label', f ? `Odkryta karta: ${cardName(f)}, ${crows(f.n)}` : 'Stos odkryty'); }
function setHeld(faces, n, pick = false) {
    heldEl.className = 'held h' + n;
    heldEl.innerHTML = Array.from({ length: n }, (_, i) => faces[i] ? `<button class="card up ${pick ? 'can' : ''}" data-pick="${i}" aria-label="${esc(cardName(faces[i]))}, ${crows(faces[i].n)}"><span class="in"><span class="fr ${faceClass(faces[i])}">${inner(faces[i])}</span></span></button>` : '<span class="card"><span class="in"><span class="bk"></span></span></span>').join('');
}
const nm = (v, s) => v.players[s].name;
const whose = (v, by, [s, i]) => s === v.seat ? (by === s ? `swoją ${i + 1}. kartę` : `Twoją ${i + 1}. kartę`) : by === s ? `swoją ${i + 1}. kartę` : `kartę ${i + 1} (${nm(v, s)})`;
function describe(v, e) {
    if (!e || e.t === 'deal')
        return '';
    const own = e.s === v.seat, w = own ? '' : nm(v, e.s) + ' ', f = (x) => x.k === 'num' ? String(x.n) : `„${cardName(x)}”`, y = (mine, their) => own ? mine : w + their;
    switch (e.t) {
        case 'draw': return y('Dobierasz ze stosu', 'dobiera ze stosu') + (e.mix ? ' (przetasowany)' : '');
        case 'take': return y('Bierzesz', 'bierze') + ` ${f(e.inn)} na miejsce ${e.i + 1}, odkłada ${f(e.out)}`.replace('odkłada', own ? 'odkładasz' : 'odkłada');
        case 'keep': return y('Wymieniasz', 'wymienia') + ` ${e.i + 1}. kartę, na stos idzie ${f(e.out)}`;
        case 'toss': return y('Odrzucasz', 'odrzuca') + ` ${f(e.out)}`;
        case 'use': return y('Używasz', 'używa') + ` karty ${f(e.out)}`;
        case 'pick': return y('Odrzucasz', 'odrzuca') + ` ${f(e.out)} i zostawia drugą kartę`.replace('zostawia', own ? 'zostawiasz' : 'zostawia');
        case 'peek': return y('Podglądasz', 'podgląda') + ' ' + whose(v, e.s, e.at);
        case 'swap': return y('Zamieniasz', 'zamienia') + ` ${whose(v, e.s, e.a)} i ${whose(v, e.s, e.b)}`;
        case 'wake': return `${nm(v, e.s)} mówi: POBUDKA!`;
    }
}
function update(v) {
    view = v;
    const mine = v.phase === 'play' && v.turn === v.seat, P = v.players[v.seat], busy = ses.busy;
    document.body.dataset.dawn = v.phase === 'end' ? '1' : '';
    if (v.phase !== 'end')
        delete document.body.dataset.dawn;
    $('.top span', app).textContent = `Runda ${v.round}, tryb ${v.mode === 'classic' ? 'klasyczny' : 'trudny'}`;
    const stepIs = (...s) => mine && s.includes(v.step);
    const own = (v.phase === 'peek' && !P.ready && v.looks < E.LOOKS) || stepIs('drawn') || (mine && !!sel.take), any = stepIs('peek', 'swap');
    v.players.forEach((p, s) => {
        p.dream.forEach((f, i) => {
            const c = cards[s][i];
            setFace(c, f);
            c.classList.remove('gone', 'pulse');
            c.classList.toggle('can', !busy && (any || (own && s === v.seat && !f)));
            c.classList.toggle('sel', sel.swap.some(x => x[0] === s && x[1] === i));
        });
        const box = $(`[data-seat="${s}"]`, app);
        box.classList.toggle('now', v.phase === 'play' && v.turn === s);
        box.classList.toggle('off', p.off && !p.auto);
        const sm = $('.who small', box);
        if (sm)
            sm.textContent = p.off ? (p.auto ? 'gra za nich bot' : 'brak połączenia') : v.phase === 'peek' ? (p.ready ? 'gotowe' : 'podgląda karty') : v.round > 1 || v.phase === 'end' ? `razem ${p.score}` : p.kind === 'bot' ? 'bot' : '';
    });
    setPile(v.top);
    setHeld(v.held, v.heldN, stepIs('take2'));
    $('.cnt', app).textContent = `zakryte: ${v.deck}`;
    deckEl.classList.toggle('can', stepIs('start') && !sel.take && !busy);
    pileEl.classList.toggle('can', stepIs('start') && !busy);
    pileEl.classList.toggle('sel', !!sel.take);
    app.classList.toggle('myturn', mine);
    // podpowiedź i przyciski
    const h = ses instanceof Host ? ses : null, stuck = v.players.findIndex((p, s) => p.off && !p.auto && (v.phase === 'peek' ? !p.ready : v.phase === 'play' && s === v.turn));
    const b = (d, t, c = 'main') => `<button class="btn ${c}" data-do="${d}" ${busy ? 'disabled' : ''}>${t}</button>`;
    let say = '', sub = describe(v, v.ev[v.ev.length - 1]), btn = '';
    if (v.phase === 'end') {
        say = headline(v);
        btn = b('summary', 'Pokaż wyniki');
    }
    else if (v.phase === 'peek') {
        sub = '';
        if (P.ready)
            say = 'Czekamy, aż wszyscy zapamiętają karty';
        else if (v.looks < E.LOOKS) {
            say = v.looks ? 'Podejrzyj jeszcze jedną kartę' : 'Podejrzyj 2 karty ze swojego snu';
            sub = 'Stuknij wybrane karty w dolnym rzędzie.';
        }
        else {
            say = 'Zapamiętaj te karty';
            sub = 'Potem będą już zakryte.';
            btn = b('ready2', 'Pamiętam');
        }
    }
    else if (!mine)
        say = `Kolej: ${nm(v, v.turn)}`;
    else
        switch (v.step) {
            case 'start':
                if (sel.sure) {
                    say = 'Budzisz wszystkich?';
                    sub = 'Runda skończy się od razu.';
                    btn = b('nosure', 'Śnię dalej', 'soft') + b('wake', 'Tak, POBUDKA!', 'gold');
                }
                else if (sel.take) {
                    say = `Którą swoją kartę wymienić na ${v.top.n}?`;
                    sub = 'Stuknij ją w dolnym rzędzie.';
                    btn = b('notake', 'Anuluj', 'soft');
                }
                else {
                    say = 'Twoja kolej';
                    sub = 'Dobierz ze stosu albo weź odkrytą kartę.';
                    btn = b('sure', 'POBUDKA!', 'gold');
                }
                break;
            case 'drawn': {
                const f = v.held[0];
                say = f.k === 'num' ? `Masz ${f.n}: ${cardName(f)}` : `Masz „${cardName(f)}” (${crows(f.n)})`;
                sub = 'Stuknij kartę w swoim śnie, żeby ją wymienić.';
                btn = b('toss', 'Odrzuć', 'soft') + (f.k !== 'num' ? b('use', 'Użyj mocy') : '');
                break;
            }
            case 'take2':
                say = 'Wybierz jedną z dwóch kart';
                sub = 'Druga trafi na stos odkryty.';
                break;
            case 'peek':
                say = 'Którą kartę podejrzeć?';
                sub = 'Stuknij dowolną kartę na stole.';
                break;
            case 'seen':
                say = 'Zapamiętaj tę kartę';
                sub = 'Widzisz ją tylko Ty.';
                btn = b('done', 'Pamiętam');
                break;
            case 'swap':
                say = sel.swap.length < 2 ? 'Wskaż dwie karty do zamiany' : 'Zamienić te dwie karty?';
                sub = 'Mogą leżeć w dowolnych snach.';
                btn = b('swap', 'Zamień').replace('data-do', sel.swap.length < 2 ? 'disabled data-do' : 'data-do');
                break;
        }
    if (stuck >= 0) {
        say = `${nm(v, stuck)}: brak połączenia`;
        sub = 'Można wrócić z tego samego linku.';
        if (h)
            btn = b('sub' + stuck, 'Niech na razie gra bot', 'soft');
    }
    $('.say strong', app).textContent = say;
    $('.say span', app).textContent = sub;
    $('.btns', app).innerHTML = btn;
    net();
}
function net() { const n = $('.net', app); if (n && ses)
    n.outerHTML = netNote(); }
// ---------- animacje ----------
const rect = (e) => e.getBoundingClientRect();
async function fly(from, to, a, b, ms = 460, lift = 26) {
    if (document.hidden || calm.matches || !from.width || !to.width)
        return;
    const f = a ?? b, el = document.createElement('span');
    el.className = 'card ghost';
    el.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
    el.innerHTML = `<span class="in"><span class="bk"></span><span class="fr ${f ? faceClass(f) : ''}">${f ? inner(f) : ''}</span></span>`;
    document.body.append(el);
    const dx = to.left - from.left, dy = to.top - from.top, k = to.width / from.width, o = { duration: ms, easing: 'cubic-bezier(.4,.1,.2,1)', fill: 'forwards' };
    $('.in', el).animate([{ transform: `rotateY(${a ? 180 : 0}deg)` }, { transform: `rotateY(${b ? 180 : 0}deg)` }], o);
    const an = el.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px,${dy * .5 - lift}px) scale(${(1 + k) / 2 * 1.08})` }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], o);
    await Promise.race([an.finished.catch(() => { }), sleep(ms + 250)]);
    el.remove();
}
async function animate(v, e) {
    const mine = 's' in e && e.s === v.seat, at = ([s, i]) => cards[s][i], hr = (i = 0) => rect(heldEl.children[i] ?? heldEl), gone = (x) => x.classList.add('gone');
    if (e.t !== 'deal' && e.t !== 'wake')
        $('.say span', app).textContent = describe(v, e);
    switch (e.t) {
        case 'deal': {
            play('mix');
            cards.flat().forEach(gone);
            const from = rect(deckEl), n = cards.length;
            await Promise.all(cards.flatMap((r, s) => r.map(async (c, i) => { const d = (i * n + s) * 65; await sleep(calm.matches ? 0 : 250 + d); play('flip'); await fly(from, rect(c), null, null, 380, 10); c.classList.remove('gone'); })));
            return;
        }
        case 'draw':
        case 'use': {
            if (e.t === 'use') {
                const r = hr();
                setHeld([], 0);
                play('toss');
                await fly(r, rect(pileEl), mine ? e.out : null, e.out);
                setPile(e.out);
                if (e.out.k !== 'take2')
                    return;
            }
            if (e.mix) {
                play('mix');
                await sleep(300);
            }
            const n = e.t === 'use' ? 2 : 1, f = mine && v.heldN === n ? v.held : [];
            setHeld([], n);
            [...heldEl.children].forEach(gone);
            for (let i = 0; i < n; i++) {
                play('draw');
                await fly(rect(deckEl), hr(i), null, f[i] ?? null, 480);
                heldEl.children[i].classList.remove('gone');
                if (f[i]) {
                    const keep = i;
                    heldEl.children[keep].outerHTML = faceEl(f[keep]);
                }
            }
            return;
        }
        case 'take': {
            const c = at([e.s, e.i]), r = rect(c), p = rect(pileEl);
            play('draw');
            setPile(null);
            await fly(p, r, e.inn, e.inn, 420);
            gone(c);
            play('toss');
            void fly(r, r, e.inn, null, 420, 0);
            await fly(r, p, null, e.out);
            setPile(e.out);
            return;
        }
        case 'keep': {
            const c = at([e.s, e.i]), r = rect(c), p = rect(pileEl), own = mine && view?.held[0] || null, hh = hr();
            setHeld([], 0);
            gone(c);
            play('draw');
            const a = fly(hh, r, own, null, 480, 10);
            await sleep(90);
            play('toss');
            await Promise.all([a, fly(r, p, null, e.out, 480)]);
            setPile(e.out);
            return;
        }
        case 'toss': {
            const r = hr();
            setHeld([], 0);
            play('toss');
            await fly(r, rect(pileEl), mine ? e.out : null, e.out);
            setPile(e.out);
            return;
        }
        case 'pick': {
            const r = hr(1 - e.i);
            heldEl.children[1 - e.i]?.classList.add('gone');
            play('toss');
            await fly(r, rect(pileEl), mine ? e.out : null, e.out);
            setPile(e.out);
            return;
        }
        case 'peek': {
            const c = at(e.at);
            play('peek');
            c.classList.remove('pulse');
            void c.offsetWidth;
            c.classList.add('pulse');
            if (!mine)
                await sleep(900);
            return;
        }
        case 'swap': {
            const a = at(e.a), b = at(e.b), ra = rect(a), rb = rect(b);
            a.classList.add('mark');
            b.classList.add('mark');
            await sleep(mine ? 50 : 450);
            gone(a);
            gone(b);
            play('swap');
            await Promise.all([fly(ra, rb, null, null, 750, 40), fly(rb, ra, null, null, 750, -40)]);
            a.classList.remove('mark');
            b.classList.remove('mark');
            return;
        }
        case 'wake': {
            wakeEl.innerHTML = `<span class="av av${v.players[e.s].av}"></span><p>${esc(nm(v, e.s))} mówi:</p><h2>POBUDKA!</h2>`;
            wakeEl.hidden = false;
            document.body.dataset.dawn = '1';
            play('wake');
            vibe([40, 60, 40]);
            await sleep(2400);
            wakeEl.hidden = true;
            return;
        }
    }
}
function incoming(v) { nextV = v; if (!running)
    void loop(); }
async function loop() {
    running = true;
    try {
        while (nextV && ses) {
            const v = nextV;
            nextV = null;
            const k = `${v.code}${v.seat}${v.players.map(p => p.name + p.av)}`;
            if (shown !== 'table' || k !== key) {
                key = k;
                build(v);
                view = null;
            }
            const old = view, last = old ? (old.ev[old.ev.length - 1]?.n ?? 0) : null, evs = last === null ? [] : v.ev.filter(e => e.n > last);
            const firstDeal = !old && v.ev[v.ev.length - 1]?.t === 'deal' && v.players.every(p => !p.ready || v.phase !== 'peek' || p.kind !== 'net') && !v.looks;
            if (firstDeal)
                evs.push(v.ev[v.ev.length - 1]);
            const moved = !old || old.turn !== v.turn || old.step !== v.step || old.round !== v.round || old.phase !== v.phase;
            if (moved)
                sel = { swap: [] };
            if (evs.some(e => e.t === 'deal')) {
                sheet('');
                summary = true;
                delete document.body.dataset.dawn;
                cards.flat().forEach(c => setFace(c, null));
                setHeld([], 0);
                setPile(v.top);
                $('.say strong', app).textContent = 'Zapadamy w sen…';
                $('.say span', app).textContent = '';
                $('.btns', app).innerHTML = '';
            }
            if (evs.length) {
                app.classList.add('anim');
                for (const e of evs) {
                    await animate(v, e);
                    if (!ses)
                        return;
                }
                app.classList.remove('anim');
            }
            if (!ses || shown !== 'table')
                return;
            update(v);
            if (v.phase === 'play' && v.turn === v.seat && v.step === 'start' && (!old || old.turn !== v.turn || old.phase !== 'play' || old.round !== v.round))
                notice();
            if (v.phase === 'peek' && old && v.looks > old.looks)
                play('flip');
            if (v.phase === 'end' && (summary || !sheetEl.hidden && sheetEl.dataset.k === 'sum')) {
                if (evs.length) {
                    play('flip');
                    await sleep(calm.matches ? 600 : 1900);
                }
                if (ses && !nextV) {
                    summary = false;
                    summarySheet(v);
                }
                else if (ses)
                    summary = true;
            }
        }
    }
    finally {
        running = false;
        app.classList.remove('anim');
        if (nextV && ses)
            void loop();
    }
}
// ---------- podsumowanie i okna ----------
const headline = (v) => { const w = v.result.win; return w.length > 1 ? `Remis: ${list(w.map(s => s === v.seat ? 'Ty' : nm(v, s)))}` : w[0] === v.seat ? 'Wygrywasz rundę!' : `Rundę wygrywa ${nm(v, w[0])}`; };
function summarySheet(v) {
    const r = v.result, order = v.players.map((_, s) => s).sort((a, b) => r.pts[a] - r.pts[b]);
    sheet(`<h2>${esc(headline(v))}</h2><p class="lead">${esc(nm(v, r.by))} mówi: POBUDKA!</p>
    <ol class="res">${order.map(s => `<li class="${r.win.includes(s) ? 'win' : ''}"><span class="av av${v.players[s].av}"></span><div><span class="nm">${esc(nm(v, s))}${s === v.seat ? ' (Ty)' : ''}</span><span class="mini">${v.players[s].dream.map(f => faceEl(f)).join('')}</span></div><span class="pts"><strong>${r.pts[s]}</strong>${crow}</span></li>`).join('')}</ol>
    <table><caption>Po ${v.round} ${v.round === 1 ? 'rundzie' : 'rundach'}</caption><thead><tr><th>Gracz</th><th>Kruki razem</th><th>Wygrane</th></tr></thead><tbody>${v.players.map((p, s) => ({ p, s })).sort((a, b) => a.p.score - b.p.score).map(({ p }) => `<tr><td>${esc(p.name)}</td><td>${p.score}</td><td>${p.wins}</td></tr>`).join('')}</tbody></table>
    ${ses instanceof Host ? '<button class="btn main" data-do="again">Zagraj kolejną rundę</button><button class="btn soft" data-do="newgame">Nowa gra</button>' : '<p class="lead">Kolejną rundę zaczyna gospodarz.</p>'}<button class="btn link" data-do="closesheet">Pokaż stół</button>`, 'sum');
}
function sheet(html, k = '') { sheetEl.hidden = !html; sheetEl.dataset.k = k; sheetEl.innerHTML = html ? `<div class="paper" role="dialog" aria-modal="true" tabindex="-1">${html}</div>` : ''; if (html)
    $('.paper', sheetEl).focus({ preventScroll: true }); }
function closeSheet() { if (sheetEl.dataset.k !== 'claim')
    sheet(''); }
function claimSheet() {
    if (!(ses instanceof Host))
        return;
    const [c] = ses.claims, v = ses.view();
    if (!c) {
        if (sheetEl.dataset.k === 'claim')
            sheet('');
        return;
    }
    if (sheetEl.dataset.k === 'claim' && sheetEl.dataset.n === c[0] + v.v)
        return;
    const off = v.players.flatMap((p, s) => p.off ? [s] : []);
    sheet(`<h2>${esc(c[1])} chce wrócić do gry</h2><p>${off.length ? 'Oddaj miejsce tylko tej osobie, która na nim grała.' : 'Żadne miejsce nie jest teraz wolne. Jeśli to ktoś z graczy, poczekaj chwilę, aż stare połączenie wygaśnie.'}</p>${off.map(s => `<button class="btn main" data-claim="${s}">Miejsce: ${esc(nm(v, s))}</button>`).join('')}<button class="btn soft" data-claim="no">Nie wpuszczaj</button>`, 'claim');
    sheetEl.dataset.n = c[0] + v.v;
}
function leaveSheet() {
    const h = ses instanceof Host;
    sheet(h ? `<h2>Zamknąć pokój?</h2><p>Gra toczy się na Twoim telefonie, więc zamknięcie pokoju kończy ją wszystkim. Jeśli chcesz tylko na chwilę wyjść z aplikacji, po prostu wróć do niej później.</p><button class="btn main" data-do="closesheet">Gram dalej</button><button class="btn soft" data-do="quit">Zamknij pokój</button>`
        : `<h2>Wyjść z gry?</h2><p>Możesz wrócić na swoje miejsce z tego telefonu, dopóki gospodarz trzyma pokój.</p><button class="btn main" data-do="closesheet">Gram dalej</button><button class="btn soft" data-do="quit">Wyjdź</button>`);
}
function rulesSheet() {
    const c = (f, t) => `<li>${faceEl(f)}<p><strong>${cardName(f)}</strong><em>${crows(f.n)}</em>${t}</p></li>`;
    sheet(`<h2>Zasady</h2><p>Przed każdym leżą 4 zakryte karty. To Twój sen. Chodzi o to, żeby było w nim jak najmniej kruków. Karta ma tyle kruków, ile pokazuje jej liczba.</p>
    <h3>Twoja tura</h3><p>Zrób jedną z trzech rzeczy:</p><ul class="plain"><li>Weź <strong>odkrytą kartę</strong> i wymień ją na jedną ze swoich. Moc takiej karty nie działa.</li><li>Dobierz <strong>zakrytą kartę</strong>. Możesz ją wymienić na swoją, odrzucić albo użyć jej mocy.</li><li>Zawołaj <strong>POBUDKA!</strong>, jeśli myślisz, że masz najmniej kruków przy stole. Wołasz na początku tury, zanim dobierzesz kartę.</li></ul>
    <h3>Krainy specjalne</h3><ul class="cards">${c({ k: 'take2', n: 5 }, 'Dobierasz dwie karty i zostawiasz jedną. Możesz ją wymienić, odrzucić albo użyć jej mocy.')}${c({ k: 'peek', n: 6 }, 'Podglądasz jedną dowolną kartę, swoją albo cudzą.')}${c({ k: 'swap', n: 7 }, 'Zamieniasz miejscami dwie dowolne karty, nie odkrywając ich.')}</ul><p>Moc działa tylko prosto z zakrytego stosu. Karta specjalna, która zostaje w śnie, liczy się jak każda inna.</p>
    <h3>Pobudka</h3><p>Runda kończy się od razu i wszyscy odkrywają karty. Wygrywa osoba z najmniejszą liczbą kruków. Za nietrafioną pobudkę nie ma kary, a przy remisie wygrywają wszyscy z najlepszym wynikiem.</p>
    <h3>Tryby</h3><p>W klasycznym każdy na starcie podgląda 2 swoje karty. W trudnym nikt nie podgląda niczego.</p>
    <h3>Talia</h3><p>54 karty: od 0 do 8 po cztery sztuki, dziewięć dziewiątek i po trzy karty każdej krainy specjalnej.</p>
    <p class="fine">Nieoficjalna gra dla znajomych na zasadach karcianego „Snu”. Ilustracje są własne.</p><button class="btn main" data-do="closesheet">Zamknij</button>`);
}
function settingsSheet() {
    const o = [['both', 'Dźwięk i wibracja'], ['sound', 'Tylko dźwięk'], ['vibe', 'Tylko wibracja'], ['off', 'Nic']];
    sheet(`<h2>Dźwięki i wibracje</h2><button class="sw" role="switch" aria-checked="${set.fx}" data-do="fx"><span>Szelest kart i dzwonek pobudki</span><i></i></button>
    <h3>Gdy przychodzi Twoja kolej</h3><div class="opts" role="radiogroup" aria-label="Powiadomienie o turze">${o.map(([k, t]) => `<button role="radio" aria-checked="${set.turn === k}" data-turn="${k}">${t}</button>`).join('')}</div>
    ${'vibrate' in navigator ? '' : '<p>Ten telefon nie pozwala stronom wibrować (tak jest na iPhonie), więc zadziała tylko dźwięk.</p>'}<button class="btn main" data-do="closesheet">Gotowe</button>`, 'set');
}
function editSheet() { const v = ses.view(); sheet(`<h2>Kim grasz?</h2>${avatarPick(v.players[v.seat].av, v.players.flatMap((p, i) => i === v.seat ? [] : [p.av]))}${nameField()}<button class="btn main" data-do="savename">Zapisz</button>`, 'edit'); }
let tt = 0;
function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => toastEl.classList.remove('on'), 2600); }
async function copy(t, ok) {
    try {
        await navigator.clipboard.writeText(t);
        toast(ok);
    }
    catch {
        sheet(`<h2>Skopiuj ręcznie</h2><label class="field"><span>Przytrzymaj i skopiuj</span><input readonly value="${esc(t)}"></label><button class="btn main" data-do="closesheet">Zamknij</button>`);
        $('input', sheetEl).select();
    }
}
// ---------- stuknięcia ----------
const act = (a) => { ses?.act(a); if (ses?.busy && view && !running)
    update(view); };
const redraw = () => { if (view && !running)
    update(view); };
function tapCard(s, i) {
    const v = view;
    if (!v || running || ses.busy)
        return;
    const own = s === v.seat;
    if (v.phase === 'peek') {
        if (own && v.looks < E.LOOKS && !v.players[s].ready && !v.players[s].dream[i])
            act({ t: 'look', i });
        return;
    }
    if (v.phase !== 'play' || v.turn !== v.seat)
        return;
    if (v.step === 'start' && sel.take && own)
        return act({ t: 'take', i });
    if (v.step === 'start' && own)
        return toast('Najpierw dobierz kartę ze stosu albo weź odkrytą.');
    if (v.step === 'drawn' && own)
        return act({ t: 'keep', i });
    if (v.step === 'peek')
        return act({ t: 'peek', at: [s, i] });
    if (v.step === 'swap') {
        const k = sel.swap.findIndex(x => x[0] === s && x[1] === i);
        if (k >= 0)
            sel.swap.splice(k, 1);
        else {
            if (sel.swap.length === 2)
                sel.swap.shift();
            sel.swap.push([s, i]);
        }
        redraw();
    }
}
const DO = {
    new: () => { if (takeName())
        void newKeys().then(k => { keys = k; return hostNew(); }); },
    join: () => { if (takeName())
        openRoom(cleanCode(location.hash.slice(1))); },
    nolink: () => { takeSoft(); setHash(''); home(); },
    back: () => { if (!me.name && !takeName())
        return; const h = read('sen_host'), s = read('sen_seat'); if (h && (!s || h.at > s.at))
        void hostBack(h);
    else if (s)
        void guestGo(s.code); },
    cancel: () => quit(), rules: rulesSheet, settings: settingsSheet, closesheet: () => sheet(''), leave: leaveSheet,
    quit: () => { if (ses instanceof Host)
        store('sen_host', null); quit(); },
    copylink: () => void copy(link(), 'Link skopiowany'), copycode: () => void copy(ses.view().code, 'Kod skopiowany'),
    share: () => { navigator.share({ title: 'Sen', text: 'Zagrajmy w Sen!', url: link() }).catch(() => { }); },
    edit: editSheet, savename: () => { if (takeName()) {
        ses.me(me.name, me.av);
        sheet('');
    } },
    bot: () => ses.addBot(), start: () => ses.start(), ready: () => ses.ready(!ses.view().players[ses.view().seat].ready),
    again: () => ses.start(), newgame: () => { sheet(''); ses.newGame(); }, summary: () => { if (view?.phase === 'end')
        summarySheet(view); },
    draw: () => { if (view && !running && view.phase === 'play' && view.turn === view.seat && view.step === 'start')
        act({ t: 'draw' }); },
    take: () => { if (view && !running && view.phase === 'play' && view.turn === view.seat && view.step === 'start') {
        sel.take = !sel.take;
        sel.sure = false;
        redraw();
    } },
    notake: () => { sel.take = false; redraw(); }, sure: () => { sel.sure = true; redraw(); }, nosure: () => { sel.sure = false; redraw(); },
    wake: () => act({ t: 'wake' }), toss: () => act({ t: 'toss' }), use: () => act({ t: 'use' }), done: () => act({ t: 'done' }), ready2: () => act({ t: 'ready' }),
    swap: () => { if (sel.swap.length === 2)
        act({ t: 'swap', a: sel.swap[0], b: sel.swap[1] }); },
    fx: () => { set.fx = !set.fx; store('sen_set', set); settingsSheet(); play('flip'); }
};
/** Zapamiętuje wpisany nick bez pytania, żeby nie zniknął przy przerysowaniu. */
const takeSoft = () => { const n = $('#nick'); if (n)
    me.name = n.value.trim().slice(0, NICK); };
document.addEventListener('click', ev => {
    unlock();
    const t = ev.target;
    if (t === sheetEl)
        return closeSheet();
    const b = t.closest('button');
    if (!b || b.disabled)
        return;
    const d = b.dataset;
    if (d.av) {
        me.av = +d.av;
        b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
        if (!ses) {
            takeSoft();
            store('sen_me', me);
        }
        return;
    }
    if (d.mode)
        return ses.setMode(d.mode);
    if (d.kick)
        return ses.kick(+d.kick);
    if (d.claim) {
        const [c] = ses.claims.keys();
        if (c)
            ses.answerClaim(c, d.claim === 'no' ? null : +d.claim);
        return;
    }
    if (d.turn) {
        set.turn = d.turn;
        store('sen_set', set);
        settingsSheet();
        return notice();
    }
    if (d.pick) {
        if (view?.step === 'take2' && view.turn === view.seat && !running)
            act({ t: 'pick', i: +d.pick });
        return;
    }
    if (d.s)
        return tapCard(+d.s, +d.i);
    if (d.do?.startsWith('sub'))
        return ses.sub(+d.do.slice(3));
    if (d.do)
        DO[d.do]?.();
});
document.addEventListener('pointerdown', unlock);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheetEl.hidden)
    closeSheet(); });
// ---------- start ----------
installArt();
if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    void navigator.serviceWorker.register('sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !ses)
        location.reload(); }); // nowa wersja gry
}
{
    const c = cleanCode(location.hash.slice(1)), h = read('sen_host'), s = read('sen_seat');
    home();
    if (c && h?.code === c)
        void hostBack(h);
    else if (c && s?.code === c && me.name)
        void guestGo(c);
}
