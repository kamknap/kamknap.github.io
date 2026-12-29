# Husky i Kicia

Darmowa gra w płytki na zasadach klasycznego Rummikuba. Nieoficjalna, bez reklam i monet.

- `engine.js` zasady, `bot.js` komputer, `game.js` gospodarz i gość, `net.js` łączność, `ui.js` ekrany, `art.js` rysunki i teksty, `sfx.js` dźwięki.
- Przez internet: wiadomości szyfrowane kluczem z kodu gry idą przez publiczne przekaźniki MQTT (lista `BROKERS` w `net.js`).
- Bez internetu: WebRTC w jednej sieci Wi-Fi, parowanie dwoma kodami QR.
- Po każdej zmianie plików podnieś numer `V` w `sw.js`, inaczej telefony zostaną przy starej wersji.
- Testy zasad: `node --test tests/engine.test.mjs`

Biblioteki w `lib/`: jsQR (Apache-2.0), qrcode-generator (MIT), kroje Bodoni Moda i Jost (OFL).

## Nagrania w `snd/`
Wszystkie na licencji CC0 (domena publiczna), przycięte i przerobione:
- `hau`: „DogBARKING.wav”, ahill86, freesound.org/s/207124 (przez zbiór ESC-10)
- `hauhau`: „A dog barking (close recording)”, felix.blume, freesound.org/s/199261 (ESC-10)
- `pudel`: „one bark of a poodle dog”, fabiopx, freesound.org/s/170015 (ESC-10)
- `skomle`: „MABEL 1.aif”, Bobby Beck, freesound.org/s/32318 (ESC-10)
- `warczy`: „angerdog5”, MissLav; `wyje`: „howl” z 80 CC0 creature SFX; `diabel`: „Laugh1” z MMRetroArcadeSoundsPack. Te trzy przez zbiór lavender.pet CC0 sounds.
