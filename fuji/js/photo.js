// Zdjęcie: odczyt EXIF, pomiary i przybliżony podgląd. Wszystko liczy się w telefonie.
import { FILMS } from './data.js';
import { coerce, defaults } from './engine.js';

const FILM_TAG = { 0: 'provia', 0x120: 'astia', 0x200: 'velvia', 0x400: 'velvia', 0x500: 'pronegstd', 0x501: 'proneghi', 0x600: 'classicchrome', 0x700: 'eterna', 0x800: 'classicneg', 0x900: 'bleach', 0xa00: 'nostalgic', 0xb00: 'reala' };
const BW_TAG = { 0x300: 'mono', 0x301: 'mono', 0x302: 'mono', 0x303: 'mono', 0x310: 'sepia', 0x500: 'acros', 0x501: 'acrosr', 0x502: 'acrosye', 0x503: 'acrosg' };

/** Czyta z JPEG-a tylko to, czego potrzebujemy. Uszkodzone dane dają pusty obiekt. */
export function readExif(buf) {
  const out = {};
  try {
    const d = new DataView(buf); if (d.getUint16(0) !== 0xffd8) return out;
    let p = 2;
    while (p + 4 < d.byteLength) {
      const mark = d.getUint16(p), len = d.getUint16(p + 2);
      if (mark === 0xffe1 && d.getUint32(p + 4) === 0x45786966) { tiff(d, p + 10, out); break; }
      if ((mark & 0xff00) !== 0xff00 || mark === 0xffda) break;
      p += 2 + len;
    }
  } catch { /* plik bez czytelnego EXIF */ }
  return out;
}
function ifd(d, base, at, le, cb) {
  const n = d.getUint16(base + at, le); if (n > 400) return;
  for (let i = 0; i < n; i++) {
    const e = base + at + 2 + i * 12, type = d.getUint16(e + 2, le), count = d.getUint32(e + 4, le);
    const size = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8][type] || 1, v = size * count > 4 ? base + d.getUint32(e + 8, le) : e + 8;
    const num = () => type === 3 ? d.getUint16(v, le) : type === 4 ? d.getUint32(v, le) : type === 9 ? d.getInt32(v, le) : type === 5 ? d.getUint32(v, le) / d.getUint32(v + 4, le) : type === 10 ? d.getInt32(v, le) / d.getInt32(v + 4, le) : d.getUint8(v);
    const str = () => { let s = ''; for (let j = 0; j < Math.min(count, 64) && d.getUint8(v + j); j++) s += String.fromCharCode(d.getUint8(v + j)); return s.trim(); };
    try { cb(d.getUint16(e, le), num, str, v, count); } catch { /* pojedynczy uszkodzony wpis */ }
  }
}
function tiff(d, base, o) {
  const le = d.getUint16(base) === 0x4949; let sub = 0, note = 0;
  ifd(d, base, d.getUint32(base + 4, le), le, (t, num, str) => { if (t === 0x10f) o.make = str(); if (t === 0x110) o.model = str(); if (t === 0x8769) sub = num(); });
  if (sub) ifd(d, base, sub, le, (t, num, str, v) => {
    if (t === 0x829a) o.t = num(); if (t === 0x829d) o.f = num(); if (t === 0x8827) o.iso = num(); if (t === 0x9204) o.ev = num(); if (t === 0x920a) o.focal = num(); if (t === 0x8822) o.prog = num(); if (t === 0x927c) note = v;
  });
  if (note && /fujifilm/i.test(o.make || '')) ifd(d, note, d.getUint32(note + 8, true), true, (t, num) => {
    if (t === 0x1401) o.film ??= FILM_TAG[num()]; if (t === 0x1003 && BW_TAG[num()]) o.film = BW_TAG[num()]; if (t === 0x1403) o.dr = num();
  });
}
export const exifEv = x => x.f > 0 && x.t > 0 && x.iso > 0 ? Math.log2(x.f * x.f / x.t) - Math.log2(x.iso / 100) : null;

/** Zdjęcie z Fujifilm: ustawienia, na których zostało zrobione. */
export function stateFromExif(x) {
  if (!/fujifilm/i.test(x.make || '')) return null;
  const s = defaults();
  s.mode = { 1: 'M', 2: 'P', 3: 'A', 4: 'S' }[x.prog] || 'A';
  for (const k of ['f', 't', 'focal', 'ev', 'film', 'dr']) { const v = coerce(k, x[k]); if (v !== undefined) s[k] = v; }
  if (s.mode === 'M') s.iso = coerce('iso', x.iso) ?? 'auto';
  return s;
}

export async function load(file) {
  const exif = readExif(await file.slice(0, 262144).arrayBuffer());
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return { exif, url: c.toDataURL('image/jpeg', .82), stats: measure(c) };
}

function measure(src) {
  const c = document.createElement('canvas'); c.width = 160; c.height = Math.max(1, Math.round(160 * src.height / src.width));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
  const a = g.getImageData(0, 0, c.width, c.height).data; let hi = 0, lo = 0, sum = 0, R = 0, B = 0, n = a.length / 4;
  for (let i = 0; i < a.length; i += 4) {
    const y = .2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]; sum += y;
    if (y > 249) hi++; else if (y < 12) lo++; else { R += a[i]; B += a[i + 2]; }
  }
  const r3 = v => Math.round(v * 1000) / 1000;
  return { mean: r3(sum / n / 255), hi: r3(hi / n), lo: r3(lo / n), cast: r3((R - B) / (R + B || 1)) };
}

const WB = { auto: 0, white: -.05, ambience: .05, daylight: 0, shade: .14, fluor1: -.04, fluor2: -.08, fluor3: -.12, tungsten: -.3 };
const warmth = s => s.wb === 'kelvin' ? Math.log2(s.kelvin / 5500) * .35 : WB[s.wb];

/** Rysuje różnicę między `ref` (jak powstało zdjęcie) a `s`. To przybliżenie, nie symulacja matrycy. */
export function render(canvas, img, s, ref) {
  canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
  const g = canvas.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const im = g.getImageData(0, 0, canvas.width, canvas.height), a = im.data, F = FILMS[s.film];
  const [sat, con, lowT, hiT] = ref.film === s.film ? [1, 1, [0, 0, 0], [0, 0, 0]] : F.p;
  const d = k => s[k] - ref[k], w = warmth(s) - warmth(ref), gain = 2 ** d('ev');
  const mul = [1 + w + d('wbr') * .022, 1, 1 - w + d('wbb') * .022], recover = Math.log2(s.dr / ref.dr) * .05;
  const contrast = con * (1 + d('clarity') * .025);
  const lut = mul.map((m, ch) => Uint8ClampedArray.from({ length: 256 }, (_, i) => {
    let v = (((i / 255) ** 2.2) * gain * m) ** (1 / 2.2);
    if (v > .85 && gain * m > 1) v = .85 + .15 * (1 - Math.exp(-(v - .85) / .15));
    v = .5 + (v - .5) * (1 + (contrast - 1) * (1 - Math.abs(v - .5)));
    const hl = Math.max(0, v - .5) * 2, lw = Math.max(0, .5 - v) * 2;
    v += hl * hl * (d('hi') * .035 - recover) - lw * (1 - lw) * d('sh') * .09;
    return v * 255 + lowT[ch] * lw + hiT[ch] * hl;
  }));
  const S = sat * (1 + d('color') * .07) * (s.cce === 'off' ? 1 : s.cce === 'weak' ? 1.04 : 1.08), bw = F.bw && ref.film !== s.film ? F.bw : null;
  const noise = { off: 0, weaksmall: 9, weaklarge: 12, strongsmall: 18, stronglarge: 24 }[s.grain]; let seed = 7;
  for (let i = 0; i < a.length; i += 4) {
    let r = lut[0][a[i]], G = lut[1][a[i + 1]], b = lut[2][a[i + 2]];
    if (bw) { const y = r * bw[0] + G * bw[1] + b * bw[2], t = s.film === 'sepia'; r = y + (t ? 20 : 0); G = y + (t ? 4 : 0); b = y - (t ? 22 : 0); }
    else if (S !== 1) { const y = .299 * r + .587 * G + .114 * b; r = y + (r - y) * S; G = y + (G - y) * S; b = y + (b - y) * S; }
    if (noise) { seed = (seed * 16807) % 2147483647; const z = (seed / 2147483647 - .5) * noise; r += z; G += z; b += z; }
    a[i] = r; a[i + 1] = G; a[i + 2] = b;
  }
  g.putImageData(im, 0, 0);
}
