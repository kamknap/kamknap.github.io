import { S, FILMS, SUBJECTS, LIGHTS, QUICK, opts, fmt } from './data.js';
import { adjust, applyChanges, defaults, diff, estimate, normalize, recommend, visible } from './engine.js';
import { exifEv, load, render, stateFromExif } from './photo.js';
import { ask, testKey } from './gemini.js';

const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get: k => { try { return JSON.parse(localStorage.getItem('fuji.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('fuji.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const fresh = () => ({ started: false, ctx: { subject: 'any', light: null, ev100: null, stats: null, fuji: false }, photo: null, ref: defaults(), state: defaults(), start: null, steps: [], done: [] });
let A = { ...fresh(), ...(store.get('session') || {}) }, key = store.get('key') || '', prefs = store.get('prefs') || '', busy = null, showOriginal = false, img = null;
if (Object.keys(defaults()).some(k => !(k in A.state))) A = fresh();

const save = () => { if (!store.set('session', A)) store.set('session', { ...A, photo: null }); };
const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 4200); };
const chips = (items, on, attr) => items.map(([v, l]) => `<button type="button" class="chip" ${attr}="${esc(v)}" aria-pressed="${v === on}">${esc(l)}</button>`).join('');

function toChanges(from, to, why) { return diff(from, to).filter(k => visible(to).includes(k)).map(k => ({ k, from: from[k], to: to[k], why: why[k] || '' })); }

/** Startowa lista. Przy zdjęciu z telefonu nie wiadomo, co jest w aparacie, więc podstawy wypisujemy zawsze. */
const CORE = ['mode', 'focal', 'f', 't', 'iso', 'isomax', 'tmin', 'ev', 'film', 'wb'];
function startWith(r) {
  if (A.ctx.fuji) return { changes: toChanges(A.ref, r.state, r.why) };
  return { changes: visible(r.state).filter(k => CORE.includes(k) || r.state[k] !== S[k].d).map(k => ({ k, from: null, to: r.state[k], why: r.why[k] || '' })) };
}

/** Zaczyna od nowa dla zmienionego zdjęcia, tematu albo światła. */
function restart() {
  busy?.abort(); A.started = true; A.steps = []; A.done = [];
  const r = recommend(A.ctx);
  A.state = r.state; A.start = startWith(r);
  save(); draw();
}

async function say(text) {
  text = text.trim().slice(0, 600); if (!text) return;
  if (/^\s*cofnij\b/i.test(text)) return undo();
  busy?.abort();
  if (!A.started) { const r = recommend(A.ctx); A.started = true; A.state = r.state; A.start = startWith(r); }
  const before = A.state, local = () => adjust(before, text, A.ctx);
  let reply = '', res, by = 'local', warn = '';
  if (key) {
    const ctl = busy = new AbortController(), timer = setTimeout(() => ctl.abort('timeout'), 45000); draw();
    try {
      const g = await ask({ key, state: before, ctx: A.ctx, photo: A.photo, steps: A.steps, prefs, text, signal: ctl.signal });
      res = applyChanges(before, g.changes); reply = g.reply.slice(0, 600); by = 'gemini';
      if (g.remember && typeof g.remember === 'string' && !prefs.includes(g.remember)) { prefs = [prefs, g.remember.slice(0, 160)].filter(Boolean).join('\n').slice(-1200); store.set('prefs', prefs); }
    } catch (e) {
      if (ctl !== busy) return; // nowsze pytanie przejęło ekran
      warn = (ctl.signal.aborted ? 'Gemini nie odpowiedziało na czas.' : e.kind ? e.message : 'Nie udało się połączyć z Gemini.') + ' Ta rada pochodzi z reguł zapisanych w aplikacji.';
    } finally { clearTimeout(timer); }
    if (ctl !== busy) return; busy = null;
  }
  if (!res) {
    res = local();
    reply = !res.understood ? (key ? 'Nie wiem, co z tym zrobić bez Gemini. Spróbuj prościej, na przykład „za ciemne” albo „rozmyte tło”.' : 'Nie rozumiem tej uwagi. Napisz prościej, na przykład „za ciemne” albo „rozmyte tło”, lub włącz Gemini w ustawieniach, wtedy możesz pisać dowolnie.')
      : !res.changed.length ? ['Tu aparat jest już ustawiony najlepiej, jak się da.', ...res.notes].join(' ') : res.notes.join(' ');
  }
  A.steps.push({ text, reply, by, warn, before, changes: toChanges(before, res.state, res.why) });
  A.state = res.state; A.done = []; save(); draw(); $('#now')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
function undo() {
  const s = A.steps.pop(); if (!s) return toast('Nie ma czego cofnąć.');
  A.state = s.before; A.done = []; save(); draw(); toast(`Cofnięte: ${s.text}`);
}
function setManual(k, raw) {
  const v = opts(k).find(x => String(x) === raw), before = A.state; if (v === undefined || v === before[k]) return;
  const to = normalize({ ...before, [k]: v }, [k]);
  A.steps.push({ text: `${S[k].l}: ${fmt(k, to[k])}`, reply: to[k] !== v ? `Obiektyw lub aparat nie pozwala tu na ${fmt(k, v)}.` : '', by: 'hand', warn: '', before, changes: toChanges(before, to, {}) });
  A.state = to; A.done = []; save(); draw();
}

// ---- rysowanie ----
const row = (c, i) => `<li><label class="change"><input type="checkbox" data-done="${i}" ${A.done.includes(i) ? 'checked' : ''}><span class="tick" aria-hidden="true"></span>
  <span class="what"><span class="name">${esc(S[c.k].l)}</span><span class="vals">${c.from === null ? '' : `<s>${esc(fmt(c.k, c.from))}</s> `}<b>${esc(fmt(c.k, c.to))}</b></span>
  ${c.why ? `<span class="why">${esc(c.why)}</span>` : ''}<span class="where">${esc(S[c.k].w)}</span></span></label></li>`;

function estimateText() {
  const e = estimate(A.state, A.ctx), s = A.state; if (!e) return 'Wybierz światło, a policzę czas i ISO.';
  const auto = [(s.mode === 'S' || s.mode === 'P') && fmt('f', e.f), (s.mode === 'A' || s.mode === 'P') && fmt('t', e.t), s.iso === 'auto' && `ISO ${e.iso}`].filter(Boolean);
  return (auto.length ? `Aparat sam dobierze mniej więcej ${auto.join(' i ')}.` : 'Wszystko ustawiasz ręcznie.') + (e.warn ? `<strong>${esc(e.warn)}</strong>` : '');
}

function draw() {
  const s = A.state, film = FILMS[s.film], last = A.steps.at(-1), cur = last ? last.changes : A.start?.changes || [];
  document.documentElement.style.setProperty('--film', film.c);
  $('meta[name=theme-color]').content = A.started ? film.c : '#0b5fa5';
  document.body.classList.toggle('started', A.started);
  $('#frame').hidden = !A.photo; $('#pick').classList.toggle('small', !!A.photo);
  $('#pickTitle').textContent = A.photo ? 'Inne zdjęcie' : 'Pokaż, co widzisz';
  $('#subjects').innerHTML = chips(Object.entries(SUBJECTS), A.ctx.subject, 'data-subject');
  const measured = A.ctx.ev100 != null;
  $('#lights').innerHTML = measured ? '' : chips(Object.entries(LIGHTS).map(([k, v]) => [k, v[0]]), A.ctx.light, 'data-light');
  $('#lightNote').textContent = measured ? `Jasność sceny odczytana ze zdjęcia: ${A.ctx.ev100.toFixed(1).replace('.', ',')} EV.` : 'Jakie jest światło?';
  const list = QUICK[A.ctx.subject] || QUICK.any;
  $('#quick').innerHTML = list.map(t => `<button type="button" class="chip" data-say="${esc(t)}">${esc(t)}</button>`).join('');
  $('#send').disabled = !!busy; $('#send').textContent = busy ? 'Myślę' : 'Podpowiedz';
  $('#mode').textContent = key ? 'Odpowiada Gemini' : 'Działa bez internetu. Włącz Gemini, żeby pisać dowolnie';
  if (!A.started) { $('#out').innerHTML = ''; return; }

  const vis = visible(s), groups = {}; vis.forEach(k => (groups[S[k].g] ??= []).push(k));
  const quick = [s.mode, vis.includes('f') && fmt('f', s.f), vis.includes('t') && fmt('t', s.t), s.iso === 'auto' ? `ISO Auto do ${s.isomax}` : `ISO ${s.iso}`, vis.includes('ev') && fmt('ev', s.ev)].filter(Boolean);
  $('#out').innerHTML = `
  <section class="box" aria-label="Zalecane ustawienia">
    <div class="boxtop"><h2>${esc(film.n)}</h2><p>${esc(film.d)}${film.fw ? '. Nie masz jej na pokrętle? Zaktualizuj oprogramowanie aparatu' : ''}</p></div>
    <div class="strip">${quick.map(x => `<span>${esc(x)}</span>`).join('')}</div>
  </section>
  <p class="est">${estimateText()}</p>
  <section id="now" aria-live="polite">
    ${busy ? '<p class="wait">Gemini ogląda zdjęcie i dobiera ustawienia.</p>' : ''}
    <h3>${last ? esc(last.by === 'hand' ? 'Zmienione ręcznie' : `„${last.text}”`) : A.ctx.fuji ? 'Względem ustawień z tego zdjęcia' : 'Na początek ustaw'}</h3>
    ${last?.warn ? `<p class="warn">${esc(last.warn)}</p>` : ''}${last?.reply ? `<p class="reply">${esc(last.reply)}</p>` : ''}
    ${cur.length ? `<ul class="changes">${cur.map(row).join('')}</ul>` : last ? '' : '<p class="reply">Nic nie trzeba zmieniać.</p>'}
    ${last ? '<button type="button" class="ghost" id="undo">Cofnij tę zmianę</button>' : ''}
  </section>
  <section class="all"><h3>Wszystkie ustawienia</h3><p class="hint">Masz w aparacie coś innego? Dotknij wartości i popraw.</p>
    ${Object.entries(groups).map(([g, ks]) => `<h4>${g}</h4><div class="rows">${ks.map(k => `<label class="set${s[k] !== S[k].d ? ' on' : ''}"><span>${esc(S[k].l)}</span><select data-key="${k}">${opts(k).map(o => `<option value="${esc(o)}" ${String(o) === String(s[k]) ? 'selected' : ''}>${esc(fmt(k, o))}</option>`).join('')}</select></label>`).join('')}</div>`).join('')}
  </section>
  ${A.steps.length > 1 ? `<section class="log"><h3>Wcześniej</h3><ol>${A.steps.slice(0, -1).map(x => `<li><b>${esc(x.text)}</b> ${esc(x.changes.map(c => `${S[c.k].l}: ${fmt(c.k, c.to)}`).join(', ') || 'bez zmian')}</li>`).join('')}</ol></section>` : ''}`;
  paint();
}

function paint() {
  if (!A.photo) return;
  if (img?.src !== A.photo) { img = new Image(); img.onload = paint; img.src = A.photo; return; }
  if (!img.complete || !img.naturalWidth) return;
  render($('#canvas'), img, showOriginal ? A.ref : A.state, A.ref);
  $('#view').textContent = showOriginal ? 'Pokaż podgląd' : 'Pokaż oryginał';
  $('#viewNote').textContent = showOriginal ? 'Oryginał' : 'Przybliżony podgląd ustawień';
}

// ---- zdarzenia ----
$('#file').addEventListener('change', e => { take(e.target.files[0]); e.target.value = ''; });
$('#camera').addEventListener('change', e => { take(e.target.files[0]); e.target.value = ''; });
async function take(file) {
  if (!file) return; $('#pick').classList.add('loading');
  try {
    const p = await load(file), fuji = stateFromExif(p.exif);
    A.photo = p.url; A.ctx = { ...A.ctx, stats: p.stats, ev100: exifEv(p.exif), fuji: !!fuji }; A.ref = fuji || defaults(); showOriginal = false;
    restart(); if (key) say('Zobacz zdjęcie i dobierz ustawienia startowe do tej sceny.');
  } catch { toast('Nie mogę otworzyć tego pliku. Wybierz zdjęcie JPG lub PNG (RAW i HEIC nie zadziałają).'); }
  finally { $('#pick').classList.remove('loading'); }
}
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); take(e.dataTransfer?.files[0]); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.subject) { A.ctx.subject = b.dataset.subject; restart(); }
  else if (b.dataset.light) { A.ctx.light = b.dataset.light; restart(); }
  else if (b.dataset.say) say(b.dataset.say);
  else if (b.id === 'undo') undo();
  else if (b.id === 'view') { showOriginal = !showOriginal; paint(); }
  else if (b.id === 'open') { $('#key').value = key; $('#prefs').value = prefs; openSettings(key); }
  else if (b.id === 'share') share();
  else if (b.id === 'new') { busy?.abort(); busy = null; A = fresh(); save(); draw(); $('#settings').close(); scrollTo(0, 0); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.key) setManual(t.dataset.key, t.value);
  if (t.dataset.done) { const i = +t.dataset.done; A.done = t.checked ? [...A.done, i] : A.done.filter(x => x !== i); save(); }
});
$('#ask').addEventListener('submit', e => { e.preventDefault(); const t = $('#text').value; if (!t.trim()) return $('#text').focus(); $('#text').value = ''; $('#text').blur(); say(t); });
$('#settingsForm').addEventListener('submit', async e => {
  e.preventDefault(); prefs = $('#prefs').value.trim().slice(0, 1200); store.set('prefs', prefs);
  const k = keyFrom($('#key').value);
  if (k === key) return $('#settings').close();
  if (k) { $('#keyState').textContent = 'Sprawdzam klucz.'; try { await testKey(k); } catch (err) { if (err.kind === 'key') return void ($('#keyState').textContent = 'Google odrzuca ten klucz. Skopiuj go jeszcze raz w całości.'); toast('Klucz zapisany, ale Gemini teraz nie odpowiada.'); } }
  key = k; store.set('key', key); $('#settings').close(); draw(); if (k) toast('Gemini włączone.');
});
$('#closeSettings').addEventListener('click', () => $('#settings').close());

function openSettings(value) { $('#key').value = value; $('#prefs').value = prefs; $('#keyState').textContent = ''; $('#shareBox').hidden = !key; $('#settings').showModal(); }
// Klucz jedzie po znaku #, a tej części adresu przeglądarka nie wysyła do żadnego serwera.
const keyFrom = text => { const m = text.trim().match(/^\S*#klucz=([\w.%~-]{20,300})$/); try { return m ? decodeURIComponent(m[1]) : text.trim(); } catch { return ''; } };
async function share() {
  const url = `${location.origin}${location.pathname}#klucz=${encodeURIComponent(key)}`;
  try {
    if (navigator.share) return void await navigator.share({ title: 'Nastawnik X-S20', url });
    await navigator.clipboard.writeText(url); $('#keyState').textContent = 'Link skopiowany.';
  } catch (e) { if (e.name !== 'AbortError') $('#keyState').textContent = 'Nie udało się udostępnić linku. Spróbuj w Chrome.'; }
}
/** Otwarcie prywatnego linku: zapisuje klucz i usuwa go z adresu. Istniejącego klucza nie podmienia bez pytania. */
function takeKey() {
  if (!location.hash.startsWith('#klucz=')) return;
  const k = keyFrom(location.hash); history.replaceState(null, '', location.pathname);
  if (!k || k.startsWith('#')) return toast('Ten link jest niepełny. Poproś o nowy.');
  if (key === k) return toast('Gemini jest już włączone.');
  if (key) { openSettings(k); $('#keyState').textContent = 'Ten link zawiera inny klucz. Naciśnij Zapisz, żeby go użyć.'; return; }
  key = k; store.set('key', key); draw(); toast('Gotowe, Gemini włączone. Zrób pierwsze zdjęcie.');
}
addEventListener('hashchange', takeKey);

try { localStorage.removeItem('fuji.pass'); } catch { /* ślad po dawnym połączeniu ze Spiżarnią */ }
draw(); takeKey();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
