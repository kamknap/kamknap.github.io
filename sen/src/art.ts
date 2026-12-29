// Ilustracje: 13 krain, rewers i cztery postacie. Wszystko rysowane tutaj, w SVG.
import type { Face } from './model.js';
const INK = '#3b2741', PEARL = '#fff8f2';

type P = [x: number, y: number, s?: number, r?: number];
const g = (t: string, s: string, a = '') => `<g transform="${t}" ${a}>${s}</g>`;
const line = (d: string, c: string, w: number, a = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;

// Kruk w locie i kruk siedzący (stopy w punkcie 0,0). Ujemna skala odwraca kierunek.
const FLY = `<path d="M-15-6C-10-9-5-7-1-2C1-8 6-13 13-13C10-10 9-6 6-1C8-1 10 0 13 2.5C9 2.5 7 3.5 4 4C1 5-2 5-4 4L-9 6L-7 2.5C-9-1-11-4-15-6Z" fill="${INK}"/>`;
const SIT = `<path d="M-10 1L-5-5C-4-10 0-13 4-13.5C5-16.5 9-17 10.5-14.5L14.5-12.8L10.7-12C10.5-7 7-2.5 1-2.5L-4-2Z" fill="${INK}"/><circle cx="8" cy="-14.2" r=".9" fill="#ffe3b0"/>${line('M1-2.5V0M4-3V0', INK, 1)}`;
const put = (body: string) => ([x, y, s = 1, r = 0]: P) => g(`translate(${x} ${y}) rotate(${r}) scale(${s} ${Math.abs(s)})`, body);
const fly = (...a: P[]) => a.map(put(FLY)).join(''), sit = (...a: P[]) => a.map(put(SIT)).join('');

const star = (x: number, y: number, r: number, c = '#fff3d6') => `<path d="M${x} ${y - r}Q${x + r * .16} ${y - r * .16} ${x + r} ${y}Q${x + r * .16} ${y + r * .16} ${x} ${y + r}Q${x - r * .16} ${y + r * .16} ${x - r} ${y}Q${x - r * .16} ${y - r * .16} ${x} ${y - r}Z" fill="${c}"/>`;
const stars = (...a: [number, number, number][]) => a.map(s => star(...s)).join('');
const cloud = (x: number, y: number, s: number, c: string, o = 1) => g(`translate(${x} ${y}) scale(${s})`, `<path d="M-30 8C-38 8-38-3-29-4C-29-13-17-16-12-9C-8-20 9-20 12-9C18-15 28-11 27-3C37-3 37 8 28 8Z" fill="${c}"/>`, `opacity="${o}"`);
/** Ławica chmur na samym dole karty. */
const bank = (y: number, c: string) => `<path d="M0 150V${y + 4}C4 ${y - 5} 16 ${y - 6} 20 ${y + 1}C25 ${y - 9} 42 ${y - 9} 46 ${y + 1}C52 ${y - 5} 62 ${y - 4} 65 ${y + 2}C71 ${y - 8} 88 ${y - 8} 91 ${y + 1}C95 ${y - 2} 98 ${y - 1} 100 ${y + 2}V150Z" fill="${c}"/>`;
const moon = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r * 1.45}" fill="${PEARL}" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#pearl)"/>`;
const crescent = (x: number, y: number, r: number, rot = 0) => g(`translate(${x} ${y}) rotate(${rot})`, `<path d="M${r * .35} ${-r}A${r} ${r} 0 1 0 ${r * .95} ${r * .35}A${r * .82} ${r * .82} 0 0 1 ${r * .35} ${-r}Z" fill="url(#pearl)"/>`);
const hills = (y: number, c: string, d = 8, o = 1) => `<path d="M0 ${y}C20 ${y - d} 34 ${y - d} 52 ${y}S84 ${y + d * .8} 100 ${y - d * .3}V150H0Z" fill="${c}" opacity="${o}"/>`;
const DEFS = (a: string, b: string, c: string) => `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><radialGradient id="pearl" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fffdf8"/><stop offset=".6" stop-color="#fbe9e0"/><stop offset="1" stop-color="#e3c3cf"/></radialGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dcae"/><stop offset=".5" stop-color="#cfa162"/><stop offset="1" stop-color="#e9c98f"/></linearGradient></defs>`;
const scene = (a: string, b: string, c: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150" width="300" height="450">${DEFS(a, b, c)}<rect width="100" height="150" fill="url(#sky)"/>${body}<rect x="2.2" y="2.2" width="95.6" height="145.6" rx="6.5" fill="none" stroke="url(#gold)" stroke-width="1.3"/></svg>`;

const tree = (x: number, y: number, s: number, trunk: string, leaf: string[]) => g(`translate(${x} ${y}) scale(${s})`,
  line('M0 0C-2-12 2-20 0-34M0-16C-6-22-10-24-13-30M0-20C5-25 9-27 12-34', trunk, 2.6) + [[-14, -34, 10], [12, -38, 11], [-3, -46, 13], [-19, -26, 6], [20, -30, 7]].map(([a, b, r], i) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${leaf[i % leaf.length]}"/>`).join(''));
const tower = (x: number, y: number, w: number, h: number, wall: string, roof: string) => `<path d="M${x - w / 2} ${y}V${y - h}H${x + w / 2}V${y}Z" fill="${wall}"/><path d="M${x - w / 2 - 2} ${y - h}L${x} ${y - h - w * 1.7}L${x + w / 2 + 2} ${y - h}Z" fill="${roof}"/><path d="M${x - 1.6} ${y - h + 11}v-4a1.6 1.6 0 0 1 3.2 0v4z" fill="#ffe2a8"/>`;

const NUM: Record<number, string> = {
  // 0: cisza, śpiący księżyc
  0: scene('#d9c6dd', '#f2d3d8', '#fbeae0', stars([18, 44, 4], [82, 34, 3], [74, 102, 3], [26, 110, 2.5], [88, 74, 2]) + moon(52, 74, 27)
    + line('M39 70q4.5 4.5 9 0M57 70q4.5 4.5 9 0', '#b98a9c', 1.7) + line('M47 84q5.5 4 11 0', '#b98a9c', 1.7) + `<circle cx="38" cy="79" r="3.6" fill="#f2bfc4" opacity=".7"/><circle cx="67" cy="79" r="3.6" fill="#f2bfc4" opacity=".7"/>`
    + cloud(20, 104, .95, '#fff6f3', .95) + cloud(80, 112, 1.1, '#fbe3e4') + bank(128, '#fff9f6')),
  // 1: huśtawka na sierpie
  1: scene('#b9b2d8', '#e6c4d6', '#fbdcd6', stars([20, 56, 3], [84, 40, 3.5], [80, 96, 2.5], [14, 92, 2]) + crescent(50, 72, 28, 18) + sit([50, 92, 1.35]) + cloud(16, 126, 1.1, '#f9dfe3', .9) + bank(136, '#fff3f0')),
  // 2: kwitnąca gałąź
  2: scene('#f6d6d6', '#fbe6de', '#e9d3e2', moon(66, 52, 17) + line('M-2 118C20 108 34 108 52 98S84 84 104 78M40 104C46 94 44 86 50 76M70 90C78 94 84 96 92 94', '#6b4a5c', 3.2)
    + [[49, 74, 5], [56, 80, 4], [40, 90, 4], [92, 93, 5], [84, 98, 4], [96, 76, 5], [12, 110, 5], [20, 118, 4], [6, 122, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3a9b6"/><circle cx="${x}" cy="${y}" r="${r * .4}" fill="#fff1d8"/>`).join('') + sit([30, 109, 1.25], [74, 89, -1.25]) + bank(138, '#fff8f5')),
  // 3: latająca wyspa
  3: scene('#c7d2ea', '#ecd3e2', '#fbe2d8', stars([16, 50, 3], [86, 58, 3]) + `<path d="M18 96C30 88 72 88 84 96C80 106 66 110 58 124C54 130 48 130 45 123C38 110 24 108 18 96Z" fill="#a98aa6"/><path d="M18 96C30 87 72 87 84 96C70 102 32 102 18 96Z" fill="#c6d3b6"/>` + tree(56, 96, 1.05, '#7c5568', ['#f2b1bd', '#f8cbd0', '#e99db0']) + cloud(12, 128, .9, '#fff6f4', .9) + cloud(88, 122, 1, '#fff6f4', .85) + bank(137, '#fffaf7') + sit([31, 97, 1.05], [75, 96, -1.05]) + fly([24, 64, .95, -8])),
  // 4: zamek w chmurach
  4: scene('#e3c7dc', '#f7d5d3', '#fdebd6', moon(24, 56, 11) + tower(36, 116, 13, 34, '#e9cfda', '#b98aa6') + tower(68, 116, 13, 40, '#e2c3d2', '#a97a9c') + tower(52, 118, 18, 52, '#f5e0e3', '#c394a9') + cloud(24, 122, 1.2, '#fff6f3') + cloud(76, 124, 1.3, '#fffaf6') + bank(133, '#fdeceb') + fly([80, 44, .85, -6], [18, 82, .85, 6], [84, 74, -.85]) + sit([52, 36, .9])),
  // 5: latarnia nad morzem mgły
  5: scene('#9f9cc9', '#d9b4cf', '#f8d3cb', stars([14, 48, 2.5], [88, 100, 2]) + `<path d="M50 56L-4 34V66ZM50 56L104 40V74Z" fill="#fff0c9" opacity=".5"/><path d="M42 116L46 64H56L60 116Z" fill="#fbeceb"/><path d="M44.6 82h12.8l1 12H43.6Z" fill="#d88f9f"/><rect x="45" y="52" width="12" height="12" rx="2" fill="#ffe3a0"/><path d="M43 52L51 42L59 52Z" fill="#8c5f7c"/>` + hills(118, '#b996b8', 7) + hills(130, '#e4c0d0', 6) + sit([20, 115, 1], [80, 121, -1]) + fly([22, 84, .85], [80, 90, -.9, 6], [74, 34, .8, -8])),
  // 6: balon
  6: scene('#bcd0e6', '#f0d6e0', '#fde4d3', cloud(20, 58, .8, '#fff', .8) + `<path d="M50 34C68 34 76 48 74 61C72 74 60 80 56 88H44C40 80 28 74 26 61C24 48 32 34 50 34Z" fill="#eaa5b2"/><path d="M50 34C58 34 62 48 61 61C60 74 54 80 53 88H47C46 80 40 74 39 61C38 48 42 34 50 34Z" fill="#fbe3dc"/>` + line('M45 88L46 98M55 88L54 98', '#8a6072', 1) + `<rect x="43.5" y="97" width="13" height="9" rx="2.5" fill="#b9854f"/>` + cloud(82, 112, 1.1, '#fff7f4', .95) + cloud(26, 126, 1.1, '#fff3f0') + bank(134, '#fff3f0') + fly([84, 44, .8, -6], [15, 78, .85, 6], [84, 76, -.8], [24, 104, .85, -8], [76, 128, -.85, 4]) + sit([50, 98, .85])),
  // 7: góry i jezioro
  7: scene('#a9a6d2', '#e2bdd2', '#fcd9c6', moon(70, 48, 13) + `<path d="M-4 104L26 58L46 88L64 66L104 108V150H-4Z" fill="#a585a8"/><path d="M26 58L34 70L28 74L22 70L17 72ZM64 66L71 73L65 78L60 74L56 76Z" fill="#fff3ef"/>` + hills(104, '#8a6b92', 5) + `<ellipse cx="50" cy="126" rx="46" ry="14" fill="#f3d3d8"/><ellipse cx="60" cy="123" rx="14" ry="3" fill="#fff8f0" opacity=".9"/>` + fly([16, 48, .75, -6], [44, 50, .75], [86, 78, -.75, 5], [46, 72, .7, -10]) + sit([16, 116, .9], [84, 117, -.9], [40, 142, .95])),
  // 8: wieloryb wśród chmur
  8: scene('#8f9fcb', '#c9b4d6', '#f7cfd2', stars([16, 46, 3], [86, 36, 2.5], [50, 128, 2], [10, 104, 2]) + `<path d="M12 84C14 64 38 56 58 62C70 66 78 74 84 72C84 64 80 58 84 54C88 58 90 60 95 58C96 66 92 72 88 78C82 94 62 102 42 100C24 99 12 94 12 84Z" fill="#6f7cae"/><path d="M12 84C24 90 44 92 62 88C54 98 46 100 42 100C24 99 12 94 12 84Z" fill="#dfd6ea"/>` + line('M22 91q14 5 28 3M26 95q10 3 18 2', '#b7a9cf', 1) + `<circle cx="27" cy="79" r="1.9" fill="${INK}"/><path d="M44 90C46 100 54 106 60 106C60 98 56 92 52 88Z" fill="#5f6b9c"/>` + cloud(82, 118, 1.2, '#fbe6ea', .95) + cloud(22, 126, 1.1, '#fff4f2') + bank(136, '#fff4f2') + sit([38, 62, .85], [54, 62.5, .85]) + fly([20, 58, .7, -8], [66, 44, .8], [88, 92, -.72], [18, 112, .78], [54, 116, -.76, 5], [80, 134, .74])),
  // 9: drzewo koszmarów
  9: scene('#5f527f', '#a77b9f', '#e7b2b4', moon(50, 58, 24) + line('M50 134C46 114 54 104 49 84M50 106C38 98 30 96 22 82M30 93C24 94 18 94 12 100M49 96C60 88 68 86 78 72M68 85C76 88 82 88 90 96M49 84C44 74 42 68 44 58M49 84C56 76 58 70 56 62', '#33203a', 4) + hills(132, '#4a3354', 5) + sit([22, 83, .82], [78, 73, -.82], [44, 59, .78], [88, 96, -.78], [12, 101, .78]) + fly([82, 46, .78, -5], [70, 118, .76, 5], [24, 120, -.76], [22, 60, .7, -8]))
};
const SPEC = {
  // Weź 2: dwie karty spadają z gwiazd
  take2: scene('#c3e0dc', '#efdfe3', '#fbdcd9', stars([16, 42, 4], [84, 44, 3], [88, 100, 3], [12, 98, 3]) + g('translate(36 78) rotate(-13)', `<rect x="-15" y="-23" width="30" height="46" rx="4" fill="#fffaf5" stroke="url(#gold)" stroke-width="1.5"/>` + crescent(0, 0, 9, 10)) + g('translate(64 82) rotate(12)', `<rect x="-15" y="-23" width="30" height="46" rx="4" fill="#fffaf5" stroke="url(#gold)" stroke-width="1.5"/>` + star(0, 0, 10, '#d9a05b')) + cloud(24, 118, 1, '#fff', .95) + cloud(76, 122, 1.1, '#fff7f5') + bank(130, '#fffaf7')),
  // Podejrzyj 1: oko w dziurce od klucza
  peek: scene('#cfc3ea', '#e8cfe6', '#fbdfe0', stars([18, 46, 3], [82, 42, 4], [84, 112, 3], [16, 112, 3]) + `<path d="M14 78Q50 42 86 78Q50 112 14 78Z" fill="#fffaf5" stroke="url(#gold)" stroke-width="2"/><circle cx="50" cy="78" r="16" fill="#9a86c4"/><circle cx="50" cy="78" r="16" fill="none" stroke="#7a659f" stroke-width="1.5"/><path d="M50 68.5a6 6 0 0 1 3 11.2l2.5 8h-11l2.5-8a6 6 0 0 1 3-11.2Z" fill="${INK}"/><circle cx="56" cy="71" r="2.6" fill="#fff"/>` + line('M22 62L16 55M36 53L32 45M50 50V41M64 53L68 45M78 62L84 55', '#b98a5a', 1.8) + bank(124, '#fff7f5')),
  // Zamień 2: dwa księżyce krążą wokół siebie
  swap: scene('#f7cdbd', '#f6d3d8', '#d8cbe8', stars([18, 48, 3], [86, 112, 3], [84, 50, 2.5]) + crescent(34, 66, 15, 0) + g('translate(66 96) rotate(180)', crescent(0, 0, 15, 0)) + line('M56 50C72 50 80 60 80 74', '#b9793f', 2.6) + `<path d="M74.5 71L80.5 79L85.5 70.5Z" fill="#b9793f"/>` + line('M44 112C28 112 20 102 20 88', '#b9793f', 2.6) + `<path d="M25.5 91L19.5 83L14.5 91.5Z" fill="#b9793f"/>` + bank(127, '#fffaf7'))
};
// Rewers: perłowy księżyc, pióro i gwiazdy
const BACK = scene('#a987a8', '#c9a0b4', '#e2b6bd', `<rect x="7" y="7" width="86" height="136" rx="4" fill="none" stroke="#f6e2cf" stroke-width=".7" opacity=".8"/>` + stars([50, 24, 6], [50, 126, 6], [20, 46, 3], [80, 46, 3], [20, 104, 3], [80, 104, 3]) + `<circle cx="50" cy="75" r="29" fill="none" stroke="url(#gold)" stroke-width="1"/>` + moon(50, 75, 22)
  + g('translate(50 75) rotate(35)', `<path d="M0-19C8-11 8 3 1 14C-7 4-8-11 0-19Z" fill="#8f6b8d"/>` + line('M0-15V21M0-6L4-10M0 0L5-5M0 6L4 1M0-4L-4-8M0 2L-5-3', '#fbeee6', 1)));

export const NAMES = { num: ['Cisza', 'Sierp', 'Gałąź', 'Wyspa', 'Zamek', 'Latarnia', 'Balon', 'Jezioro', 'Wieloryb', 'Koszmar'], take2: 'Weź 2', peek: 'Podejrzyj 1', swap: 'Zamień 2' };
export const cardName = (f: Face) => f.k === 'num' ? NAMES.num[f.n] : NAMES[f.k];

// --- postacie: popiersia w kwadracie 120×120 ---
const eye = (x: number, y: number, r: number, iris: string) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.1}" fill="#2b1a2c"/><circle cx="${x}" cy="${y + r * .12}" r="${r * .74}" fill="${iris}"/><circle cx="${x}" cy="${y + r * .12}" r="${r * .4}" fill="#1d1020"/><circle cx="${x + r * .34}" cy="${y - r * .36}" r="${r * .3}" fill="#fff"/>`;
const two = (f: string) => f + g('translate(120 0) scale(-1 1)', f);
const bust = (a: string, b: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbd0d9"/><stop offset="1" stop-color="#e88ba4"/></linearGradient><linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7089"/><stop offset="1" stop-color="#8d8fa8"/></linearGradient><linearGradient id="mane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d99a5b"/><stop offset="1" stop-color="#b87343"/></linearGradient></defs><rect width="120" height="120" fill="url(#bg)"/>${body}</svg>`;

const wing = `<path d="M40 92C26 84 8 70 3 44C10 52 16 54 20 55C14 46 12 38 13 30C20 42 27 47 32 50C30 44 30 40 31 35C38 48 46 62 48 82Z" fill="url(#wing)" stroke="#d9748f" stroke-width="1.2"/>` + line('M11 54C18 68 28 78 40 86M20 48C25 60 33 70 42 78M31 48C35 58 40 66 45 72', '#fff', 1.4, 'opacity=".75"');
const husky = bust('#dcd6ee', '#f9dfe0', stars([14, 18, 5], [106, 22, 4], [60, 8, 3]) + two(wing)
  + `<path d="M28 122C30 102 42 92 60 92S90 102 92 122Z" fill="url(#fur)"/><path d="M42 122C44 106 50 98 60 98S76 106 78 122Z" fill="#fffaf7"/>`
  + two(`<path d="M34 46C30 30 32 18 37 12C45 17 53 26 56 36Z" fill="#5d6079"/><path d="M38 38C36 28 37 22 39 19C44 23 48 29 50 34Z" fill="#f0b6be"/>`)
  + `<path d="M60 27C80 27 90 42 90 58C90 68 95 72 95 77C86 78 84 88 74 94C66 99 54 99 46 94C36 88 34 78 25 77C25 72 30 68 30 58C30 42 40 27 60 27Z" fill="url(#fur)"/>`
  + `<path d="M60 52C62 42 70 38 77 42C85 47 85 58 82 66C90 74 84 78 80 82C76 92 68 95 60 95S44 92 40 82C36 78 30 74 38 66C35 58 35 47 43 42C50 38 58 42 60 52Z" fill="#fffaf7"/><path d="M60 28C64 34 63 44 60 52C57 44 56 34 60 28Z" fill="#565972"/>`
  + two(line('M40 49q5-4 10-1', '#565972', 2.4) + eye(47, 60, 6.2, '#79bdea') + line('M40.5 57q-3-1-4-4', '#2b1a2c', 1.5))
  + `<path d="M53 73C53 69 67 69 67 73C67 77 62 80 60 80S53 77 53 73Z" fill="#2b1a2c"/><ellipse cx="58" cy="72.5" rx="2.2" ry="1" fill="#8d8197"/>` + line('M60 80V84C57 89 51 88 49 85M60 84C63 89 69 88 71 85', '#2b1a2c', 1.8)
  + `<path d="M39 95C46 104 74 104 81 95L83 101C74 112 46 112 37 101Z" fill="#ee7f9f"/><path d="M39 96C46 105 74 105 81 96" fill="none" stroke="#fbc4d0" stroke-width="1.2"/><circle cx="60" cy="111" r="5.5" fill="#e9c98f" stroke="#b9854f" stroke-width="1"/>` + star(60, 111, 3.4, '#fff8e8'));

const puff = (x: number, y: number, r: number, c = '#fffdfb') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const curl = (x: number, y: number, r: number) => line(`M${x - r} ${y}a${r} ${r} 0 1 1 ${r} ${r}`, '#e7d3da', 1.5);
const poodle = bust('#f5c3cb', '#e9cfe2', stars([14, 24, 4], [108, 34, 5]) + `<path d="M34 122C36 104 46 96 60 96S84 104 86 122Z" fill="#f6eaea"/>` + [[40, 112, 11], [54, 110, 11], [68, 110, 11], [81, 112, 11]].map(a => puff(a[0], a[1], a[2], '#fbf2f1')).join('')
  + two(puff(27, 60, 13, '#f3e4e6') + puff(22, 74, 13, '#f3e4e6') + puff(26, 88, 12, '#f3e4e6') + puff(28, 58, 11) + puff(24, 72, 11) + puff(27, 86, 10) + curl(24, 60, 4) + curl(22, 75, 4) + curl(27, 87, 3.5))
  + `<path d="M60 38C78 38 85 50 84 64C83 74 78 78 74 84C71 92 66 96 60 96S49 92 46 84C42 78 37 74 36 64C35 50 42 38 60 38Z" fill="#fffaf8"/>`
  + [[44, 36, 11, '#f3e4e6'], [76, 36, 11, '#f3e4e6'], [60, 24, 17, '#f3e4e6'], [46, 27, 11, '#fffdfb'], [74, 27, 11, '#fffdfb'], [60, 20, 14, '#fffdfb'], [60, 36, 12, '#fffdfb'], [48, 39, 8, '#fffdfb'], [72, 39, 8, '#fffdfb']].map(a => puff(...a as [number, number, number, string])).join('') + curl(50, 26, 4.5) + curl(66, 17, 4.5) + curl(62, 34, 4)
  + two(eye(47, 60, 5.8, '#7a5060') + line('M40.5 58L36 55M41.5 55.5L38 51', '#2b1a2c', 1.5) + `<ellipse cx="41" cy="72" rx="5" ry="3" fill="#f6b9c2" opacity=".8"/>`)
  + puff(53, 80, 9, '#f8eeee') + puff(67, 80, 9, '#f8eeee') + puff(54, 79, 8) + puff(66, 79, 8) + `<path d="M54 71C54 67.5 66 67.5 66 71C66 75 62 77 60 77S54 75 54 71Z" fill="#3a2433"/><ellipse cx="58" cy="70.5" rx="2" ry=".9" fill="#94808e"/>` + line('M60 77V81C58 85 53 85 51 82M60 81C62 85 67 85 69 82', '#3a2433', 1.7)
  + g('translate(79 20) rotate(18)', `<path d="M0 0C-8-12-19-11-19-1S-8 9 0 0ZM0 0C8-12 19-11 19-1S8 9 0 0Z" fill="#ee7f9f" stroke="#cf5f82" stroke-width="1.2"/><path d="M-2 2L-9 16L-2 13L1 4ZM2 2L9 15L3 13L-1 4Z" fill="#dd6c8e"/><circle r="4.6" fill="#f9b5c6" stroke="#cf5f82" stroke-width="1"/>`));

const rat = bust('#8f7fa8', '#d6a9b8', crescent(100, 24, 12, 10) + stars([14, 40, 4], [108, 62, 3]) + `<path d="M18 122C22 98 40 88 60 88S98 98 102 122Z" fill="#33203a"/><path d="M34 122L48 90L60 104L72 90L86 122Z" fill="#7d2f4e"/><path d="M30 108C28 92 36 84 44 84L56 100L42 116ZM90 108C92 92 84 84 76 84L64 100L78 116Z" fill="#402a49"/><circle cx="60" cy="103" r="4" fill="#e9c98f" stroke="#b9854f"/>`
  + two(`<circle cx="25" cy="48" r="16" fill="#8b7f92"/><circle cx="25" cy="49" r="10.5" fill="#eeb1b9"/>`)
  + `<path d="M60 34C80 34 87 48 84 62C82 74 70 80 66 90C64 95 56 95 54 90C50 80 38 74 36 62C33 48 40 34 60 34Z" fill="#a79bab"/><path d="M60 62C70 64 72 72 66 88C64 94 56 94 54 88C48 72 50 64 60 62Z" fill="#d9cfd8"/>`
  + `<circle cx="46" cy="59" r="7" fill="#fff"/><circle cx="74" cy="59" r="7" fill="#fff"/><circle cx="48" cy="60" r="3.4" fill="#b3274b"/><circle cx="76" cy="60" r="3.4" fill="#b3274b"/><circle cx="48.5" cy="60" r="1.6" fill="#1d1020"/><circle cx="76.5" cy="60" r="1.6" fill="#1d1020"/><path d="M37 57C40 50 50 50 54 59L53 53C48 47 40 48 37 51ZM83 57C80 50 70 50 66 59L67 53C72 47 80 48 83 51Z" fill="#8b7f92"/>` + line('M37 49L53 55M83 45L67 53', '#33203a', 3)
  + `<circle cx="74" cy="59" r="9" fill="none" stroke="#e9c98f" stroke-width="1.8"/>` + line('M82 64C86 74 85 82 82 88', '#e9c98f', 1.2)
  + `<ellipse cx="60" cy="79" rx="5.5" ry="4.3" fill="#ee8fa0"/><ellipse cx="58.5" cy="77.5" rx="1.8" ry="1" fill="#fff" opacity=".7"/>` + line('M60 84C52 82 48 88 40 83C37 81 37 77 40 77M60 84C68 82 72 88 80 83C83 81 83 77 80 77', '#33203a', 2.4) + `<path d="M57 87h6v5l-3 1.5l-3-1.5z" fill="#fffdf6" stroke="#cbb9c4" stroke-width=".7"/>`
  + `<path d="M38 36C38 14 44 6 52 8C57 9 62 9 67 8C76 5 82 14 83 36Z" fill="#251629"/><path d="M37 28C50 34 70 34 83.5 28V37C70 43 50 43 37 37Z" fill="#a83a5c"/><path d="M14 40C30 32 92 32 106 38C98 47 78 45 60 45S22 50 14 40Z" fill="#33203a"/><path d="M14 40C30 36 92 36 106 38" fill="none" stroke="#5a3f63" stroke-width="1.3"/>` + g('translate(80 30) rotate(24)', `<path d="M0 6C-5-6-2-18 6-24C10-14 8-2 0 6Z" fill="#e9c98f"/>` + line('M0 6C2-4 4-14 6-22', '#b9854f', 1)));

const petals = (n: number, r: number, w: number, h: number, c: string, off = 0) => Array.from({ length: n }, (_, i) => g(`rotate(${i * 360 / n + off} 60 62) translate(60 ${62 - r})`, `<path d="M0 ${-h}C${w} ${-h * .5} ${w} ${h * .4} 0 ${h * .7}C${-w} ${h * .4} ${-w} ${-h * .5} 0 ${-h}Z" fill="${c}"/>`)).join('');
const kitten = bust('#fbe0c2', '#f7cbd0', stars([12, 16, 4], [108, 18, 5]) + `<path d="M30 122C32 106 44 98 60 98S88 106 90 122Z" fill="#e2a968"/><path d="M46 122C47 110 52 104 60 104S73 110 74 122Z" fill="#fbe6cd"/>`
  + two(`<circle cx="30" cy="22" r="11" fill="#c98549"/><circle cx="31" cy="23" r="6.5" fill="#f3c9a0"/>`)
  + petals(16, 38, 11, 17, 'url(#mane)') + petals(16, 33, 10, 15, '#e5ad6d', 11.25) + `<circle cx="60" cy="62" r="33" fill="#f0c48c"/>` + `<circle cx="60" cy="62" r="33" fill="none" stroke="#c98549" stroke-width="1.5" stroke-dasharray="3 3.4"/>`
  + two(`<path d="M35 52C33 42 35 35 38 32C44 34 50 38 53 43Z" fill="#fff6ee"/><path d="M38.5 46C37.5 41 38.5 38 40 36.5C43 38 46 40 48 43Z" fill="#f6b9c2"/>`)
  + `<path d="M60 39C77 39 87 50 87 64C87 79 75 88 60 88S33 79 33 64C33 50 43 39 60 39Z" fill="#fffaf5"/><path d="M60 39C66 39 71 40 75 43C71 49 66 51 60 51S49 49 45 43C49 40 54 39 60 39Z" fill="#f3d3b4"/>` + line('M60 41V47M53.5 42L54.5 47M66.5 42L65.5 47', '#dca877', 1.8)
  + two(eye(47, 64, 7.6, '#8fc0a4') + line('M39 61L35.5 58.5', '#2b1a2c', 1.6) + `<ellipse cx="40" cy="75" rx="5" ry="3" fill="#f8b7c0" opacity=".85"/>` + line('M38 78L27 77M38 81L28 83', '#d8bfae', 1.2))
  + `<path d="M56.5 72.5C56.5 70.5 63.5 70.5 63.5 72.5C63.5 74.5 61 76 60 76S56.5 74.5 56.5 72.5Z" fill="#ea8398"/>` + line('M60 76V78C58 81 54 81 52.5 79M60 78C62 81 66 81 67.5 79', '#6b4250', 1.6)
  + `<path d="M44 96C50 103 70 103 76 96L78 100C70 110 50 110 42 100Z" fill="#c98549"/><path d="M60 101L53 97V109ZM60 101L67 97V109Z" fill="#ee7f9f"/><circle cx="60" cy="103" r="2.8" fill="#fbc4d0"/>`);

export const AV_NAMES = ['Husky', 'Pudel', 'Szczur', 'Kotek'];
export const AVATARS = [husky, poodle, rat, kitten];

const uri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
export const faceClass = (f: Face) => f.k === 'num' ? `f-n${f.n}` : `f-${f.k}`;
/** Każdy rysunek trafia do arkusza stylów raz, a karty tylko wskazują klasę. */
export function installArt() {
  const css = [...Object.entries(NUM).map(([n, s]) => `.f-n${n}{background-image:${uri(s)}}`), ...Object.entries(SPEC).map(([k, s]) => `.f-${k}{background-image:${uri(s)}}`), `.bk{background-image:${uri(BACK)}}`, ...AVATARS.map((s, i) => `.av${i}{background-image:${uri(s)}}`)];
  document.head.append(Object.assign(document.createElement('style'), { textContent: css.join('\n') }));
}
