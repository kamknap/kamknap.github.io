# Sen

Karciana gra dla 2–4 osób, każda na swoim telefonie. Otwiera się z linku, bez instalacji i bez płatnego serwera. Nieoficjalna, na zasadach karcianego „Snu”.

## Architektura

Nie ma serwera gry. Telefon osoby, która tworzy pokój, jest **gospodarzem**: trzyma pełny stan, tasuje i sprawdza każdy ruch. Pozostałe telefony wysyłają prośby (`Action`) i dostają swój wycinek stanu (`View`).

```
telefon gracza ──Action──▶ przekaźniki MQTT ──▶ telefon gospodarza (engine.ts)
telefon gracza ◀──View──── (tylko szyfrogram) ◀── viewOf(gra, gracz)
```

| Plik | Rola |
|---|---|
| `src/model.ts` | wszystkie typy: `Game`, `View`, `Action`, `Ev`, wiadomości |
| `src/engine.ts` | zasady: `apply(gra, gracz, ruch)` i `viewOf(gra, gracz)` |
| `src/bot.ts` | bot; korzysta tylko z kart, które sam widział |
| `src/net.ts` | MQTT przez WebSocket i szyfrowanie |
| `src/game.ts` | `Host` i `Guest`: pokój, ruchy, rozłączenia, powroty |
| `src/art.ts`, `src/sfx.ts` | ilustracje SVG i dźwięki Web Audio |
| `src/ui.ts`, `style.css` | ekrany i animacje |
| `js/` | wynik `npm run build`, to ładuje przeglądarka |

### Najważniejsze typy

```ts
type Kind = 'num' | 'take2' | 'peek' | 'swap';
interface Face { k: Kind; n: number }            // n = liczba kruków
interface Card extends Face { id: number }       // id zna tylko gospodarz

interface Game {                                 // tylko na telefonie gospodarza
  v: number; mode: 'classic' | 'hard'; phase: 'lobby' | 'peek' | 'play' | 'end';
  round: number; turn: number; step: Step;
  deck: Card[]; pile: Card[]; held: Card[]; players: Player[]; ev: Ev[]; result: Result | null;
}
interface PlayerView { name: string; score: number; dream: (Face | null)[] /* null = zakryta */; }
interface View { seat: number; top: Face | null; held: Face[]; players: PlayerView[]; }
```

Pełna wersja jest w `src/model.ts`.

### Ukryte karty

- Zakryta karta wychodzi z telefonu gospodarza jako `null`, więc gracz nie znajdzie jej nawet w narzędziach przeglądarki.
- Wiadomości są szyfrowane kluczem z kodu pokoju, a pod spodem osobnym kluczem ECDH dla każdego gracza. Przekaźnik widzi szyfrogram, a inny gracz, choć zna kod, nie odczyta cudzych kart.
- **Ograniczenie:** pełny stan leży w pamięci telefonu gospodarza. Gra go nie pokazuje, ale gospodarz, który umie podłączyć telefon do narzędzi programisty, mógłby go odczytać. Usunęłoby to dopiero przeniesienie `engine.ts` na serwer.

### Rozłączenia

Stan zapisuje się u gospodarza po każdej zmianie, a miejsce gracza w jego telefonie. Po odświeżeniu, zgaśnięciu ekranu albo utracie sieci wystarczy otworzyć ten sam link. Za nieobecnego gospodarz może włączyć bota. Kto wraca z innej przeglądarki, prosi o swoje miejsce, a gospodarz potwierdza. Gdy gospodarz zamknie aplikację, gra czeka, aż wróci.

## Talia

54 karty: 0–8 po cztery, dziewięć dziewiątek, po trzy „Weź 2” (5 kruków), „Podejrzyj 1” (6) i „Zamień 2” (7). Zmienia się to w `newDeck()` i `CROWS` w `src/engine.ts`.

## Uruchomienie na komputerze

Potrzebny jest Node 22.

```
npm install
npm run build     # src/*.ts -> js/*.js
npm test          # testy zasad i 900 partii botów
npm start         # http://localhost:3000
```

Szyfrowanie w przeglądarce działa tylko przez `https://` albo `localhost`.

## Darmowe opublikowanie

**GitHub Pages:** wrzuć ten folder do publicznego repozytorium, wejdź w Settings → Pages, w Source wybierz „Deploy from a branch”, wskaż gałąź `main` i zapisz. Po około minucie gra działa pod `https://NAZWA.github.io/REPOZYTORIUM/`.

**Bez GitHuba:** te same pliki można przeciągnąć na [Netlify Drop](https://app.netlify.com/drop). Serwer nie wymaga żadnej konfiguracji.

Po każdej zmianie: `npm run build` i wyższy numer `V` w `sw.js`, inaczej telefony zostaną przy starej wersji. Jeśli zmieniają się wiadomości między telefonami, podnieś też `PROTO` w `src/game.ts`.

## Licencje

Ilustracje i kod są własne. Kroje Elsie, Elsie Swash Caps i Alegreya Sans: SIL Open Font License 1.1.
