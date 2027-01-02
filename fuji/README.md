# Nastawnik X-S20

Asystent ustawień aparatu Fujifilm X-S20 z obiektywem XF 16-50 mm f/2.8-4.8. Robisz zdjęcie otoczenia, piszesz, co Ci nie pasuje, a aplikacja mówi, co zmienić i gdzie to ustawić. Nieoficjalna.

Działa na dwa sposoby:

- **Bez klucza:** reguły w `js/engine.js` rozumieją typowe uwagi po polsku. Zdjęcie nie opuszcza telefonu, a aplikacja działa bez zasięgu.
- **Z Gemini:** model ogląda zdjęcie i rozumie dowolne zdania. Gdy nie odpowiada, aplikacja wraca do reguł.

Gemini włącza się na dwa sposoby. Zwykły to **Ustawienia → Połącz ze Spiżarnią**: zapytania idą przez `/api/nastawnik` w Workerze z repozytorium `food-organizer`, który trzyma klucz, a telefon dostaje tylko przepustkę na 180 dni. Drugi to własny klucz.

**Klucza nigdy nie wpisuj do kodu, bo repozytorium jest publiczne.** Wkleja się go w Ustawieniach aplikacji i zostaje w `localStorage` przeglądarki. Widzą go inne strony pod `kamknap.github.io`, więc w Google Cloud warto ograniczyć klucz do Gemini API i do adresu `https://kamknap.github.io/*`.

| Plik | Rola |
|---|---|
| `js/data.js` | zakresy ustawień, symulacje filmów, obiektyw |
| `js/engine.js` | propozycja startowa, reakcje na uwagi, ograniczenia aparatu, szacunek czasu i ISO |
| `js/photo.js` | EXIF, pomiary zdjęcia, przybliżony podgląd |
| `js/gemini.js` | pytanie do Gemini; nazwy modeli są w `MODELS` |
| `js/ui.js`, `style.css` | ekran |

Każda wartość, także z Gemini, przechodzi przez `coerce()` i `normalize()`, więc aplikacja nie poda ustawienia, którego aparat nie ma.

Nowy obiektyw: zmień `LENS` w `js/data.js`. Po każdej zmianie plików podnieś `V` w `sw.js`. Testy: `npm test`. Krój Archivo: SIL Open Font License 1.1.
