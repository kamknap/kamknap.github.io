import test from 'node:test';
import assert from 'node:assert/strict';
import { S, KEYS, SUBJECTS, LIGHTS, QUICK, opts } from '../js/data.js';
import { adjust, applyChanges, coerce, defaults, estimate, normalize, recommend, visible, widest } from '../js/engine.js';
import { exifEv, readExif, stateFromExif } from '../js/photo.js';

const ctx = { subject: 'any', light: 'cloud' };
const valid = s => KEYS.forEach(k => assert.ok(opts(k).includes(Array.isArray(S[k].o) ? s[k] : String(s[k])), `${k}=${s[k]}`));
const go = (text, s = defaults(), c = ctx) => { const r = adjust(s, text, c); valid(r.state); return r; };

test('obiektyw: największy otwór zależy od ogniskowej', () => {
  assert.equal(widest(16), 2.8); assert.equal(widest(35), 4); assert.equal(widest(50), 4.8);
  assert.equal(normalize({ ...defaults(), focal: 50, f: 2.8 }).f, 4.8);
});
test('DR400 wymaga ISO 640', () => {
  assert.equal(normalize({ ...defaults(), dr: 400, iso: 160 }, ['dr']).iso, 640);
  assert.equal(normalize({ ...defaults(), dr: 400, iso: 160 }, ['iso']).dr, 100);
});
test('każda propozycja startowa jest poprawna', () => {
  for (const subject of Object.keys(SUBJECTS)) for (const light of [null, ...Object.keys(LIGHTS)]) for (const stats of [null, { hi: .2, lo: .3, cast: .4 }]) {
    const r = recommend({ subject, light, stats }); valid(r.state); estimate(r.state, { subject, light });
  }
});
test('szacunek ekspozycji zgadza się z regułą słoneczną', () => {
  const e = estimate({ ...defaults(), f: 16, iso: 160 }, { light: 'sun' });
  assert.ok(Math.abs(Math.log2(e.t * 160)) < .5, `${e.t}`);
});
test('zdania użytkownika', () => {
  assert.ok(go('Zdjęcie jest za ciemne').state.ev > 0);
  assert.ok(go('za jasne').state.ev < 0);
  assert.ok(go('zrób trochę ciemniej').state.ev < 0);
  const sky = go('Niebo jest przepalone').state; assert.equal(sky.dr, 200); assert.ok(sky.hi < 0 && sky.ev < 0);
  const sky2 = go('niebo za jasne').state; assert.ok(sky2.ev > -.5 && sky2.dr === 200);
  const sh = go('cienie są za ciemne').state; assert.ok(sh.sh < 0); assert.equal(sh.ev, 0);
  const b = go('chcę rozmyte tło').state; assert.equal(b.focal, 50); assert.equal(b.f, 4.8);
  assert.ok(go('wszystko ma być ostre').state.f >= 8);
  const m = go('dziecko wyszło rozmazane').state; assert.equal(m.mode, 'S'); assert.ok(m.t <= 1 / 400);
  const y = go('kolory są za żółte').state; assert.ok(y.wbb > 0);
  assert.equal(go('za żółte', defaults(), { subject: 'inside', light: 'indoor' }).state.wb, 'white');
  assert.ok(go('chcę cieplejsze kolory').state.wbr > 0);
  assert.equal(go('za dużo szumu').state.isomax, 3200);
  assert.ok(go('nudne kolory').state.color > 0);
  assert.equal(go('nudne kolory', defaults(), { subject: 'land' }).state.film, 'velvia');
  assert.equal(go('chcę czarno-białe').state.film, 'acros');
  assert.equal(go('coś w stylu starej kliszy').state.film, 'classicneg');
  assert.equal(go('odbicia w szybie').state.filter, 'cpl');
  assert.equal(go('woda ma być gładka').state.t, 1);
  const st = go('chcę gwiazdy').state; assert.equal(st.mode, 'M'); assert.equal(st.t, 15);
  const v = go('mam f/8, iso 800 i 35 mm').state; assert.equal(v.f, 8); assert.equal(v.iso, 800); assert.equal(v.focal, 35);
  assert.equal(go('ustaw 5600K').state.kelvin, 5600);
  assert.equal(go('dzień dobry').understood, false);
  assert.equal(go('nie chcę velvii', { ...defaults(), film: 'velvia' }).state.film, 'provia');
});
test('uwagi się sumują i nigdy nie wychodzą poza zakres', () => {
  let s = defaults(); for (let i = 0; i < 15; i++) s = go('bardzo za ciemne, nudne kolory, niebo przepalone', s).state;
  for (let i = 0; i < 15; i++) s = go('rozmazane, za dużo szumu, płaskie', s).state;
  assert.equal(s.hi <= 4, true);
});
test('odpowiedź Gemini jest filtrowana', () => {
  const r = applyChanges(defaults(), [{ key: 'f', value: 'f/1.4', why: 'x' }, { key: 'film', value: 'Kodachrome' }, { key: 'film', value: 'ETERNA', why: 'y' }, { key: 'rm', value: '1' }, { key: 't', value: '1/500' }, { key: 'ev', value: '+0.7' }]);
  valid(r.state); assert.equal(r.state.f, widest(23)); assert.equal(r.state.film, 'eterna'); assert.equal(r.state.ev, .67);
  assert.deepEqual(applyChanges(defaults(), null).changed, []);
  assert.equal(coerce('iso', 'Auto'), 'auto'); assert.equal(coerce('wbr', '-2'), -2); assert.equal(coerce('dr', 'DR400'), 400);
});
test('widoczność', () => {
  const a = visible(defaults()); assert.ok(!a.includes('t') && a.includes('f'));
  assert.ok(!visible({ ...defaults(), film: 'acros' }).includes('color'));
});
test('każda gotowa uwaga coś zmienia', () => {
  for (const subject of Object.keys(SUBJECTS)) for (const text of QUICK[subject] || QUICK.any) for (const light of [null, 'cloud']) {
    const c = { subject, light }, r = go(text, recommend(c).state, c);
    assert.ok(r.understood && (r.changed.length || r.notes.length), `${subject}: ${text}`);
  }
});
test('zdjęcie z Fujifilm: ustawienia i symulacja z EXIF', () => {
  const b = Buffer.alloc(400), u2 = (o, v) => b.writeUInt16LE(v, o), u4 = (o, v) => b.writeUInt32LE(v, o);
  const ent = (o, tag, type, count, v) => { u2(o, tag); u2(o + 2, type); u4(o + 4, count); u4(o + 8, v); };
  b.write('II'); u2(2, 42); u4(4, 8); u2(8, 2); ent(10, 0x10f, 2, 9, 180); ent(22, 0x8769, 4, 1, 40); b.write('FUJIFILM\0', 180, 'latin1');
  u2(40, 5); ent(42, 0x829a, 5, 1, 200); ent(54, 0x829d, 5, 1, 208); ent(66, 0x8822, 3, 1, 3); ent(78, 0x8827, 3, 1, 640); ent(90, 0x927c, 7, 60, 220);
  u4(200, 1); u4(204, 250); u4(208, 56); u4(212, 10);
  b.write('FUJIFILM', 220, 'latin1'); u4(228, 12); u2(232, 2); ent(234, 0x1401, 3, 1, 0x800); ent(246, 0x1403, 3, 1, 400);
  const head = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 0]); head.writeUInt16BE(b.length + 8, 4);
  const jpg = Buffer.concat([head, Buffer.from('Exif\0\0', 'latin1'), b]), x = readExif(new Uint8Array(jpg).buffer), s = stateFromExif(x);
  assert.equal(s.film, 'classicneg'); assert.equal(s.f, 5.6); assert.equal(s.dr, 400); assert.equal(s.mode, 'A'); assert.ok(Math.abs(exifEv(x) - 10.25) < .1);
  assert.deepEqual(readExif(new Uint8Array(jpg.subarray(0, 30)).buffer).film, undefined);
});
