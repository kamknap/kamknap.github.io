// Zasady doboru ustawień. Czyste funkcje: bez przeglądarki i bez sieci.
import { S, KEYS, LENS, F, ISO, T, FILMS, LIGHTS, opts, fmt } from './data.js';

const near = (list, v) => list.reduce((a, b) => Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const defaults = () => Object.fromEntries(KEYS.map(k => [k, S[k].d]));
export const isBW = s => !!FILMS[s.film].bw;

/** Największy otwór przysłony przy danej ogniskowej. */
export function widest(mm) {
  const w = LENS.wide, i = w.findIndex(p => p[0] >= mm);
  if (i <= 0) return w[i < 0 ? w.length - 1 : 0][1];
  const [a, fa] = w[i - 1], [b, fb] = w[i], f = fa + (fb - fa) * (mm - a) / (b - a);
  return F.find(x => x >= f - .05);
}

/** Zamienia dowolną wartość na taką, którą aparat naprawdę ma, albo zwraca undefined. */
export function coerce(k, v) {
  if (!S[k] || v == null || v === '') return;
  const o = opts(k);
  if (!Array.isArray(S[k].o)) {
    const t = String(v).trim().toLowerCase();
    return o.find(x => x.toLowerCase() === t) ?? o.find(x => String(S[k].o[x]).toLowerCase() === t);
  }
  if (k === 'iso' && /auto/i.test(v)) return 'auto';
  let t = String(v).trim().replace(',', '.').replace('−', '-').replace(/^f\/?/i, '').replace(/^(iso|dr)\s*/i, '');
  const fr = t.match(/^1\/(\d+(?:\.\d+)?)/);
  const n = fr ? 1 / fr[1] : parseFloat(t);
  if (!Number.isFinite(n)) return;
  const nums = o.filter(x => x !== 'auto');
  if (['f', 't', 'tmin', 'iso', 'isomax', 'dr'].includes(k)) return n > 0 ? near(nums, n) : undefined;
  return nums.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a);
}

/** Pilnuje ograniczeń aparatu i obiektywu. `locked` to klucze zmienione w tym kroku, mają pierwszeństwo. */
export function normalize(s, locked = []) {
  const n = { ...s }, has = k => locked.includes(k);
  if (n.f < widest(n.focal)) n.f = widest(n.focal);
  if (n.iso !== 'auto') {
    const need = n.dr === 400 ? 640 : n.dr === 200 ? 320 : 0;
    if (n.iso < need || (need && n.iso > 12800)) {
      if (has('iso') && !has('dr')) n.dr = n.iso > 12800 || n.iso < 320 ? 100 : 200;
      else n.iso = clamp(n.iso, need, 12800);
    }
  }
  if ((n.mode === 'S' || n.mode === 'M') && n.t < 1 / 4000 && n.shutter === 'ms') n.shutter = 'mses';
  return n;
}

export function visible(s) {
  return KEYS.filter(k => !(
    (k === 'kelvin' && s.wb !== 'kelvin') || ((k === 'isomax' || k === 'tmin') && s.iso !== 'auto') ||
    (k === 'tmin' && (s.mode === 'S' || s.mode === 'M')) || (k === 't' && (s.mode === 'A' || s.mode === 'P')) ||
    (k === 'f' && (s.mode === 'S' || s.mode === 'P')) || (k === 'ev' && s.mode === 'M' && s.iso !== 'auto') ||
    (isBW(s) && ['color', 'cce', 'ccb'].includes(k))));
}

export const diff = (a, b) => KEYS.filter(k => a[k] !== b[k]);

const ND = { none: 0, cpl: 1.5, nd8: 3, nd64: 6, nd1000: 10, mist: 0 };
export const sceneEv = ctx => ctx.ev100 ?? (LIGHTS[ctx.light] ? LIGHTS[ctx.light][1] : null);

/** Co aparat prawdopodobnie dobierze sam. null, gdy nie wiadomo, jak jasno jest. */
export function estimate(s, ctx) {
  const E0 = sceneEv(ctx); if (E0 == null) return null;
  const E = E0 - ND[s.filter] - s.ev, base = s.dr === 400 ? 640 : s.dr === 200 ? 320 : 160;
  const tFor = (f, iso) => f * f / (2 ** E * iso / 100), isoFor = (f, t) => 100 * f * f / (t * 2 ** E);
  let { f, t, iso } = s, warn = '';
  const auto = iso === 'auto';
  if (s.mode === 'P') f = clamp(near(F, E > 12 ? 8 : E > 8 ? 5.6 : 2.8), widest(s.focal), 22);
  if (s.mode === 'A' || s.mode === 'P') {
    t = tFor(f, auto ? base : iso);
    if (auto && t > s.tmin) { iso = clamp(isoFor(f, s.tmin), base, s.isomax); t = tFor(f, iso); } else if (auto) iso = base;
    const limit = s.shutter === 'ms' ? 1 / 4000 : 1 / 32000;
    if (t < limit * .8) warn = s.shutter === 'ms' ? 'Za jasno na tę przysłonę z migawką mechaniczną. Przełącz SHUTTER TYPE na mechaniczną + elektroniczną albo przymknij przysłonę.' : 'Za jasno na tę przysłonę. Przymknij ją albo załóż filtr ND.';
    if (t > 30) warn = 'Za ciemno: czas wyjdzie dłuższy niż 30 s. Otwórz przysłonę albo podnieś ISO.';
    else if (s.support === 'hand' && t > 1 / 15) warn = `Czas około ${fmt('t', near(T, t))} z ręki łatwo poruszyć, zwłaszcza gdy ktoś jest w kadrze. Oprzyj aparat albo podnieś limit ISO.`;
  } else {
    const W = widest(s.focal);
    if (s.mode === 'S') {
      f = Math.sqrt(t * 2 ** E * (auto ? base : iso) / 100);
      if (f < W) { f = W; if (auto) iso = isoFor(f, t); } else if (auto) iso = base;
      if (f > 22.5) { f = 22; warn = 'Przy tym czasie jest za jasno nawet na f/22. Skróć czas albo załóż filtr ND.'; }
    } else if (auto) iso = isoFor(f, t);
    if (auto && iso > s.isomax * 1.2) warn = 'Za ciemno na ten czas przy obecnym limicie ISO. Zdjęcie wyjdzie niedoświetlone.';
    if (auto && iso < base * .8 && !warn) warn = 'Za jasno na te wartości. Skróć czas albo przymknij przysłonę.';
    if (auto) iso = clamp(iso, base, s.isomax);
    if (!auto) {
      const off = Math.log2(isoFor(f, t) / iso);
      if (!warn && off > .8) warn = `Zdjęcie wyjdzie za ciemne o około ${Math.round(off)} EV.`;
      if (!warn && off < -.8) warn = `Zdjęcie wyjdzie za jasne o około ${Math.round(-off)} EV.`;
    }
  }
  return { f: near(F, f), t: near(T, t), iso: near(ISO, iso), warn };
}

/** Pierwsza propozycja na podstawie tematu, światła i pomiarów zdjęcia. */
export function recommend(ctx) {
  const s = defaults(), why = {}, p = ctx.stats, E = sceneEv(ctx);
  const set = (k, v, r) => { s[k] = v; if (r) why[k] = r; };
  const sub = ctx.subject || 'any', dim = E != null && E < 8;
  const base = {
    any: () => { set('f', dim ? 3.6 : 5.6, 'Ostry główny plan i wystarczająco dużo światła.'); set('film', 'reala', 'Wierne kolory bez przesady, dobry punkt wyjścia.'); },
    people: () => {
      set('focal', 50, 'Dłuższa ogniskowa nie zniekształca twarzy.'); set('f', 4.8, 'Pełny otwór przy 50 mm odcina tło.');
      set('tmin', 1 / 125, 'Ludzie się ruszają, dłuższy czas ich rozmaże.'); set('film', 'astia', 'Łagodnie pokazuje skórę.');
      set('detect', 'face', 'Aparat sam pilnuje ostrości na oku.'); set('af', 'C', 'Ostrość podąża za osobą.'); set('sh', -1, 'Jaśniejsze cienie na twarzy.');
    },
    land: () => {
      set('focal', 16, 'Szeroki kadr mieści więcej przestrzeni.'); set('f', 8, 'Ostro od pierwszego planu po horyzont.');
      set('film', 'velvia', 'Podbija zieleń i niebo.'); set('ccb', 'weak', 'Głębszy błękit nieba.');
      if (E == null || E >= 11) set('filter', 'cpl', 'Jeśli masz: przyciemni niebo i zdejmie odblaski z liści i wody.');
    },
    street: () => {
      set('focal', 23, 'Naturalna perspektywa, zbliżona do 35 mm na pełnej klatce.'); set('f', dim ? 3.6 : 8, dim ? 'Wpuszcza więcej światła.' : 'Duża głębia wybacza szybkie kadry.');
      set('tmin', 1 / 250, 'Zatrzymuje przechodniów.'); set('film', 'classicneg', 'Charakter ulicznej odbitki.');
      set('af', 'C'); set('area', 'zone', 'Łatwiej złapać coś, co się porusza.'); set('grain', 'weaksmall', 'Delikatna faktura filmu.');
    },
    motion: () => {
      set('mode', 'S', 'W ruchu najważniejszy jest czas.'); set('t', 1 / 1000, 'Zatrzymuje szybki ruch.'); set('focal', 50);
      set('isomax', 12800, 'Krótki czas potrzebuje zapasu ISO.'); set('af', 'C', 'Ostrość śledzi obiekt.'); set('area', 'wide', 'Aparat prowadzi obiekt po całym kadrze.');
    },
    detail: () => {
      set('focal', 35, 'Z bliska obiektyw rysuje tu wyraźniej niż przy 50 mm.'); set('f', 5.6, 'Detal ostry, tło miękkie.');
      set('tmin', 1 / 125, 'Z bliska widać każde drgnięcie ręki.'); set('film', 'provia', 'Naturalne, apetyczne kolory.'); set('color', 1);
    },
    inside: () => {
      set('focal', 16, 'Mieści więcej pomieszczenia.'); set('f', 4, 'Kompromis między światłem a ostrością w głębi.');
      set('film', 'pronegstd', 'Miękkie przejścia tonów.'); set('wb', 'white', 'Ogranicza żółty odcień lamp.'); set('sh', -1, 'Odsłania ciemne kąty.');
    },
    night: () => {
      set('focal', 16, 'Obiektyw jest tu najjaśniejszy.'); set('f', 2.8, 'Maksimum światła.'); set('tmin', 1 / 30, 'Stabilizacja udźwignie nieruchomą scenę.');
      set('isomax', 12800, 'Lepszy szum niż poruszone zdjęcie.'); set('ev', -.67, 'Noc ma zostać nocą, a neony nie mogą się wypalić.'); set('film', 'classicneg', 'Ładnie oddaje sztuczne światła.'); set('hi', -1, 'Chroni lampy i szyldy.');
    },
  }[sub]; base();
  if (p) {
    if (p.hi > .04) {
      const hard = p.hi > .12 && p.lo > .05;
      set('dr', hard ? 400 : 200, `Na zdjęciu ${Math.round(p.hi * 100)}% kadru jest wypalone, szerszy zakres to ogranicza.`);
      if (s.hi >= 0) set('hi', -1, 'Łagodniejsze przejścia w jasnych partiach.');
      if (s.ev === 0) set('ev', -.33, 'Zostawia zapas w światłach.');
    }
    if (p.lo > .2 && sub !== 'night' && s.sh >= 0) set('sh', -1, 'Dużo kadru ginie w czerni.');
    if (p.cast > .22 && s.wb === 'auto') set('wb', 'white', 'Zdjęcie ma wyraźny ciepły zafarb.');
  }
  if (E != null && E < 5 && s.isomax < 12800) set('isomax', 12800, 'Jest ciemno, 6400 może nie wystarczyć.');
  if (E != null && E > 12 && s.f < 4) set('shutter', 'mses', 'Przy tylu świetle 1/4000 s to za mało.');
  return { state: normalize(s), why };
}

const plain = t => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/,(?=\d)/g, '.');
const step = (k, v, n) => { const o = opts(k).filter(x => x !== 'auto'); return o[clamp(o.indexOf(v) + n, 0, o.length - 1)]; };

const FILM_WORDS = [['velvi', 'velvia'], ['provi', 'provia'], ['asti(a|e)', 'astia'], ['classic chrome', 'classicchrome'], ['reala', 'reala'], ['pro neg\\.? ?hi', 'proneghi'], ['pro neg', 'pronegstd'], ['classic neg|klasyczn\\w* negatyw', 'classicneg'], ['nostalgic', 'nostalgic'], ['bleach', 'bleach'], ['etern', 'eterna'], ['acros', 'acros'], ['sepi', 'sepia']];

/**
 * Rozumie zwykłe zdania po polsku. Zwraca zmiany z powodami albo `understood: false`.
 * Każda reguła dostaje kopię stanu, więc kilka uwag w jednym zdaniu się sumuje.
 */
export function adjust(state, text, ctx) {
  const q = plain(text), s = { ...state }, why = {}, notes = [], E = sceneEv(ctx);
  const k = /\b(troch|lekk|odrobin|minimaln|ciut)/.test(q) ? .5 : /\b(bardzo|mocno|duzo za|zdecydowanie|strasznie|o wiele)/.test(q) ? 1.5 : 1;
  let hit = false;
  const set = (key, v, r) => { v = coerce(key, v); hit = true; if (v !== undefined && v !== s[key]) { s[key] = v; why[key] = r; } };
  const add = (key, d, r) => set(key, s[key] + (key === 'ev' ? d * k : Math.abs(d) >= 1 && ['color', 'wbr', 'wbb'].includes(key) ? Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * k)) : d), r);
  const has = re => { const m = q.match(re); return m && !/\b(nie jest|juz nie|nie sa|nie ma)\s*$/.test(q.slice(0, m.index)) ? m : null; };
  const userSaid = 'Tak masz teraz ustawione.';

  // wartości podane wprost: „mam f/8”, „iso 800”, „1/250”, „35 mm”, „5600K”
  let m, given = [];
  const give = (key, v) => { set(key, v, userSaid); given.push(key); };
  if (m = q.match(/\bf ?\/? ?(\d+(?:\.\d+)?)\b/)) { give('f', m[1]); if (s.mode === 'S' || s.mode === 'P') set('mode', 'A', 'Tu sam wybierasz przysłonę.'); }
  if (m = q.match(/\biso ?(auto|\d{2,5})/)) give('iso', m[1]);
  if (m = q.match(/\b1\/(\d{1,5})\b/)) { give('t', `1/${m[1]}`); if (s.mode === 'A' || s.mode === 'P') set('mode', given.includes('f') ? 'M' : 'S', 'Tu sam wybierasz czas.'); }
  if (m = q.match(/\b(\d{2}) ?mm\b/)) give('focal', m[1]);
  if (m = q.match(/\b(\d{4,5}) ?k\b/)) { set('wb', 'kelvin', userSaid); give('kelvin', m[1]); }

  // kierunek ostrości i tła
  const wantsSoft = has(/rozmyt\w* (tlo|drugi plan)|(tlo|drugi plan)\w* (jest |sa )?(za ostr|zbyt ostr|przeszkadza|rozprasza)|rozmyj tlo|bokeh|mala glebi/);
  const wantsDeep = has(/wszystko (ma byc )?ostr|(tlo|drugi plan)\w* (jest )?(za bardzo rozmyt|nieostr|zbyt rozmyt|ma byc ostr)|wieksz\w* glebi|duz\w* glebi/);
  if (wantsSoft) {
    set('mode', 'A', 'W A sterujesz rozmyciem przez przysłonę.'); set('focal', 50, 'Najdłuższa ogniskowa najmocniej rozmywa tło.'); set('f', widest(50), 'Największy otwór przy 50 mm.');
    notes.push('Podejdź bliżej: obiektyw ostrzy od 24 cm. Im dalej od obiektu jest tło, tym mocniej się rozmyje.');
  } else if (wantsDeep) {
    set('mode', 'A', 'W A sterujesz głębią przez przysłonę.'); set('f', s.f >= 8 ? 11 : 8, 'Mniejszy otwór daje większą głębię. Powyżej f/11 obraz zaczyna mięknąć.'); if (s.focal > 23) set('focal', 23, 'Krótsza ogniskowa zwiększa głębię.');
  }

  const water = has(/jedwab|(gladk|rozmyt|mleczn)\w* (wod|fal|rzek|wodospad|morz)|(wod|wodospad)\w* (ma byc |zeby byl\w* )?(gladk|rozmyt|mleczn)|smug\w* swiat/);
  const stars = has(/gwiazd|drog\w* mleczn|astro/);
  const blur = !water && !wantsSoft && !wantsDeep && has(/rozmaz|porusz|zamroz|za szybk|ucieka|(dziec|pies|kot|samoch)\w* (sie )?(rusza|biega|biegnie|jedzie)/);
  if (water) {
    set('mode', 'S', 'Długi czas wygładza ruch.'); set('t', 1, 'Sekunda wystarczy, żeby woda się zlała.'); set('iso', s.dr === 400 ? 640 : s.dr === 200 ? 320 : 160, 'Najniższe ISO wydłuża czas.');
    set('dr', 100, 'Szerszy zakres wymusza wyższe ISO.'); set('iso', 160, 'Najniższe standardowe ISO.'); set('support', 'tripod', 'Sekundy nie utrzymasz z ręki.');
    if (E == null || E > 7) set('filter', E == null || E > 11 ? 'nd1000' : 'nd64', 'W dzień bez filtra szarego zdjęcie się wypali.');
  }
  if (stars) {
    set('mode', 'M', 'Światłomierz gubi się w ciemności.'); set('focal', 16, 'Najszerszy i najjaśniejszy koniec obiektywu.'); set('f', 2.8, 'Maksimum światła.'); set('t', 15, 'Dłużej gwiazdy zamienią się w kreski.'); set('iso', 3200, 'Wyciąga słabe gwiazdy.');
    set('dr', 100, 'Niepotrzebny w nocy.'); set('af', 'M', 'Autofokus nie złapie gwiazd. Ustaw ostrość na jasną gwiazdę w powiększeniu.'); set('support', 'tripod', 'Konieczny przy 15 s.'); set('filter', 'none', 'Każdy filtr zabiera światło.');
  }
  if (blur) {
    const fastNow = s.mode === 'S' || s.mode === 'M' ? s.t : Math.min(estimate(s, ctx)?.t ?? 1 / 125, 1 / 125);
    if (s.mode !== 'M') set('mode', 'S', 'Czas ma teraz pierwszeństwo.');
    set('t', fastNow / 4, 'Cztery razy krótszy czas zatrzymuje ruch.'); set('iso', 'auto', 'Aparat wyrówna jasność czułością.'); set('isomax', 12800, 'Zapas na krótki czas.'); if (ctx.subject !== 'land') set('af', 'C', 'Ostrość podąża za ruchem.');
  }
  if (!wantsDeep && !wantsSoft && has(/nieostr|ostrosc (nie|ucieka|lapie)|zle lapie|autofokus|\baf\b|zlapal\w* (tlo|ostrosc)/)) {
    set('area', s.area === 'single' ? 'zone' : 'single', s.area === 'single' ? 'Większe pole łatwiej trafić.' : 'Jeden punkt daje Ci pełną kontrolę nad miejscem ostrości.');
    if (['people', 'any', 'street'].includes(ctx.subject || 'any')) set('detect', 'face', 'Aparat znajdzie oko sam.');
    if (!blur) notes.push('Sprawdź też odległość: bliżej niż 24 cm obiektyw nie ustawi ostrości.');
  }

  // jasność
  const sky = has(/niebo|nieba|chmur|przepal|wypal|swiatla (sa )?(za|zbyt)/), shadow = has(/cieni|czern\w* (za|sa)|twarz\w* (jest |sa )?(za )?ciemn|pod swiatlo|pod slonce/);
  if (sky && /(przepal|wypal|bial|jasn|blad|brak|nie widac|szczegol|wybielon)/.test(q)) {
    set('dr', s.dr === 100 ? 200 : 400, 'Więcej szczegółów w jasnych partiach. Aparat podniesie ISO do ' + (s.dr === 100 ? 320 : 640) + '.');
    set('hi', s.hi - 1, 'Łagodniejsze światła.'); add('ev', -.33, 'Ratuje niebo przed wypaleniem.');
    if (/nieb|chmur/.test(q) && !['inside', 'night'].includes(ctx.subject) && s.filter === 'none') set('filter', 'cpl', 'Jeśli masz: przyciemnia niebo, najmocniej pod kątem prostym do słońca.');
  }
  if (shadow && !/cieni\w* (jest |sa )?(za )?jasn/.test(q)) {
    set('sh', s.sh - 1, 'Rozjaśnia cienie, nie ruszając reszty.'); if (s.dr === 100) set('dr', 200, 'Zapas w światłach, gdy rozjaśniasz cienie.');
    if (/twarz|pod swiatlo|pod slonce/.test(q)) { add('ev', .67, 'Jasne tło oszukuje pomiar.'); notes.push('Jeśli tło stanie się za jasne, użyj wbudowanej lampy jako doświetlenia.'); }
  } else if (!sky || !/jasn/.test(q)) {
    const bright = d => s.mode === 'M' && s.iso !== 'auto' ? set('iso', near(ISO, s.iso * 2 ** (d * k)), d > 0 ? 'Jaśniej bez zmiany czasu i przysłony.' : 'Ciemniej bez zmiany czasu i przysłony.') : add('ev', d, d > 0 ? 'Rozjaśnia całe zdjęcie.' : 'Przyciemnia całe zdjęcie.');
    if (!sky && !shadow && has(/ciemn|niedoswietl|jasniej|rozjasn/) && !/ciemniej|przyciemn/.test(q)) bright(.67);
    else if (!sky && has(/za jasn|zbyt jasn|przeswietl|ciemniej|przyciemn|jaskraw\w* swiat|(jest|wyszlo) (\w+ )?jasn/)) bright(-.67);
  }

  // kolor
  const skin = has(/skor|cer(a|y|e)\b/);
  if (has(/zielon\w* (odcien|zafarb|poswiat)|(za|zbyt) zielon|zielonkaw/)) { add('wbr', 1, 'Odejmuje zieleń.'); add('wbb', 1, 'Odejmuje zieleń.'); }
  else if (has(/(za|zbyt) (rozow|magent|fiolet)|rozowaw/)) { add('wbr', -1, 'Odejmuje magentę.'); add('wbb', -1, 'Odejmuje magentę.'); }
  else if (has(/zolt|pomarancz|za ciepl|zbyt ciepl|chlodniej|za czerwon/)) {
    if ((E != null && E < 8 || ctx.subject === 'inside') && s.wb === 'auto') set('wb', 'white', 'Ta wersja Auto usuwa żółty odcień lamp.');
    else { add('wbr', -1, 'Mniej czerwieni.'); add('wbb', 2, 'Więcej błękitu równoważy żółć.'); }
  } else if (has(/niebieskaw|(za|zbyt) (zimn|niebiesk|chlodn)|ciepl|zimn\w* kolor/)) {
    if (s.wb === 'white') set('wb', 'ambience', 'Ta wersja Auto zostawia ciepło światła.'); else { add('wbr', 2, 'Więcej czerwieni.'); add('wbb', -2, 'Mniej błękitu ociepla obraz.'); }
  }
  if (skin) { if (!['astia', 'pronegstd'].includes(s.film)) set('film', 'pronegstd', 'Najspokojniejsze odcienie skóry.'); set('color', s.color - 1, 'Mniej plam koloru na skórze.'); set('clarity', -2, 'Zmiękcza fakturę skóry.'); }
  const film = FILM_WORDS.find(([re]) => new RegExp(re).test(q));
  if (film) {
    if (new RegExp(`(bez|nie chce|nie lubie|nie podoba|zamiast) (mi sie )?(tej |ten )?\\w{0,8} ?(${film[0]})`).test(q)) set('film', film[1] === 'provia' ? 'classicchrome' : 'provia', 'Inna symulacja zamiast tej, której nie chcesz.');
    else set('film', film[1], 'Wybrana przez Ciebie.');
  } else if (has(/czarno.?bial|b&w|monochrom/)) set('film', ctx.subject === 'land' ? 'acrosr' : ctx.subject === 'people' ? 'acrosg' : 'acros', ctx.subject === 'land' ? 'Czerwony filtr mocno przyciemnia niebo.' : ctx.subject === 'people' ? 'Zielony filtr ładnie rysuje skórę.' : 'Najładniejsza czerń i biel w tym aparacie.');
  else if (has(/filmow|kinow/)) { set('film', 'eterna', 'Miękki, kinowy wygląd.'); set('sh', Math.min(4, s.sh + 1), 'Głębsze cienie równoważą płaski profil.'); }
  else if (has(/retro|analog|vintage|nostalg|klisz|star\w* (zdjec|film|foto)|klimat/)) { set('film', s.film === 'classicneg' ? 'nostalgic' : 'classicneg', 'Wygląd odbitki z negatywu.'); set('grain', 'weaklarge', 'Faktura filmu.'); add('wbr', 1, 'Lekko cieplej.'); add('wbb', -2, 'Lekko cieplej.'); }
  else if (has(/natural/)) { set('film', 'reala', 'Najwierniejsze kolory.'); set('color', 0, 'Bez dodatkowego nasycenia.'); set('cce', 'off', 'Bez dodatkowego wzmacniania kolorów.'); }

  if (!film && has(/krzykliw|przesycon|przejaskraw|kolor\w* (sa )?(za|zbyt) (mocn|intens|zyw)|mniej kolor|(za|zbyt) kolorow/)) { if (s.film === 'velvia') set('film', 'provia', 'Velvia z założenia mocno nasyca.'); else set('color', s.color - Math.max(1, Math.round(2 * k)), 'Mniejsze nasycenie.'); }
  else if (!skin && has(/nudn|bez zycia|szar\w*|wyblakl|wyprane|blad\w* kolor|kolor\w* (sa )?(za |zbyt )?(blad|slab)|zywsz|nasyc|wiecej kolor/)) {
    if (isBW(s)) set('film', 'provia', 'Wraca kolor.');
    else if (ctx.subject === 'land' && s.film !== 'velvia') set('film', 'velvia', 'Najmocniejsze kolory w aparacie.');
    else { set('color', s.color + Math.max(1, Math.round(2 * k)), 'Większe nasycenie.'); set('cce', s.cce === 'off' ? 'weak' : 'strong', 'Głębsze odcienie w mocnych kolorach.'); }
  }

  // kontrast i szczegóły
  if (has(/plask|brak\w* kontrast|malo kontrast|(wiecej|wiekszy) kontrast|mdl|zamglon|mgl/)) { set('hi', s.hi + 1, 'Mocniejsze światła.'); set('sh', s.sh + 1, 'Głębsze cienie.'); if (/mgl/.test(q)) set('clarity', 2, 'Przebija mgiełkę. Zapis każdego zdjęcia trwa chwilę dłużej.'); }
  else if (has(/(za|zbyt) (duz\w* |mocn\w* |bardzo )?kontrast|mniej\w* kontrast|za ostre swiatlo|twarde swiatlo/)) { set('hi', s.hi - 1, 'Łagodniejsze światła.'); set('sh', s.sh - 1, 'Jaśniejsze cienie.'); }
  if (has(/szum|zaszum|(za|zbyt) (duzo |mocne )?ziarn|ziarnist|bez ziarna|mniej ziarna/)) {
    set('grain', 'off', 'Efekt ziarna dokłada się do szumu.');
    if (/szum|ziarnist/.test(q)) {
      if (s.iso === 'auto') set('isomax', step('isomax', s.isomax, -1), 'Niższy limit ISO, mniej szumu.'); else set('iso', near(ISO, s.iso / 2), 'Niższe ISO, mniej szumu.');
      if (s.mode === 'A') set('f', widest(s.focal), 'Więcej światła, więc niższe ISO.');
      if (s.dr > 100) set('dr', s.dr / 2, 'Szeroki zakres podnosi minimalne ISO.'); set('nr', s.nr + 1, 'Trochę mocniejsze odszumianie.');
      notes.push('Jeśli scena stoi w miejscu, oprzyj aparat i pozwól na dłuższy czas. To da więcej niż odszumianie.');
    }
  } else if (has(/ziarn/)) set('grain', s.grain === 'off' ? 'weaksmall' : 'strongsmall', 'Faktura filmu.');
  if (!wantsDeep && !blur && has(/(za malo|malo|brak) (szczegol|detal)|wyostrz|ostrzej\w*|(za|zbyt) miekk/)) { set('sharp', s.sharp + 1, 'Wyraźniejsze krawędzie.'); set('nr', s.nr - 2, 'Odszumianie zjada szczegóły.'); }
  else if (has(/przeostrz|(za|zbyt) cyfrow|sztuczn|plastik/)) { set('sharp', s.sharp - 2, 'Mniej cyfrowe krawędzie.'); set('nr', -4, 'Zostawia naturalną fakturę.'); }

  // technika
  if (has(/odbic|odblask|refleks|szyb/)) { set('filter', 'cpl', 'Zdejmuje odbicia ze szkła i wody, ale nie z metalu.'); notes.push('Obracaj filtr polaryzacyjny, aż odbicie zniknie. Najmocniej działa, gdy patrzysz na szybę lub wodę pod kątem. Bez filtra zmień miejsce albo przystaw obiektyw do szyby.'); }
  if (has(/pask|\bpas(y|ow|ami)\b|migot|migocz|flicker|banding/)) { set('shutter', 'ms', 'Elektroniczna migawka daje pasy pod lampami LED.'); set('mode', 'S', 'Czas trzeba zgrać z siecią.'); set('t', 1 / 100, 'W sieci 50 Hz lampy migoczą 100 razy na sekundę.'); }
  if (has(/za (szerok|daleko)|przybliz|blizej/) && !wantsSoft) set('focal', Math.min(50, Math.round(s.focal * 1.5)), 'Ciaśniejszy kadr.');
  else if (has(/nie (miesci|mieszcz)|za (wask|ciasn|blisko)|szerzej/)) set('focal', Math.max(16, Math.round(s.focal / 1.5)), 'Szerszy kadr.');
  if (state.focal === 16 && has(/nie (miesci|mieszcz)|za (wask|ciasn|blisko)|szerzej/)) notes.push('16 mm to najszerszy kadr tego obiektywu. Cofnij się, obróć aparat do pionu albo użyj panoramy z menu przycisku DRIVE.');
  if (has(/(nie mam|bez) (zadn\w* )?(filtr|polar|nd\b)/) || /nie mam (zadn\w* )?(filtr|polar|nd\b)/.test(q)) { set('filter', 'none', 'Bez filtra.'); if (s.mode === 'S' && s.t >= .5) { set('f', 22, ''); set('t', 1 / 8, 'Najdłuższy czas, jaki ma sens bez filtra szarego.'); } }
  if (/nie mam statyw|bez statyw/.test(q)) { set('support', 'hand', 'Bez statywu.'); if (s.t > 1 / 15) set('t', 1 / 15, 'Tyle stabilizacja zwykle utrzyma z ręki.'); }

  const out = normalize(s, Object.keys(why));
  for (const key of diff(s, out)) why[key] ??= key === 'f' ? `Przy ${out.focal} mm obiektyw nie otwiera się szerzej.` : key === 'shutter' ? 'Mechaniczna migawka kończy się na 1/4000 s.' : 'Wymaga tego zakres dynamiczny.';
  const changed = diff(state, out);
  return { state: out, why, notes, changed, understood: hit };
}

/** Przyjmuje odpowiedź Gemini i przepuszcza tylko to, co aparat potrafi. */
export function applyChanges(state, changes) {
  const s = { ...state }, why = {};
  for (const c of Array.isArray(changes) ? changes : []) {
    const v = coerce(c?.key, c?.value); if (v === undefined) continue;
    s[c.key] = v; why[c.key] = String(c.why || '').slice(0, 220);
  }
  const out = normalize(s, Object.keys(why));
  return { state: out, why, changed: diff(state, out) };
}
