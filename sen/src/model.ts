// Model danych. Wszystko, co opisuje grę, pokój i wiadomości między telefonami.

/** Rodzaj karty: zwykła albo jedna z trzech krain specjalnych. */
export type Kind = 'num' | 'take2' | 'peek' | 'swap';

/** To, co widać na odkrytej karcie. `n` to liczba kruków. */
export interface Face { k: Kind; n: number }

/** Karta w talii. `id` zna tylko gospodarz: gracz mógłby po nim odgadnąć zakrytą kartę. */
export interface Card extends Face { id: number }

export type Mode = 'classic' | 'hard';
export type Phase = 'lobby' | 'peek' | 'play' | 'end';

/** Krok w turze gracza. */
export type Step =
  | 'start'   // dobiera, bierze odkrytą albo ogłasza pobudkę
  | 'drawn'   // trzyma kartę ze stosu zakrytego
  | 'take2'   // wybiera jedną z dwóch kart
  | 'peek'    // wskazuje kartę do podejrzenia
  | 'seen'    // patrzy na podejrzaną kartę
  | 'swap';   // wskazuje dwie karty do zamiany

/** Miejsce karty na stole: [gracz, pozycja w śnie]. */
export type Spot = [seat: number, slot: number];

/** Ruchy, o które może poprosić gracz. Każdy sprawdza gospodarz. */
export type Action =
  | { t: 'look'; i: number }              // podgląd na starcie rundy
  | { t: 'ready' }                        // koniec podglądania na starcie
  | { t: 'draw' }                         // karta ze stosu zakrytego
  | { t: 'take'; i: number }              // odkryta karta zamiast karty i
  | { t: 'keep'; i: number }              // trzymana karta zamiast karty i
  | { t: 'toss' }                         // odrzucenie trzymanej karty
  | { t: 'use' }                          // użycie mocy trzymanej karty
  | { t: 'pick'; i: number }              // wybór jednej z dwóch kart
  | { t: 'peek'; at: Spot }
  | { t: 'done' }                         // koniec patrzenia na podejrzaną kartę
  | { t: 'swap'; a: Spot; b: Spot }
  | { t: 'wake' };                        // POBUDKA!

/** Jawne zdarzenia. Telefony odtwarzają z nich animacje. */
export type Ev =
  | { n: number; t: 'deal' }
  | { n: number; t: 'draw'; s: number; mix?: boolean }
  | { n: number; t: 'take'; s: number; i: number; inn: Face; out: Face }
  | { n: number; t: 'keep'; s: number; i: number; out: Face }
  | { n: number; t: 'toss'; s: number; out: Face }
  | { n: number; t: 'use'; s: number; out: Face; mix?: boolean }
  | { n: number; t: 'pick'; s: number; i: number; out: Face }
  | { n: number; t: 'peek'; s: number; at: Spot }
  | { n: number; t: 'swap'; s: number; a: Spot; b: Spot }
  | { n: number; t: 'wake'; s: number };
export type EvBody = Ev extends infer E ? E extends Ev ? Omit<E, 'n'> : never : never;

export interface Player {
  name: string; av: number;
  kind: 'host' | 'net' | 'bot';
  gid?: string;          // skrót klucza publicznego telefonu
  ready: boolean;
  off?: boolean;         // brak połączenia
  auto?: boolean;        // chwilowo gra za niego bot
  ack: number;           // numer ostatniego przyjętego ruchu, chroni przed powtórką
  score: number; wins: number;
  dream: Card[];
  looks: number[];       // pozycje podejrzane na starcie
  known: number[];       // id kart, które ten gracz widział (pamięć bota)
}

/** Pełny stan gry. Istnieje tylko na telefonie gospodarza. */
export interface Game {
  v: number;             // rośnie przy każdej zmianie
  mode: Mode; phase: Phase;
  round: number; first: number; turn: number; turns: number;
  step: Step;
  deck: Card[]; pile: Card[]; held: Card[];
  seen: Spot | null;
  players: Player[];
  ev: Ev[]; evn: number;
  result: Result | null;
}

export interface Result { by: number; pts: number[]; win: number[] }

export interface PlayerView {
  name: string; av: number; kind: Player['kind'];
  ready: boolean; off: boolean; auto: boolean;
  score: number; wins: number;
  dream: (Face | null)[];   // null = karta zakryta, jej wartość nie opuszcza telefonu gospodarza
}

/** To, co dostaje jeden gracz. Zakrytych kart tu po prostu nie ma. */
export interface View {
  v: number; seat: number; code: string;
  mode: Mode; phase: Phase; round: number; turn: number; step: Step;
  deck: number; top: Face | null;
  held: Face[];             // tylko dla gracza, który je trzyma
  heldN: number;            // ile kart trzyma gracz w turze (dla pozostałych)
  looks: number;            // ile kart już podejrzałem na starcie
  ack: number;
  players: PlayerView[];
  ev: Ev[]; result: Result | null;
}

export type NoWhy = 'ver' | 'started' | 'full' | 'kick' | 'closed' | 'deny';

/** Wiadomości gracza do gospodarza i odpowiedzi. */
export type ToHost =
  | { t: 'hi'; p: number; name: string; av: number }
  | { t: 'ping'; v: number }
  | { t: 'me'; name: string; av: number }
  | { t: 'ready'; on: boolean }
  | { t: 'act'; k: number; a: Action }
  | { t: 'bye' };
export type ToGuest =
  | { t: 'state'; s: View }
  | { t: 'pong' }
  | { t: 'wait' }
  | { t: 'no'; why: NoWhy };
