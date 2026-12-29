// Rysunki: cztery postacie z minami i znaki kolorów. Wszystko własne, w SVG.
const INK = '#2a1a22', GOLD = '#d9a05b';
const heart = (x, y, r, f = '#e0244f') => `<path d="M${x} ${y + r}C${x - r * 1.6} ${y - r * .1} ${x - r * .8} ${y - r * 1.2} ${x} ${y - r * .35}C${x + r * .8} ${y - r * 1.2} ${x + r * 1.6} ${y - r * .1} ${x} ${y + r}Z" fill="${f}"/>`;
const line = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
// k: { a, b, y, r } oczy, my: wysokość pyszczka, ink: kolor kresek, eye: zwykłe oczy, base: zwykły pyszczek, lid: kolor powieki
function eyes(m, k) {
  const { a, b, y, r, ink } = k, two = f => f(a, 1) + f(b, -1);
  const arc = d => two(x => line(`M${x - r} ${y}Q${x} ${y + d} ${x + r} ${y}`, ink, 4.5));
  const brow = c => two((x, d) => line(`M${x - (r + 3) * d} ${y - r - 6}L${x + (r + 1) * d} ${y - r + 3}`, c, 5.5));
  const glow = c => two(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .35}" fill="${INK}"/>`);
  switch (m) {
    case 'smiech': return arc(-r * 1.7);
    case 'sen': case 'krol': return arc(r * 1.3);
    case 'serce': return two(x => heart(x, y, r * 1.15));
    case 'placz': return k.eye + two((x, d) => `<path d="M${x - 4 * d} ${y + r * .8}q-6 11 0 13q6-2 0-13Z" fill="#6fc3f2" stroke="#fff" stroke-width="1.2"/>`);
    case 'zly': return k.eye + brow('#c3123f');
    case 'szok': return two(x => `<circle cx="${x}" cy="${y}" r="${r * 1.2}" fill="#fff" stroke="#7a5560" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * .4}" fill="${INK}"/>`);
    case 'diabel': return glow('#ff3b30') + brow('#5a0d16');
    case 'furia': return glow('#fff27a') + brow('#4a0610');
    case 'cool': return `<path d="M${a - r - 5} ${y - 7}H${b + r + 5}L${b + r + 1} ${y + 7}Q${b} ${y + 13} ${b - r - 1} ${y + 5}L${b - r - 4} ${y - 2}H${a + r + 4}L${a + r + 1} ${y + 5}Q${a} ${y + 13} ${a - r - 1} ${y + 7}Z" fill="#1a1016" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"/>` + line(`M${a - r + 1} ${y + 3}l6-7M${b - r + 1} ${y + 3}l6-7`, '#fff', 2);
    case 'foch': return two(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#7a5560" stroke-width="1.5"/><circle cx="${x + r * .45}" cy="${y + 2}" r="${r * .45}" fill="${INK}"/><path d="M${x - r - 1.5} ${y + .5}A${r + 1.5} ${r + 1.5} 0 0 1 ${x + r + 1.5} ${y + .5}Z" fill="${k.lid}" stroke="${ink}" stroke-width="2"/>`);
    case 'glodny': return two(x => `<circle cx="${x}" cy="${y}" r="${r * 1.1}" fill="${INK}" stroke="${ink}" stroke-width="1.5"/><circle cx="${x + r * .3}" cy="${y - r * .35}" r="${r * .42}" fill="#fff"/><circle cx="${x - r * .4}" cy="${y + r * .4}" r="${r * .22}" fill="#fff"/>`);
  }
  return k.eye;
}
function mouth(m, k) {
  const y = k.my, open = `<path d="M37 ${y}Q50 ${y + 5} 63 ${y}Q61 ${y + 16} 50 ${y + 16}Q39 ${y + 16} 37 ${y}Z" fill="#8d2436"/>`;
  switch (m) {
    case 'smiech': case 'serce': return open + `<path d="M43 ${y + 13}Q50 ${y + 6} 57 ${y + 13}Q50 ${y + 17} 43 ${y + 13}Z" fill="#ee7f88"/>`;
    case 'placz': case 'zly': return line(`M40 ${y + 10}Q50 ${y + 1} 60 ${y + 10}`, k.ink, 3.4);
    case 'szok': return `<ellipse cx="50" cy="${y + 8}" rx="5.5" ry="7" fill="#8d2436"/>`;
    case 'diabel': return `<path d="M33 ${y}Q50 ${y + 9} 67 ${y}Q63 ${y + 14} 50 ${y + 14}Q37 ${y + 14} 33 ${y}Z" fill="#4a0610"/><path d="M38 ${y + 2}l3 6 3-4.500zM62 ${y + 2}l-3 6-3-4.500z" fill="#fff"/>`;
    case 'furia': return `<rect x="36" y="${y + 1}" width="28" height="13" rx="4" fill="#fff" stroke="#4a0610" stroke-width="2.6"/>` + line(`M43 ${y + 1}v13M50 ${y + 1}v13M57 ${y + 1}v13M36 ${y + 7.5}h28`, '#4a0610', 2);
    case 'cool': return line(`M40 ${y + 6}Q53 ${y + 11} 62 ${y + 1}`, k.ink, 3.4);
    case 'foch': return line(`M43 ${y + 8}Q52 ${y + 3} 60 ${y + 8}`, k.ink, 3.4);
    case 'glodny': return open + `<path d="M41 ${y + 9}Q50 ${y + 4} 59 ${y + 9}L58 ${y + 20}Q52 ${y + 26} 47 ${y + 19}Z" fill="#ee7f88"/><path d="M63 ${y + 4}q-5 11 0 14q6-3 0-14Z" fill="#9ad8f7"/>`;
  }
  return k.base;
}
const back = m => m === 'diabel' ? `<path d="M30 32Q12 22 20 2Q26 16 42 20ZM70 32Q88 22 80 2Q74 16 58 20Z" fill="#d1122f" stroke="#7a0a1c" stroke-width="1.5"/>` : '';
function extra(m) {
  if (m === 'sen') return line('M76 6h11l-11 12h11M90 22h7l-7 8h7', '#8a5fb0', 3.4);
  if (m === 'furia') return `<g fill="#fff" stroke="#d9c3c6" stroke-width="1">${[[8, 14, 6], [15, 7, 7], [92, 14, 6], [85, 7, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
  if (m === 'krol') return `<path d="M29 25L25 3L39 13L50 0L61 13L75 3L71 25Q50 19 29 25Z" fill="#f0c05e" stroke="#a86a2c" stroke-width="1.8" stroke-linejoin="round"/><circle cx="50" cy="14" r="3.4" fill="#e0244f"/><circle cx="35" cy="17" r="2.300" fill="#fff"/><circle cx="65" cy="17" r="2.300" fill="#fff"/>`;
  return '';
}
const wrap = s => `<svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
const band = (y, c) => `<path d="M23 ${y - 3}Q50 ${y + 19} 77 ${y - 3}L73 ${y - 13}H27Z" fill="${c}"/><circle cx="50" cy="93" r="5.500" fill="${GOLD}"/>`;
const shine = (a, b, y, r) => `<circle cx="${a + r * .3}" cy="${y - r * .35}" r="${r * .26}" fill="#fff"/><circle cx="${b + r * .3}" cy="${y - r * .35}" r="${r * .26}" fill="#fff"/>`;

export function husky(m = '') {
  const red = m === 'furia', f = red ? '#a3142a' : '#5b6a84', d = red ? '#7d0b1e' : '#46536b', w = red ? '#ff5a52' : '#fff';
  const k = { a: 34, b: 66, y: 49, r: 8, my: 70, ink: INK, lid: '#cfd6e2',
    eye: [34, 66].map(x => `<ellipse cx="${x}" cy="49" rx="7" ry="7.5" fill="${INK}"/><circle cx="${x}" cy="49" r="5.600" fill="#6fc3f2"/><circle cx="${x}" cy="49" r="2.700" fill="${INK}"/>`).join('') + shine(34, 66, 49, 7),
    base: '<path d="M44 72Q50 90 56 72Z" fill="#ee7f88"/>' + line('M50 66V71M50 71Q43 77 37 71M50 71Q57 77 63 71', INK, 2.6) };
  return wrap(`${band(87, '#ff6fa8')}
<path d="M17 47L18 7Q19 3 23 6L45 25Z" fill="${d}"/><path d="M83 47L82 7Q81 3 77 6L55 25Z" fill="${d}"/><path d="M23 34L24 15L37 26Z" fill="#f0b9bd"/><path d="M77 34L76 15L63 26Z" fill="#f0b9bd"/>${back(m)}
<path d="M50 19C28 19 13 33 11 53C10 61 16 66 21 70C28 84 40 89 50 89C60 89 72 84 79 70C84 66 90 61 89 53C87 33 72 19 50 19Z" fill="${f}"/>
<path d="M50 39C47 31 42 28 36 28C27 29 22 38 22 48C16 50 13 55 13 59C16 66 20 68 23 71C30 83 41 87 50 87C59 87 70 83 77 71C80 68 84 66 87 59C87 55 84 50 78 48C78 38 73 29 64 28C58 28 53 31 50 39Z" fill="${w}"/><path d="M50 21L46 38Q50 46 54 38Z" fill="${d}"/>
${['', 'smiech', 'serce', 'placz', 'sen'].includes(m) ? line('M27 38Q33 32 41 37M73 38Q67 32 59 37', d, 3) : ''}${eyes(m, k)}${mouth(m, k)}<path d="M42 59Q50 55 58 59Q57 67 50 68Q43 67 42 59Z" fill="${INK}"/>${extra(m)}`);
}
export function cat(m = '') {
  const red = m === 'furia', f = red ? '#e0203a' : '#1c1620', inn = red ? '#ffb3a8' : '#9a6078', gr = red ? '#5a0713' : '#a99bb0';
  const k = { a: 31, b: 69, y: 54, r: 11, my: 74, ink: red ? '#4a0610' : '#f2b632', lid: '#3a2e40',
    eye: [31, 69].map(x => `<ellipse cx="${x}" cy="54" rx="11" ry="10.500" fill="#f2b632"/><ellipse cx="${x}" cy="54" rx="3.400" ry="8.600" fill="#1c1620"/>`).join('') + shine(31, 69, 54, 10),
    base: line('M50 72Q45 79 39 75M50 72Q55 79 61 75', gr, 2.4) };
  if (['placz', 'zly', 'cool', 'foch'].includes(m)) k.ink = '#d9cbdc';
  return wrap(`${band(85, '#e2b07a')}
<path d="M13 52L14 9Q15 4 19 7L46 27Z" fill="${f}"/><path d="M87 52L86 9Q85 4 81 7L54 27Z" fill="${f}"/><path d="M20 34L21 17L34 27Z" fill="${inn}"/><path d="M80 34L79 17L66 27Z" fill="${inn}"/>${back(m)}
<path d="M50 23C26 23 10 38 10 57C10 76 28 88 50 88C72 88 90 76 90 57C90 38 72 23 50 23Z" fill="${f}"/>${eyes(m, k)}
<path d="M45 66Q50 63 55 66Q54 71 50 72Q46 71 45 66Z" fill="#ee9aa6"/>${mouth(m, k)}${line('M22 69L4 66M22 74L6 78M78 69L96 66M78 74L94 78', gr, 1.8)}${extra(m)}`);
}
export function rat(m = '') {
  const red = m === 'furia', f = red ? '#e0203a' : '#a79aa6', d = red ? '#a3142a' : '#8b7d8b', l = red ? '#ff7a70' : '#d6ccd3';
  const k = { a: 36, b: 64, y: 49, r: 7.5, my: 74, ink: INK, lid: '#c4b8c2',
    eye: [36, 64].map(x => `<circle cx="${x}" cy="49" r="7.200" fill="${INK}"/>`).join('') + shine(36, 64, 49, 8),
    base: line('M50 72Q44 78 38 74M50 72Q56 78 62 74', INK, 2.4) + `<path d="M45.500 76h9v9q-4.500 2.500-9 0z" fill="#fffdf6" stroke="${INK}" stroke-width="1.500"/><path d="M50 76v10" stroke="${INK}" stroke-width="1.300"/>` };
  return wrap(`<path d="M50 90L30 81Q26 90 30 99ZM50 90L70 81Q74 90 70 99Z" fill="#8c2344"/><circle cx="50" cy="91" r="5" fill="${GOLD}"/>
<circle cx="20" cy="28" r="18" fill="${d}"/><circle cx="80" cy="28" r="18" fill="${d}"/><circle cx="20" cy="29" r="11.500" fill="#f3b4bd"/><circle cx="80" cy="29" r="11.500" fill="#f3b4bd"/>${back(m)}
<path d="M50 20C29 20 18 36 19 53C20 71 36 88 50 88C64 88 80 71 81 53C82 36 71 20 50 20Z" fill="${f}"/><ellipse cx="50" cy="72" rx="20" ry="14" fill="${l}"/>
${line('M44 24Q50 16 52 24M50 24Q56 17 57 25', d, 3)}${eyes(m, k)}${mouth(m, k)}<ellipse cx="50" cy="65" rx="6.500" ry="5" fill="#f07f93"/><circle cx="48" cy="63.500" r="1.500" fill="#fff"/>
${line('M31 68L10 63M31 73L9 75M69 68L90 63M69 73L91 75', d, 1.7)}${extra(m)}`);
}
export function poodle(m = '') {
  const red = m === 'furia', f = red ? '#c4182f' : '#e2a98a', c = red ? '#ff6a5e' : '#f7dccb', s = red ? '#8d0d1f' : '#c98a6c';
  const puff = (pts, col) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join('');
  const curl = (x, y) => line(`M${x} ${y}q5-5 8 0q1 5-4 4`, s, 1.8);
  const k = { a: 37, b: 63, y: 52, r: 7.5, my: 72, ink: INK, lid: '#f3cdb8',
    eye: [37, 63].map((x, i) => `<circle cx="${x}" cy="52" r="6.800" fill="${INK}"/>` + line(i ? 'M69 47l6-4M70 51l6-1' : 'M31 47l-6-4M30 51l-6-1', INK, 2)).join('') + shine(37, 63, 52, 8),
    base: line('M50 68V72M50 72Q44 78 39 73M50 72Q56 78 61 73', INK, 2.4) };
  return wrap(`${Array.from({ length: 9 }, (_, i) => `<circle cx="${26 + i * 6}" cy="${86 + 8 * Math.sin(i / 8 * Math.PI)}" r="4" fill="#fffaf2" stroke="#dcc3ae" stroke-width="1"/>`).join('')}${heart(50, 95, 5)}
${puff([[14, 47, 11], [12, 61, 12], [18, 74, 11], [25, 60, 11], [86, 47, 11], [88, 61, 12], [82, 74, 11], [75, 60, 11]], f)}${back(m)}
<path d="M50 28C33 28 26 42 27 56C28 74 40 87 50 87C60 87 72 74 73 56C74 42 67 28 50 28Z" fill="${c}"/>
${puff([[34, 26, 12], [50, 20, 15], [66, 26, 12], [42, 13, 11], [58, 13, 11], [50, 32, 9]], f)}${[[30, 25], [46, 14], [62, 25], [54, 28], [8, 58], [16, 72], [82, 58], [78, 72]].map(p => curl(...p)).join('')}
${eyes(m, k)}${mouth(m, k)}<path d="M43 62Q50 58 57 62Q56 69 50 70Q44 69 43 62Z" fill="${INK}"/>${extra(m)}`);
}
// Szczur w locie: łapy na boki, przerażona mina, długi ogon.
export const flyingRat = () => `<svg viewBox="0 0 120 120" aria-hidden="true">${line('M60 92C58 112 84 100 82 114C80 122 100 120 106 108', '#f08fa0', 5)}
${line('M42 58L16 42M78 58L104 42M46 84L22 100M74 84L98 100', '#8b7d8b', 10)}${[[14, 40], [106, 40], [20, 102], [100, 102]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.500" fill="#f3b4bd"/>`).join('')}
<ellipse cx="60" cy="70" rx="24" ry="28" fill="#a79aa6"/><ellipse cx="60" cy="74" rx="15" ry="19" fill="#d6ccd3"/><circle cx="38" cy="20" r="13" fill="#8b7d8b"/><circle cx="82" cy="20" r="13" fill="#8b7d8b"/><circle cx="38" cy="21" r="8" fill="#f3b4bd"/><circle cx="82" cy="21" r="8" fill="#f3b4bd"/>
<path d="M60 14C42 14 36 28 39 40C42 50 52 56 60 56C68 56 78 50 81 40C84 28 78 14 60 14Z" fill="#a79aa6"/><circle cx="51" cy="29" r="7" fill="#fff" stroke="${INK}" stroke-width="1.500"/><circle cx="69" cy="29" r="7" fill="#fff" stroke="${INK}" stroke-width="1.500"/><circle cx="51" cy="29" r="2.300" fill="${INK}"/><circle cx="69" cy="29" r="2.300" fill="${INK}"/>
<ellipse cx="60" cy="38" rx="4.500" ry="3.400" fill="#f07f93"/><ellipse cx="60" cy="47" rx="6" ry="5.500" fill="#8d2436"/><path d="M57 42h6v5h-6z" fill="#fffdf6"/>${line('M46 40L30 38M46 43L31 47M74 40L90 38M74 43L89 47', '#8b7d8b', 1.6)}</svg>`;
const WHO = [husky, cat, rat, poodle];
export const face = (av, mood) => (WHO[av] || husky)(mood);
export const AV = WHO.map(f => f());
export const AVN = ['Husky', 'Czarny kot', 'Szczur', 'Pudel'];
export const SAY = 100, RAT = 200;                         // numery reakcji: miny od 0, teksty od SAY, rzut szczurem od RAT
export const MOODS = [['smiech', 'Śmiech'], ['serce', 'Zakochanie'], ['diabel', 'Diabeł'], ['furia', 'Czerwona furia'], ['foch', 'Foch'], ['cool', 'Okulary'], ['krol', 'Korona'], ['glodny', 'Głód'], ['szok', 'Szok'], ['placz', 'Płacz'], ['zly', 'Złość'], ['sen', 'Nuda']];
// [tekst, dźwięk]
const COMMON = [['Wykonaj ruch…'], ['Pspsps'], ['Dobre zagranie!'], ['O nie!'], ['Powodzenia!'], ['Dzięki za grę!'], ['Halo, śpimy?'], ['Zdążę zaparzyć kawę'], ['Geniusz. Serio.'], ['Odważne. Głupie, ale odważne.'], ['Oddawaj jokera!'], ['Przypadek? Nie sądzę'], ['To był plan. Chyba.'], ['Nie płacz, to tylko płytki']];
const OWN = [
  [['Daj łapę!'], ['To moja karma!', 'warczy'], ['Auuuuu!', 'wyje'], ['Wrrrr…', 'warczy'], ['Hau!', 'hau'], ['Kto jest grzecznym psem? Nie Ty.'], ['Zakopię Ci te płytki w ogródku'], ['Drama? Ja? AUUU!', 'wyje'], ['Merdam z litości'], ['Zjem Ci jokera i kapcie'], ['Idę na spacer, nie czekaj']],
  [['Miau!', 'miauczy'], ['Mrrr…', 'mruczy'], ['Kssss!', 'syczy'], ['To moja karma, sługo'], ['Zrzucę Ci te płytki ze stołu'], ['Gardzę tym ruchem'], ['Mam jeszcze osiem żyć'], ['Nakarm mnie, to pomyślę', 'miauczy'], ['Patrzę i oceniam'], ['Siedzę na Twoich punktach', 'mruczy'], ['Głaskać. Nie grać.']],
  [['Pii, pii!', 'piszczy'], ['Biorę ser i wygrywam'], ['Czuję tu zapach porażki'], ['Ten stół tonie, uciekam', 'piszczy'], ['Twoje płytki? Już moje.'], ['Zagranie prosto z kanału'], ['Kto ruszył mój ser?!', 'piszczy'], ['Nagryzę Ci jokera'], ['Szczurza precyzja'], ['Mam na Ciebie haka i ogon'], ['Kot? Jaki kot?! GDZIE?!', 'piszczy']],
  [['Hau, ale z klasą', 'pudel'], ['Tylko nie loki!'], ['Phi. Amatorka.'], ['Mój fryzjer gra lepiej'], ['Jestem ponad to. I ponad Tobą.'], ['Bonjour, porażko'], ['Karma? Tylko premium.'], ['Ciach, ciach, wystrzyżone!'], ['Au! Złamany pazurek!', 'skomle'], ['Płaczesz? Mam chusteczki'], ['To nie foch, to styl']]];
export const lines = av => [...COMMON, ...(OWN[av] || OWN[0])];
export const moodSound = (av, m) => ({ furia: ['warczy', 'syczy', 'piszczy', 'warczy'][av], zly: ['warczy', 'syczy', 'piszczy', 'warczy'][av], diabel: 'diabel', smiech: ['hauhau', 'miauczy', 'piszczy', 'pudel'][av], placz: ['skomle', 'miauczy', 'piszczy', 'skomle'][av], sen: 'chrapie', krol: 'fanfara' })[m];
export const BOTS = ['Burek', 'Mruczek', 'Zbyszek', 'Fifi'];
// Łapa, serce, kość, ryba: kolor da się poznać także po kształcie.
export const SIGN = [
  '<svg viewBox="0 0 24 24"><g fill="currentColor"><ellipse cx="5" cy="11" rx="2.6" ry="3.4"/><ellipse cx="9.6" cy="6" rx="2.6" ry="3.6"/><ellipse cx="14.4" cy="6" rx="2.6" ry="3.6"/><ellipse cx="19" cy="11" rx="2.6" ry="3.4"/><path d="M12 11.5c3 0 6.4 4 6.4 6.8 0 3.6-4 2-6.4 2s-6.4 1.600-6.400-2c0-2.800 3.400-6.800 6.400-6.800z"/></g></svg>',
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7.500-10 13z"/></svg>',
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 9.500h10a3.300 3.300 0 1 1 4 2.500 3.300 3.300 0 1 1-4 2.500H7A3.300 3.300 0 1 1 3 12a3.300 3.300 0 1 1 4-2.500z"/></svg>',
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M2 12c3-5 9-7 14-2l6-4c-1.500 4-1.500 8 0 12l-6-4c-5 5-11 3-14-2z"/><circle cx="7" cy="11" r="1.300" fill="#fff"/></svg>'];
export const SIGNN = ['czarny', 'czerwony', 'niebieski', 'pomarańczowy'];
