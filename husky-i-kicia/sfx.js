// Dźwięki tworzone na żywo, a psy i diabeł z prawdziwych nagrań (snd/, źródła w README). Odblokowuje je pierwsze dotknięcie ekranu.
let ac = null, noise = null;
// Nagrania. Zanim się wczytają, gra ich zapasowa wersja syntetyczna.
const FILES = ['hau', 'hauhau', 'pudel', 'wyje', 'warczy', 'skomle', 'diabel'], raw = {}, buf = {}; let asked = false;
export async function load() { if (asked) return; asked = true; await Promise.all(FILES.map(async n => { try { const r = await fetch(`snd/${n}.mp3`); if (!r.ok) throw 0; raw[n] = await r.arrayBuffer(); } catch { asked = false; } })); }
const decode = (c, n) => new Promise((ok, no) => { const d = raw[n].slice(0), p = c.decodeAudioData(d, ok, no); p?.then?.(ok, no); });
async function sample(c, name) { if (!FILES.includes(name)) return null; if (!buf[name]) { if (!raw[name]) return null; buf[name] = await decode(c, name); } return buf[name]; }
export function wake() { load(); try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} return ac; }
function buzz(c) { if (noise?.sampleRate !== c.sampleRate) { noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(); s.buffer = noise; s.loop = true; return s; }
// jeden głos: przebieg wysokości f [[czas, Hz]], głośności g [[czas, 0-1]], filtr, drżenie
export function voice(c, out, t, { type = 'sine', f, g, filter, q = 1, ff, vib, am }) {
  const end = g[g.length - 1][0], src = type === 'noise' ? buzz(c) : c.createOscillator(), amp = c.createGain(); let node = src;
  if (type !== 'noise') { src.type = type; src.frequency.setValueAtTime(f[0][1], t); f.slice(1).forEach(([a, v]) => src.frequency.exponentialRampToValueAtTime(v, t + a)); }
  const lfo = (hz, depth, param) => { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = hz; k.gain.value = depth; o.connect(k).connect(param); o.start(t); o.stop(t + end + .05); };
  if (vib && type !== 'noise') lfo(vib[0], vib[1], src.frequency);
  if (filter) { const b = c.createBiquadFilter(); b.type = filter; b.Q.value = q; b.frequency.setValueAtTime(ff[0][1], t); ff.slice(1).forEach(([a, v]) => b.frequency.exponentialRampToValueAtTime(v, t + a)); node = node.connect(b); }
  if (am) { const m = c.createGain(); m.gain.value = 1 - am[1] / 2; lfo(am[0], am[1] / 2, m.gain); node = node.connect(m); }
  amp.gain.setValueAtTime(.0001, t); g.forEach(([a, v]) => amp.gain.linearRampToValueAtTime(Math.max(v, .0001), t + a));
  node.connect(amp).connect(out); src.start(t); src.stop(t + end + .05);
}
const bark = (at, k = 1) => [[at, { type: 'sawtooth', f: [[0, 520 * k], [.05, 640 * k], [.16, 210 * k]], g: [[.01, .5], [.08, .4], [.17, 0]], filter: 'bandpass', q: 1.2, ff: [[0, 900 * k], [.16, 500 * k]] }], [at, { type: 'noise', g: [[.01, .22], [.1, 0]], filter: 'bandpass', ff: [[0, 1200 * k]] }]];
const ha = (at, h) => [[at, { type: 'sawtooth', f: [[0, h], [.16, h * .75]], g: [[.02, .4], [.09, .3], [.17, 0]], filter: 'bandpass', q: 2, ff: [[0, 800]] }]];
const S = {
  wyje: [[0, { type: 'triangle', f: [[0, 280], [.35, 620], [1.2, 660], [1.9, 380]], vib: [5.5, 11], g: [[.15, .4], [1.2, .5], [1.95, 0]] }], [0, { type: 'sawtooth', f: [[0, 280], [.35, 620], [1.2, 660], [1.9, 380]], vib: [5.5, 11], g: [[.15, .1], [1.2, .13], [1.95, 0]], filter: 'lowpass', ff: [[0, 1100]] }]],
  warczy: [[0, { type: 'sawtooth', f: [[0, 72], [.5, 88], [1.2, 66]], am: [27, .9], g: [[.12, .8], [.9, .9], [1.25, 0]], filter: 'lowpass', q: 3, ff: [[0, 420], [.6, 700], [1.2, 380]] }], [0, { type: 'noise', am: [27, .9], g: [[.12, .2], [.9, .25], [1.25, 0]], filter: 'bandpass', ff: [[0, 500]] }]],
  szczeka: [...bark(0), ...bark(.26)],
  miauczy: [[0, { type: 'sawtooth', f: [[0, 480], [.18, 820], [.5, 760], [.85, 430]], vib: [6, 9], g: [[.07, .3], [.5, .42], [.88, 0]], filter: 'bandpass', q: 2.5, ff: [[0, 900], [.25, 2100], [.85, 900]] }], [0, { type: 'triangle', f: [[0, 480], [.18, 820], [.5, 760], [.85, 430]], vib: [6, 9], g: [[.07, .16], [.5, .2], [.88, 0]] }]],
  mruczy: [[0, { type: 'noise', am: [25, 1], g: [[.15, .8], [.7, .5], [.8, .75], [1.5, 0]], filter: 'lowpass', q: 2, ff: [[0, 260], [.8, 340], [1.5, 240]] }], [0, { type: 'triangle', f: [[0, 98], [1.5, 88]], am: [25, 1], g: [[.15, .5], [1.5, 0]] }]],
  syczy: [[0, { type: 'noise', g: [[.05, .42], [.5, .34], [.85, 0]], filter: 'highpass', ff: [[0, 2600], [.8, 3600]] }]],
  piszczy: [0, .17, .34].map(a => [a, { type: 'sine', f: [[0, 1900], [.05, 2900], [.12, 2200]], g: [[.02, .28], [.08, .24], [.13, 0]] }]),
  skomle: [0, .42].map(a => [a, { type: 'triangle', f: [[0, 700], [.12, 1050], [.36, 620]], vib: [9, 18], g: [[.05, .3], [.2, .32], [.38, 0]] }]),
  smiech: [...ha(0, 230), ...ha(.2, 210), ...ha(.4, 190), ...ha(.6, 165), ...ha(.82, 140)],
  chrapie: [[0, { type: 'noise', am: [32, .8], g: [[.4, .5], [.75, 0]], filter: 'lowpass', q: 4, ff: [[0, 260], [.7, 520]] }], [.95, { type: 'sine', f: [[0, 900], [.5, 520]], g: [[.1, .1], [.5, 0]] }]],
  fanfara: [[0, 523], [.13, 523], [.26, 659], [.42, 784]].map(([a, h]) => [a, { type: 'sawtooth', f: [[0, h], [.3, h]], g: [[.02, .25], [.1, .18], [a > .4 ? .55 : .14, 0]], filter: 'lowpass', ff: [[0, 2200]] }]),
  tura: [[0, 784], [.12, 988], [.24, 1319]].map(([a, h]) => [a, { type: 'sine', f: [[0, h], [.4, h]], g: [[.01, .3], [.45, 0]] }]),
  stuk: [[0, { type: 'sine', f: [[0, 460], [.05, 300]], g: [[.008, .1], [.07, 0]] }], [0, { type: 'noise', g: [[.006, .06], [.045, 0]], filter: 'lowpass', ff: [[0, 1100]] }]],
  dobiera: [[0, { type: 'noise', g: [[.05, .14], [.16, 0]], filter: 'bandpass', ff: [[0, 1200], [.15, 3000]] }], [.15, { type: 'sine', f: [[0, 1100], [.05, 600]], g: [[.004, .22], [.07, 0]] }]],
  nie: [[0, { type: 'triangle', f: [[0, 240], [.09, 200]], g: [[.01, .3], [.1, 0]] }], [.13, { type: 'triangle', f: [[0, 200], [.12, 150]], g: [[.01, .3], [.14, 0]] }]],
  tik: [[0, { type: 'sine', f: [[0, 660], [.05, 660]], g: [[.005, .25], [.08, 0]] }]],
  wygrana: [523, 659, 784, 1047].map((h, i) => [i * .13, { type: 'triangle', f: [[0, h], [.5, h]], g: [[.01, .3], [.5, 0]] }]),
  przegrana: [[0, 392], [.22, 330], [.44, 262]].map(([a, h]) => [a, { type: 'triangle', f: [[0, h], [.3, h * .96]], g: [[.01, .28], [.34, 0]] }]),
  rzut: [[0, { type: 'noise', g: [[.25, .3], [.5, 0]], filter: 'bandpass', q: 1.5, ff: [[0, 400], [.3, 2200], [.5, 900]] }], [.05, { type: 'sine', f: [[0, 1500], [.3, 3000], [.6, 1700]], vib: [16, 160], g: [[.05, .16], [.45, .18], [.6, 0]] }]],
  plask: [[0, { type: 'sine', f: [[0, 190], [.16, 55]], g: [[.004, .8], [.2, 0]] }], [0, { type: 'noise', g: [[.004, .5], [.12, 0]], filter: 'lowpass', ff: [[0, 1800], [.12, 300]] }], [.12, { type: 'sine', f: [[0, 2700], [.14, 1700]], g: [[.02, .2], [.15, 0]] }]],
  pop: [[0, { type: 'sine', f: [[0, 420], [.08, 880]], g: [[.01, .25], [.1, 0]] }]]
};
const GAIN = { szczeka: 2.200, miauczy: 2.400, piszczy: 1.900, skomle: 2, smiech: 3, chrapie: 4.500, fanfara: 1.800, mruczy: 1.600, dobiera: 1.600 };
const SPARE = { hau: 'szczeka', hauhau: 'szczeka', pudel: 'szczeka', diabel: 'smiech' };
export const names = [...new Set([...Object.keys(S), ...FILES])];
export async function render(c, name, t = 0) { let b = null; try { b = await sample(c, name); } catch {} if (b) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = .8; s.connect(g).connect(c.destination); s.start(Math.max(t, c.currentTime)); return; } const out = c.createGain(); out.gain.value = .6 * (GAIN[name] || 1); out.connect(c.destination); (S[name] || S[SPARE[name]] || []).forEach(([at, v]) => voice(c, out, t + at, v)); }
export function play(name) { const c = wake(); if (c && c.state === 'running') render(c, name, c.currentTime + .01).catch(() => {}); }
