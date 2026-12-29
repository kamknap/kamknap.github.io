// Rysunki: husky, czarny kot i znaki kolorów. Wszystko własne, w SVG.
// Miny: te same pyszczki z innymi oczami i pyszczkiem.
const heart = (x, y, r) => `<path d="M${x} ${y + r}C${x - r * 1.6} ${y - r * .1} ${x - r * .8} ${y - r * 1.2} ${x} ${y - r * .35}C${x + r * .8} ${y - r * 1.2} ${x + r * 1.6} ${y - r * .1} ${x} ${y + r}Z" fill="#e8394a"/>`;
const pair = (a, b, f) => f(a, 1) + f(b, -1);
function eyes(m, base, a, b, y, r, ink) {
  const arc = d => pair(a, b, x => `<path d="M${x - r} ${y}Q${x} ${y + d} ${x + r} ${y}" stroke="${ink}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`);
  if (m === 'smiech') return arc(-r * 1.7); if (m === 'sen') return arc(r * 1.3);
  if (m === 'serce') return pair(a, b, x => heart(x, y, r * 1.15));
  if (m === 'placz') return base + pair(a, b, (x, d) => `<path d="M${x - 4 * d} ${y + r * .8}q-6 11 0 13q6-2 0-13Z" fill="#6fc3f2" stroke="#fff" stroke-width="1.2"/>`);
  if (m === 'zly') return base + pair(a, b, (x, d) => `<path d="M${x - 11 * d} ${y - r - 6}L${x + 9 * d} ${y - r + 3}" stroke="#d8434e" stroke-width="5.5" stroke-linecap="round"/>`);
  if (m === 'szok') return pair(a, b, x => `<circle cx="${x}" cy="${y}" r="${r * 1.2}" fill="#fff" stroke="#46536b" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * .4}" fill="#1c2438"/>`);
  return base;
}
function mouth(m, base, y, ink) {
  if (m === 'smiech' || m === 'serce') return `<path d="M37 ${y}Q50 ${y + 5} 63 ${y}Q61 ${y + 16} 50 ${y + 16}Q39 ${y + 16} 37 ${y}Z" fill="#8d2436"/><path d="M43 ${y + 13}Q50 ${y + 6} 57 ${y + 13}Q50 ${y + 17} 43 ${y + 13}Z" fill="#ee7f88"/>`;
  if (m === 'placz' || m === 'zly') return `<path d="M40 ${y + 10}Q50 ${y + 1} 60 ${y + 10}" stroke="${ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  if (m === 'szok') return `<ellipse cx="50" cy="${y + 8}" rx="5.5" ry="7" fill="#8d2436"/>`;
  return base;
}
const extra = m => m === 'sen' ? '<path d="M76 6h11l-11 12h11M90 22h7l-7 8h7" stroke="#a9d3f0" stroke-width="3.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' : '';
export const husky = (collar = '#d8434e', mood = '') => `<svg viewBox="0 0 100 100" aria-hidden="true">
<path d="M22 84Q50 104 78 84L74 74H26Z" fill="${collar}"/><circle cx="50" cy="93" r="5.5" fill="#f2b632"/>
<path d="M17 47L18 7Q19 3 23 6L45 25Z" fill="#46536b"/><path d="M83 47L82 7Q81 3 77 6L55 25Z" fill="#46536b"/>
<path d="M23 34L24 15L37 26Z" fill="#e9b9b5"/><path d="M77 34L76 15L63 26Z" fill="#e9b9b5"/>
<path d="M50 19C28 19 13 33 11 53C10 61 16 66 21 70C28 84 40 89 50 89C60 89 72 84 79 70C84 66 90 61 89 53C87 33 72 19 50 19Z" fill="#5b6a84"/>
<path d="M50 39C47 31 42 28 36 28C27 29 22 38 22 48C16 50 13 55 13 59C16 66 20 68 23 71C30 83 41 87 50 87C59 87 70 83 77 71C80 68 84 66 87 59C87 55 84 50 78 48C78 38 73 29 64 28C58 28 53 31 50 39Z" fill="#fff"/>
<path d="M50 21L46 38Q50 46 54 38Z" fill="#46536b"/>
${mood === 'zly' ? '' : `<path d="M27 38Q33 32 41 37" stroke="#46536b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M73 38Q67 32 59 37" stroke="#46536b" stroke-width="3" fill="none" stroke-linecap="round"/>`}
${eyes(mood, `<ellipse cx="34" cy="49" rx="7" ry="7.5" fill="#1c2438"/><ellipse cx="66" cy="49" rx="7" ry="7.5" fill="#1c2438"/><circle cx="34" cy="49" r="5.6" fill="#6fc3f2"/><circle cx="66" cy="49" r="5.6" fill="#6fc3f2"/><circle cx="34" cy="49" r="2.7" fill="#1c2438"/><circle cx="66" cy="49" r="2.7" fill="#1c2438"/><circle cx="36" cy="46.6" r="1.7" fill="#fff"/><circle cx="68" cy="46.6" r="1.7" fill="#fff"/>`, 34, 66, 49, 8, '#1c2438')}
${mouth(mood, `<path d="M44 72Q50 90 56 72Z" fill="#ee7f88"/><path d="M50 66V71M50 71Q43 77 37 71M50 71Q57 77 63 71" stroke="#1c2438" stroke-width="2.6" fill="none" stroke-linecap="round"/>`, 70, '#1c2438')}
<path d="M42 59Q50 55 58 59Q57 67 50 68Q43 67 42 59Z" fill="#1c2438"/>${extra(mood)}</svg>`;
export const cat = (collar = '#3d9ad6', mood = '') => `<svg viewBox="0 0 100 100" aria-hidden="true">
<path d="M24 82Q50 104 76 82L72 72H28Z" fill="${collar}"/><circle cx="50" cy="93" r="5.5" fill="#f2b632"/>
<path d="M13 52L14 9Q15 4 19 7L46 27Z" fill="#191c2b"/><path d="M87 52L86 9Q85 4 81 7L54 27Z" fill="#191c2b"/>
<path d="M20 34L21 17L34 27Z" fill="#8d5f76"/><path d="M80 34L79 17L66 27Z" fill="#8d5f76"/>
<path d="M50 23C26 23 10 38 10 57C10 76 28 88 50 88C72 88 90 76 90 57C90 38 72 23 50 23Z" fill="#191c2b"/>
<path d="M40 29Q50 25 60 29" stroke="#3b4160" stroke-width="3" fill="none" stroke-linecap="round"/>
${eyes(mood, `<ellipse cx="31" cy="54" rx="11" ry="10.5" fill="#f2b632"/><ellipse cx="69" cy="54" rx="11" ry="10.5" fill="#f2b632"/>
<ellipse cx="31" cy="54" rx="3.4" ry="8.6" fill="#191c2b"/><ellipse cx="69" cy="54" rx="3.4" ry="8.6" fill="#191c2b"/><circle cx="35" cy="50" r="2.1" fill="#fff"/><circle cx="73" cy="50" r="2.1" fill="#fff"/>`, 31, 69, 54, 11, '#f2b632')}
<path d="M45 66Q50 63 55 66Q54 71 50 72Q46 71 45 66Z" fill="#ee9aa6"/>${mouth(mood, `<path d="M50 72Q45 79 39 75M50 72Q55 79 61 75" stroke="#8b93b5" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, 74, '#c3cae6')}
<path d="M22 69L4 66M22 74L6 78M78 69L96 66M78 74L94 78" stroke="#8b93b5" stroke-width="1.8" stroke-linecap="round"/>${extra(mood)}</svg>`;
const COLLAR = ['#d8434e', '#3d9ad6', '#7b5fc4', '#e98a15'];
export const isCat = av => av % 2 === 1;
export const face = (av, mood) => (isCat(av) ? cat : husky)(COLLAR[av], mood);
export const MOODS = [['smiech', 'Śmiech'], ['serce', 'Zakochanie'], ['szok', 'Zdziwienie'], ['placz', 'Płacz'], ['zly', 'Złość'], ['sen', 'Ziewanie']];
const COMMON = ['Wykonaj ruch…', 'Pspsps', 'Dobre zagranie!', 'O nie!', 'Powodzenia!', 'Dzięki za grę!'];
export const lines = av => [...COMMON, ...(isCat(av) ? ['Miau!', 'Mrrr…', 'To mój joker!'] : ['Hau!', 'Auuu!', 'Daj łapę!'])];
export const AV = [husky(), cat(), husky('#7b5fc4'), cat('#e98a15')];
export const AVN = ['Husky, czerwona obroża', 'Kot, niebieska obroża', 'Husky, fioletowa obroża', 'Kot, pomarańczowa obroża'];
// Łapa, serce, kość, ryba: kolor da się poznać także po kształcie.
export const SIGN = [
  '<svg viewBox="0 0 24 24"><g fill="currentColor"><ellipse cx="5" cy="11" rx="2.6" ry="3.4"/><ellipse cx="9.6" cy="6" rx="2.6" ry="3.6"/><ellipse cx="14.4" cy="6" rx="2.6" ry="3.6"/><ellipse cx="19" cy="11" rx="2.6" ry="3.4"/><path d="M12 11.5c3 0 6.4 4 6.4 6.8 0 3.6-4 2-6.4 2s-6.4 1.600-6.400-2c0-2.800 3.400-6.800 6.400-6.800z"/></g></svg>',
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7.500-10 13z"/></svg>',
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 9.500h10a3.300 3.300 0 1 1 4 2.500 3.300 3.300 0 1 1-4 2.500H7A3.300 3.300 0 1 1 3 12a3.300 3.300 0 1 1 4-2.500z"/></svg>',
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M2 12c3-5 9-7 14-2l6-4c-1.500 4-1.500 8 0 12l-6-4c-5 5-11 3-14-2z"/><circle cx="7" cy="11" r="1.300" fill="#fff"/></svg>'];
export const SIGNN = ['czarny', 'czerwony', 'niebieski', 'pomarańczowy'];
