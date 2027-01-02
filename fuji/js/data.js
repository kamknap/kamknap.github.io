// Wszystko, co aplikacja wie o X-S20 i XF 16-50 mm f/2.8-4.8. Zakresy pochodzą z instrukcji aparatu.
export const CAMERA = 'Fujifilm X-S20';
export const LENS = { name: 'XF 16-50 mm f/2.8-4.8', min: 16, max: 50, closest: 0.24, thread: 58,
  // największy otwór przy danej ogniskowej; pomiędzy punktami liczony liniowo
  wide: [[16, 2.8], [18, 3], [23, 3.3], [35, 3.9], [50, 4.8]] };

export const F = [2.8, 3.2, 3.6, 4, 4.5, 4.8, 5, 5.6, 6.4, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
export const ISO = [80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800, 25600, 51200];
const fast = [1.3, 1.6, 2, 2.5, 3, 4, 5, 6, 8, 10, 13, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 13000, 16000, 20000, 25000, 32000];
export const T = [30, 25, 20, 15, 13, 10, 8, 6, 5, 4, 3, 2.5, 2, 1.6, 1.3, 1, ...fast.map(x => 1 / x)];

// c: kolor pudełka, p: przybliżony podgląd [nasycenie, kontrast, [cienie RGB], [światła RGB]]
export const FILMS = {
  provia: { n: 'Provia', m: 'PROVIA/STANDARD', c: '#0b5fa5', d: 'Neutralna, do wszystkiego', p: [1.08, 1.06, [0, 0, 0], [0, 0, 0]] },
  velvia: { n: 'Velvia', m: 'Velvia/VIVID', c: '#0f743b', d: 'Mocne kolory, krajobraz i natura', p: [1.42, 1.2, [0, 0, 0], [0, 0, 0]] },
  astia: { n: 'Astia', m: 'ASTIA/SOFT', c: '#b0436a', d: 'Żywa, ale łagodna dla skóry', p: [1.12, .97, [2, 0, 2], [2, 0, 0]] },
  classicchrome: { n: 'Classic Chrome', m: 'CLASSIC CHROME', c: '#566570', d: 'Stonowana, reporterska', p: [.78, 1.12, [0, 2, 4], [2, 0, -4]] },
  reala: { n: 'Reala Ace', m: 'REALA ACE', c: '#17757c', d: 'Wierne kolory, wyraźna tonalność', fw: true, p: [1, 1.1, [0, 1, 0], [0, 0, 0]] },
  pronegstd: { n: 'Pro Neg. Std', m: 'PRO Neg. Std', c: '#775789', d: 'Miękkie portrety', p: [.86, .92, [2, 2, 2], [0, 0, 0]] },
  proneghi: { n: 'Pro Neg. Hi', m: 'PRO Neg. Hi', c: '#5f4596', d: 'Portrety z większym kontrastem', p: [.9, 1.06, [0, 0, 0], [0, 0, 0]] },
  classicneg: { n: 'Classic Neg.', m: 'CLASSIC Neg.', c: '#b3362b', d: 'Odbitka z lat 90., głębia i kontrast', p: [.94, 1.2, [-4, 4, 4], [6, 0, -4]] },
  nostalgic: { n: 'Nostalgic Neg.', m: 'NOSTALGIC Neg.', c: '#a05208', d: 'Bursztynowe światła, album sprzed lat', p: [1.02, 1, [4, 0, 0], [12, 4, -14]] },
  eterna: { n: 'Eterna', m: 'ETERNA/CINEMA', c: '#2d5560', d: 'Filmowa, miękka, przygaszona', p: [.72, .84, [3, 5, 6], [0, 0, 0]] },
  bleach: { n: 'Bleach Bypass', m: 'ETERNA BLEACH BYPASS', c: '#65655a', d: 'Mało koloru, dużo kontrastu', p: [.42, 1.34, [0, 0, 0], [0, 0, 0]] },
  acros: { n: 'Acros', m: 'ACROS', c: '#1c1c1c', bw: [.3, .59, .11], d: 'Czerń i biel z drobnym ziarnem', p: [0, 1.15, [0, 0, 0], [0, 0, 0]] },
  acrosye: { n: 'Acros + Ye', m: 'ACROS, filtr Ye', c: '#1c1c1c', bw: [.42, .55, .03], d: 'Czerń i biel, lekko ciemniejsze niebo', p: [0, 1.18, [0, 0, 0], [0, 0, 0]] },
  acrosr: { n: 'Acros + R', m: 'ACROS, filtr R', c: '#1c1c1c', bw: [.75, .22, .03], d: 'Czerń i biel, dramatyczne niebo', p: [0, 1.22, [0, 0, 0], [0, 0, 0]] },
  acrosg: { n: 'Acros + G', m: 'ACROS, filtr G', c: '#1c1c1c', bw: [.18, .74, .08], d: 'Czerń i biel, ładna skóra', p: [0, 1.12, [0, 0, 0], [0, 0, 0]] },
  mono: { n: 'Monochrome', m: 'MONOCHROME', c: '#484848', bw: [.3, .59, .11], d: 'Zwykła czerń i biel', p: [0, 1.04, [0, 0, 0], [0, 0, 0]] },
  sepia: { n: 'Sepia', m: 'SEPIA', c: '#765231', bw: [.3, .59, .11], d: 'Brązowy ton starej fotografii', p: [0, 1, [14, 4, -10], [14, 2, -26]] },
};

const IQ = 'MENU, zakładka IQ (jakość obrazu): ';
const sign = v => v > 0 ? `+${v}`.replace('.', ',') : `${v}`.replace('.', ',').replace('-', '−');
const third = v => { const a = Math.abs(v), w = Math.floor(a + .01), r = Math.round((a - w) * 3); return (v < 0 ? '−' : v > 0 ? '+' : '') + ([w || (r ? '' : '0'), r ? `${r}/3` : ''].filter(Boolean).join(' ')) + ' EV'; };
const range = (a, b, s) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(2));
export const fmtT = t => t >= .95 ? `${String(t).replace('.', ',')} s` : t > 1 / 3 + .01 ? `${t.toFixed(1).replace('.', ',')} s` : `1/${Math.round(1 / t)} s`;
const ofi = { off: 'Wył.', weak: 'Słabe', strong: 'Mocne' };

// g: grupa, o: dozwolone wartości (tablica albo mapa z nazwami), d: wartość startowa, w: gdzie to ustawić
export const S = {
  mode: { l: 'Tryb', g: 'Ekspozycja', d: 'A', o: { P: 'P, automatyka', A: 'A, wybierasz przysłonę', S: 'S, wybierasz czas', M: 'M, pełna kontrola' }, w: 'Pokrętło trybów na górze aparatu' },
  focal: { l: 'Ogniskowa', g: 'Ekspozycja', d: 23, o: range(16, 50, 1), f: v => `${v} mm`, w: 'Pierścień zoomu na obiektywie' },
  f: { l: 'Przysłona', g: 'Ekspozycja', d: 5.6, o: F, f: v => `f/${String(v).replace('.', ',')}`, w: 'Pierścień przysłony na obiektywie; gdy przełącznik stoi na A, przednie pokrętło' },
  t: { l: 'Czas', g: 'Ekspozycja', d: 1 / 250, o: T, f: fmtT, w: 'W trybie S przednie pokrętło, w trybie M tylne' },
  iso: { l: 'ISO', g: 'Ekspozycja', d: 'auto', o: ['auto', ...ISO], f: v => v === 'auto' ? 'Auto' : String(v), w: 'Przycisk ISO na górze, potem tylne pokrętło' },
  isomax: { l: 'Auto ISO: limit', g: 'Ekspozycja', d: 6400, o: [400, 800, 1600, 3200, 6400, 12800], w: 'MENU, zakładka fotografowania: ISO AUTO SETTING, MAX. SENSITIVITY' },
  tmin: { l: 'Auto ISO: najdłuższy czas', g: 'Ekspozycja', d: 1 / 60, o: [30, 60, 125, 250, 500].map(x => 1 / x), f: fmtT, w: 'MENU, zakładka fotografowania: ISO AUTO SETTING, MIN. SHUTTER SPEED' },
  ev: { l: 'Korekta ekspozycji', g: 'Ekspozycja', d: 0, o: range(-15, 15, 1).map(x => +(x / 3).toFixed(2)), f: third, w: 'Tylne pokrętło' },
  meter: { l: 'Pomiar światła', g: 'Ekspozycja', d: 'multi', o: { multi: 'Cały kadr (MULTI)', center: 'Środek (CENTER)', spot: 'Punkt (SPOT)' }, w: 'MENU, zakładka fotografowania: PHOTOMETRY' },

  film: { l: 'Symulacja filmu', g: 'Kolor', d: 'provia', o: Object.fromEntries(Object.entries(FILMS).map(([k, v]) => [k, v.n])), w: 'Lewe pokrętło Fn na górze' },
  wb: { l: 'Balans bieli', g: 'Kolor', d: 'auto', o: { auto: 'Auto', white: 'Auto, priorytet bieli', ambience: 'Auto, priorytet nastroju', daylight: 'Światło dzienne', shade: 'Cień', fluor1: 'Świetlówka 1', fluor2: 'Świetlówka 2', fluor3: 'Świetlówka 3', tungsten: 'Żarówka', kelvin: 'Temperatura barwowa' }, w: IQ + 'WHITE BALANCE' },
  kelvin: { l: 'Temperatura', g: 'Kolor', d: 5500, o: range(2500, 10000, 100), f: v => `${v} K`, w: IQ + 'WHITE BALANCE, COLOR TEMPERATURE' },
  wbr: { l: 'Przesunięcie R (czerwień)', g: 'Kolor', d: 0, o: range(-9, 9, 1), f: sign, w: IQ + 'WHITE BALANCE, po wyborze trybu przesuń punkt joystickiem' },
  wbb: { l: 'Przesunięcie B (błękit)', g: 'Kolor', d: 0, o: range(-9, 9, 1), f: sign, w: IQ + 'WHITE BALANCE, po wyborze trybu przesuń punkt joystickiem' },
  color: { l: 'Nasycenie', g: 'Kolor', d: 0, o: range(-4, 4, 1), f: sign, w: IQ + 'COLOR' },
  cce: { l: 'Color Chrome Effect', g: 'Kolor', d: 'off', o: ofi, w: IQ + 'COLOR CHROME EFFECT' },
  ccb: { l: 'Color Chrome FX Blue', g: 'Kolor', d: 'off', o: ofi, w: IQ + 'COLOR CHROME FX BLUE' },

  dr: { l: 'Zakres dynamiczny', g: 'Światła i cienie', d: 100, o: [100, 200, 400], f: v => `DR${v}`, w: IQ + 'DYNAMIC RANGE' },
  hi: { l: 'Światła (H)', g: 'Światła i cienie', d: 0, o: range(-2, 4, .5), f: sign, w: IQ + 'TONE CURVE, HIGHLIGHTS' },
  sh: { l: 'Cienie (S)', g: 'Światła i cienie', d: 0, o: range(-2, 4, .5), f: sign, w: IQ + 'TONE CURVE, SHADOWS' },
  clarity: { l: 'Przejrzystość', g: 'Światła i cienie', d: 0, o: range(-5, 5, 1), f: sign, w: IQ + 'CLARITY' },

  grain: { l: 'Ziarno', g: 'Szczegóły', d: 'off', o: { off: 'Wył.', weaksmall: 'Słabe, drobne', weaklarge: 'Słabe, grube', strongsmall: 'Mocne, drobne', stronglarge: 'Mocne, grube' }, w: IQ + 'GRAIN EFFECT' },
  sharp: { l: 'Ostrość obrazu', g: 'Szczegóły', d: 0, o: range(-4, 4, 1), f: sign, w: IQ + 'SHARPNESS' },
  nr: { l: 'Odszumianie', g: 'Szczegóły', d: 0, o: range(-4, 4, 1), f: sign, w: IQ + 'HIGH ISO NR' },

  af: { l: 'Autofokus', g: 'Ustawianie ostrości', d: 'S', o: { S: 'AF-S, nieruchomy obiekt', C: 'AF-C, obiekt w ruchu', M: 'MF, ręcznie' }, w: 'MENU, zakładka AF/MF: FOCUS MODE' },
  area: { l: 'Pole ostrości', g: 'Ustawianie ostrości', d: 'single', o: { single: 'Jeden punkt', zone: 'Strefa', wide: 'Szerokie, ze śledzeniem' }, w: 'MENU, zakładka AF/MF: AF MODE' },
  detect: { l: 'Wykrywanie', g: 'Ustawianie ostrości', d: 'off', o: { off: 'Wył.', face: 'Twarz i oczy', animal: 'Zwierzęta', bird: 'Ptaki', car: 'Samochody', bike: 'Motocykle i rowery', plane: 'Samoloty', train: 'Pociągi' }, w: 'MENU, zakładka AF/MF: FACE/EYE DETECTION lub SUBJECT DETECTION' },
  shutter: { l: 'Migawka', g: 'Technika', d: 'ms', o: { ms: 'Mechaniczna', es: 'Elektroniczna', mses: 'Mechaniczna + elektroniczna' }, w: 'MENU, zakładka fotografowania: SHUTTER TYPE' },
  support: { l: 'Trzymanie aparatu', g: 'Technika', d: 'hand', o: { hand: 'Z ręki, stabilizacja włączona', tripod: 'Statyw, samowyzwalacz 2 s' }, w: 'SELF-TIMER w MENU, zakładka fotografowania' },
  filter: { l: 'Filtr na obiektyw', g: 'Technika', d: 'none', o: { none: 'Bez filtra', cpl: 'Polaryzacyjny (CPL)', nd8: 'Szary ND8', nd64: 'Szary ND64', nd1000: 'Szary ND1000', mist: 'Zmiękczający (Black Mist)' }, w: 'Gwint 58 mm z przodu obiektywu' },
};
export const KEYS = Object.keys(S);
export const opts = k => Array.isArray(S[k].o) ? S[k].o : Object.keys(S[k].o);
export const fmt = (k, v) => S[k].f ? S[k].f(v) : Array.isArray(S[k].o) ? String(v) : S[k].o[v];

export const SUBJECTS = { any: 'Cokolwiek', people: 'Ludzie', land: 'Krajobraz', street: 'Ulica', motion: 'Ruch i sport', detail: 'Detal i jedzenie', inside: 'Wnętrze', night: 'Noc' };
// przybliżona jasność sceny w EV dla ISO 100, gdy zdjęcie nie ma danych EXIF
export const LIGHTS = { sun: ['Pełne słońce', 15], cloud: ['Chmury', 12.5], shade: ['Cień, złota godzina', 10.5], indoor: ['Wnętrze', 6.5], dark: ['Ciemno', 3] };

// gotowe uwagi pod polem tekstowym, zależnie od tematu
export const QUICK = {
  any: ['Za ciemne', 'Za jasne', 'Niebo przepalone', 'Rozmazane', 'Chcę rozmyte tło', 'Kolory za żółte', 'Nudne kolory', 'Za dużo szumu', 'Coś w stylu starej kliszy', 'Czarno-białe'],
  people: ['Twarz za ciemna', 'Chcę rozmyte tło', 'Brzydki kolor skóry', 'Rozmazane', 'Ostrość nie trafia', 'Za jasne', 'Kolory za żółte', 'Za dużo szumu'],
  land: ['Niebo przepalone', 'Nudne kolory', 'Cienie za ciemne', 'Zamglone', 'Gładka woda', 'Odbicia w wodzie', 'Wszystko ma być ostre', 'Czarno-białe'],
  motion: ['Rozmazane', 'Ostrość nie trafia', 'Za ciemne', 'Za dużo szumu', 'Za jasne'],
  inside: ['Kolory za żółte', 'Okno przepalone', 'Za ciemne', 'Pasy na zdjęciu', 'Za dużo szumu', 'Nie mieści się w kadrze'],
  night: ['Za dużo szumu', 'Za ciemne', 'Neony przepalone', 'Rozmazane', 'Chcę gwiazdy', 'Smugi świateł'],
};
