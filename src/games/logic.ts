// Regeln der Mini-Games ohne React. Zufall kommt von außen, damit sich alles testen lässt.
import { isTheme, type ThemeId } from '../game/themes';
import type { Themed } from './content';

type Random = () => number;

export type GameId = 'bus' | 'imposter' | 'forehead' | 'bomb' | 'scale' | 'bluff' | 'finger' | 'who' | 'ideas';
export type GameInfo = {
  id: GameId;
  title: string;
  /** Ein Satz für die Startseite des Spiels. */
  tagline: string;
  /** Farbe der Kachel und des Spiels, aus derselben Palette wie die Spielerfarben. Weiße Schrift muss darauf lesbar sein. */
  color: string;
  /** Wie viele mitspielen. Fehlt, wenn niemand ausgewählt werden muss. */
  players?: readonly [min: number, max: number];
  crowd: string;
  themed: boolean;
  how: readonly string[];
};

export const GAMES: readonly GameInfo[] = [
  {
    id: 'bus', title: 'Busfahren', tagline: 'Vier Karten, vier Tipps. Wer falsch liegt, trinkt.', color: '#2B7A4B', players: [2, 6], crowd: '2 bis 6 Personen', themed: false,
    how: [
      'Jeder sammelt vier Karten. Vor jedem Aufdecken wird getippt.',
      'Runde 1: Rot oder Schwarz? Es geht um 1 Schluck.',
      'Runde 2: Höher oder tiefer als deine erste Karte? 2 Schlücke.',
      'Runde 3: Innerhalb oder außerhalb deiner ersten beiden Karten? 3 Schlücke.',
      'Runde 4: Herz, Karo, Pik oder Kreuz? 4 Schlücke.',
      'Richtig: Du verteilst die Schlücke. Falsch: Du trinkst selbst.',
    ],
  },
  {
    id: 'imposter', title: 'Imposter', tagline: 'Alle kennen das Wort. Nur eine Person blufft.', color: '#7A45BD', players: [3, 6], crowd: '3 bis 6 Personen', themed: true,
    how: [
      'Gebt das Handy reihum weiter. Alle sehen dasselbe geheime Wort, nur der Imposter sieht bloß das Thema.',
      'Sagt der Reihe nach je einen Hinweis zum Wort. Nicht zu deutlich, sonst errät es der Imposter.',
      'Zeigt nach zwei Runden gleichzeitig auf die Person, die ihr verdächtigt.',
      'Ist es der Imposter, darf er das Wort noch erraten und so doch gewinnen.',
    ],
  },
  {
    id: 'forehead', title: 'Stirnraten', tagline: '60 Sekunden, ein Handy, viele Hinweise.', color: '#B9500A', players: [2, 6], crowd: '2 bis 6 Personen', themed: true,
    how: [
      'Eine Person hält sich das Handy quer an die Stirn, der Bildschirm zeigt zu den anderen.',
      'Die anderen erklären den Begriff, ohne ihn zu nennen.',
      'Erraten: Handy nach unten kippen. Weiter: nach oben kippen. Dazwischen wieder gerade halten.',
      'Nach 60 Sekunden ist die nächste Person dran.',
    ],
  },
  {
    id: 'bomb', title: '...BOOM', tagline: 'Antworten, weitergeben, nicht hochgehen.', color: '#D92D20', players: [2, 6], crowd: '2 bis 6 Personen', themed: true,
    how: [
      'Die App nennt ein Stichwort und zündet die Bombe. Wie lange sie tickt, weiß niemand.',
      'Sagt etwas Passendes und gebt das Handy sofort weiter. Nichts zählt doppelt.',
      'Bei wem die Bombe hochgeht, der verliert die Runde.',
    ],
  },
  {
    id: 'scale', title: 'Skala', tagline: 'Ein Hinweis, ein Zeiger, ein geheimer Punkt.', color: '#0B7285', players: [2, 6], crowd: '2 bis 6 Personen', themed: true,
    how: [
      'Eine Person sieht einen geheimen Punkt zwischen zwei Gegensätzen.',
      'Sie nennt einen Hinweis, der genau dort liegt, zum Beispiel ein Gericht zwischen „mild“ und „scharf“.',
      'Die anderen einigen sich und stellen den Regler ein.',
      'Je näher, desto mehr Punkte. Ihr spielt gemeinsam.',
    ],
  },
  {
    id: 'bluff', title: 'Bluff', tagline: 'Erfinde die beste Lüge und finde die Wahrheit.', color: '#B32D6E', players: [3, 6], crowd: '3 bis 6 Personen', themed: true,
    how: [
      'Zu einer kuriosen Frage erfindet jeder heimlich eine glaubwürdige falsche Antwort.',
      'Danach geht das Handy noch einmal herum und jeder sucht die echte.',
      'Richtig gefunden: 2 Punkte. Für jeden, der auf deine Antwort hereinfällt: 1 Punkt.',
    ],
  },
  {
    id: 'finger', title: 'Letzter Finger', tagline: 'Alle Finger drauf. Einer bleibt übrig.', color: '#2563C9', crowd: '2 bis 8 Personen', themed: false,
    how: [
      'Bis 5 Personen: Legt alle gleichzeitig einen Finger auf den Bildschirm und haltet still.',
      'Bis 8 Personen: Tippt nacheinander auf eine freie Stelle und merkt euch die Farbe eures Punkts. Noch einmal antippen entfernt ihn.',
      'Die App lässt einen Punkt nach dem anderen ausscheiden.',
      'Wer übrig bleibt, ist es. Was das bedeutet, macht ihr euch vorher aus.',
    ],
  },
  {
    id: 'who', title: 'Wer bin ich?', tagline: 'Alle wissen, wer du bist. Nur du nicht.', color: '#8C6200', players: [2, 6], crowd: '2 bis 6 Personen', themed: true,
    how: [
      'Jede Person ist jemand Berühmtes, weiß aber nicht wer. Die Namen wählt die App oder ihr denkt sie euch füreinander aus.',
      'Bist du dran, drehst du den Bildschirm zu den anderen, ohne hinzuschauen. Sie sehen deinen Namen.',
      'Stell Fragen, auf die man nur mit Ja oder Nein antworten kann, zum Beispiel „Lebe ich noch?“',
      'Bei Ja fragst du weiter. Bei Nein tippen die anderen auf „Nein“ und die nächste Person ist dran.',
      'Wer den eigenen Namen als Erster errät, gewinnt. Die anderen spielen weiter, bis nur noch eine Person übrig ist.',
    ],
  },
  {
    id: 'ideas', title: 'Kopfkino', tagline: 'Vorspielen, erklären oder zeichnen.', color: '#4A5568', players: [2, 6], crowd: '2 bis 6 Personen', themed: false,
    how: [
      'Du siehst geheim drei Begriffe. Der leichte bringt 1 Punkt, der schwere 3.',
      'Such dir einen aus und entscheide: Pantomime, Erklären oder Zeichnen.',
      'Manchmal gibt es eine Extra-Regel. Sie bringt 1 Punkt mehr.',
      'Die anderen haben 60 Sekunden zum Raten.',
      'Erraten: Du und die Person, die es erraten hat, bekommt beide die Punkte.',
    ],
  },
];

export function shuffle<T>(list: readonly T[], random: Random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Drawn<T> = { item: T; theme: Themed };
/** Zieht aus einem Vorrat, ohne etwas zu wiederholen, bis alles dran war. */
export function deckOf<T>(pool: Record<Themed, readonly T[]>, random: Random = Math.random) {
  const all = (Object.keys(pool) as Themed[]).filter(isTheme).flatMap((theme) => pool[theme].map((item) => ({ item, theme })));
  let used = new Set<T>();
  return (theme: ThemeId): Drawn<T> => {
    const fits = all.filter((x) => theme === 'mix' || x.theme === theme);
    let free = fits.filter((x) => !used.has(x.item));
    if (!free.length) {
      used = new Set([...used].filter((item) => !fits.some((x) => x.item === item)));
      free = fits;
    }
    const drawn = free[Math.floor(random() * free.length)];
    used.add(drawn.item);
    return drawn;
  };
}

/** Wer bin ich?: die nächste Person in der Reihe, die sich noch nicht erraten hat. */
export function nextAsker(players: readonly number[], current: number, found: readonly number[]): number {
  const at = players.indexOf(current);
  return [...players.slice(at + 1), ...players.slice(0, at + 1)].find((p) => !found.includes(p)) ?? current;
}

// Busfahren
export type Suit = 'hearts' | 'diamonds' | 'spades' | 'clubs';
/** `value`: 2–10, 11 Bube, 12 Dame, 13 König, 14 Ass. */
export type PlayingCard = { suit: Suit; value: number };
export const SUITS: readonly { id: Suit; name: string }[] = [
  { id: 'hearts', name: 'Herz' },
  { id: 'diamonds', name: 'Karo' },
  { id: 'spades', name: 'Pik' },
  { id: 'clubs', name: 'Kreuz' },
];
export const isRed = ({ suit }: PlayingCard) => suit === 'hearts' || suit === 'diamonds';
export const rankOf = ({ value }: PlayingCard) => ({ 11: 'B', 12: 'D', 13: 'K', 14: 'A' })[value] ?? `${value}`;
export const fullDeck = (): PlayingCard[] => SUITS.flatMap(({ id }) => Array.from({ length: 13 }, (_, i) => ({ suit: id, value: i + 2 })));

export type Guess = 'red' | 'black' | 'higher' | 'lower' | 'inside' | 'outside' | Suit;
export const BUS_ROUNDS: readonly { question: string; options: readonly { id: Guess; label: string; suit?: Suit }[] }[] = [
  { question: 'Rot oder Schwarz?', options: [{ id: 'red', label: 'Rot' }, { id: 'black', label: 'Schwarz' }] },
  { question: 'Höher oder tiefer?', options: [{ id: 'higher', label: 'Höher' }, { id: 'lower', label: 'Tiefer' }] },
  { question: 'Innerhalb oder außerhalb?', options: [{ id: 'inside', label: 'Innerhalb' }, { id: 'outside', label: 'Außerhalb' }] },
  { question: 'Welches Symbol?', options: SUITS.map(({ id, name }) => ({ id, label: name, suit: id })) },
];

/** Stimmt der Tipp? Bei gleichem Wert in Runde 2 und 3 entscheidet die Hausregel `tieWins`. */
export function guessRight(guess: Guess, card: PlayingCard, hand: readonly PlayingCard[], tieWins: boolean): boolean {
  switch (guess) {
    case 'red':
    case 'black':
      return isRed(card) === (guess === 'red');
    case 'higher':
    case 'lower':
      if (card.value === hand[0].value) return tieWins;
      return card.value > hand[0].value === (guess === 'higher');
    case 'inside':
    case 'outside': {
      const [low, high] = [hand[0].value, hand[1].value].sort((a, b) => a - b);
      if (card.value === low || card.value === high) return tieWins;
      return (card.value > low && card.value < high) === (guess === 'inside');
    }
    default:
      return card.suit === guess;
  }
}

export const sips = (n: number) => `${n} ${n === 1 ? 'Schluck' : 'Schlücke'}`;

/** Punkte bei Skala für den Abstand zwischen Regler und Ziel (0–100). */
export const scalePoints = (distance: number) => (distance <= 4 ? 4 : distance <= 10 ? 3 : distance <= 18 ? 2 : distance <= 26 ? 1 : 0);

/** Vergleichsform einer Antwort: ohne Groß- und Kleinschreibung, Satzzeichen und Artikel am Anfang. */
export const answerKey = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^((der|die|das|den|dem|ein|eine|einen|einem|einer|nach|mit|aus|von|als|am|in|ins)\s+(?=\S))+/, '');

/** Bluff: 2 Punkte für die richtige Antwort, 1 für jeden Hereingefallenen. `votes`: Spieler → Verfasser der gewählten Antwort, null = die echte. */
export function bluffPoints(players: readonly number[], votes: Record<number, number | null>): Record<number, number> {
  return Object.fromEntries(players.map((p) => [p, (votes[p] === null ? 2 : 0) + players.filter((q) => q !== p && votes[q] === p).length]));
}
