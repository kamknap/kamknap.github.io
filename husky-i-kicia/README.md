# Husky i Kicia

Darmowa gra w płytki na zasadach klasycznego Rummikuba. Nieoficjalna, bez reklam i monet.

- `engine.js` zasady, `board.js` położenie układów na stole, `bot.js` komputer, `game.js` gospodarz i gość, `net.js` łączność, `ui.js` ekrany, `art.js` rysunki.
- Przez internet: wiadomości szyfrowane kluczem z kodu gry idą przez publiczne przekaźniki MQTT (lista `BROKERS` w `net.js`).
- Bez internetu: WebRTC w jednej sieci Wi-Fi, parowanie dwoma kodami QR.
- Po każdej zmianie plików podnieś numer `V` w `sw.js`, inaczej telefony zostaną przy starej wersji.
- Testy zasad: `node --test tests/*.test.mjs`

Biblioteki w `lib/`: jsQR (Apache-2.0), qrcode-generator (MIT), krój Gabarito (OFL).
