// Auslosung des Tabuworts: Erst schreibt jede Person heimlich ein Wort. Ist eines doppelt, gilt es sofort.
// Sonst stimmt jede Person für ein fremdes Wort ab. Wer welches Wort geschrieben hat, zeigt die App nie.
import { PLAYER_COUNT, type Ballot, type GameState, type WordOrigin } from './game';
import { slotKey, type Slot } from './content';
import { completeStep, partSteps, setWord, type Step } from './plan';

export const WORD_LENGTH = 30;

export const emptyBallot = (): Ballot => ({ words: Array(PLAYER_COUNT).fill(null), votes: Array(PLAYER_COUNT).fill(null) });

/** „Super!“, „super“ und „SUPER“ sind dasselbe Wort. */
export const sameWordKey = (word: string) =>
  word
    .normalize('NFC')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[\s.,;:!?"'´`„“”‚‘’«»()\-–—]+/g, '');

export type Turn = { round: 'write' | 'vote'; player: number };

/** Wer als Nächstes dran ist. Beide Runden beginnen bei der ersten Person. */
export function turnOf(state: GameState, day: number, slot: Slot = 'word'): Turn {
  const { words, votes } = state.ballots[slotKey(day, slot)] ?? emptyBallot();
  const writer = words.indexOf(null);
  return writer >= 0 ? { round: 'write', player: writer } : { round: 'vote', player: Math.max(0, votes.indexOf(null)) };
}

/** Wer das Handy für diesen Schritt als Nächstes braucht. undefined = alle zusammen. */
export const playerOf = (state: GameState, step: Step): number | undefined =>
  step.kind === 'word' && step.part === 'start' ? turnOf(state, step.day, step.slot).player : step.player;

/** Alle Wörter, alphabetisch: Die Reihenfolge verrät nicht, von wem sie sind. Nur das eigene ist markiert. */
export const choicesFor = (state: GameState, day: number, player: number, slot: Slot = 'word'): { word: string; id: number; own: boolean }[] =>
  (state.ballots[slotKey(day, slot)]?.words ?? [])
    .map((word, id) => ({ word: word ?? '', id, own: id === player }))
    .filter((choice) => choice.word !== '')
    .sort((a, b) => sameWordKey(a.word).localeCompare(sameWordKey(b.word)));

/** Eintrag mit dem höchsten Wert; bei Gleichstand entscheidet das Los. `random` liegt zwischen 0 und 1. */
function pickTop(counts: number[], random: number): { index: number; lot: boolean } {
  const most = Math.max(...counts);
  const top = counts.flatMap((n, i) => (n === most ? [i] : []));
  return { index: top[Math.min(top.length - 1, Math.floor(random * top.length))], lot: top.length > 1 };
}

/** Legt das Wort fest. Der Schritt ist damit erledigt, und die geheimen Zettel werden gelöscht. */
function decide(state: GameState, day: number, slot: Slot, word: string, origin: WordOrigin): GameState {
  return completeStep(setWord(state, slotKey(day, slot), word, origin), partSteps(day, slot, 'start')[0], {});
}

export function submitWord(state: GameState, day: number, player: number, text: string, random: number, slot: Slot = 'word'): GameState {
  const word = text.trim().slice(0, WORD_LENGTH);
  const turn = turnOf(state, day, slot);
  if (turn.round !== 'write' || turn.player !== player || !sameWordKey(word)) return state;
  const ballot = state.ballots[slotKey(day, slot)] ?? emptyBallot();
  const words = ballot.words.map((w, i) => (i === player ? word : w));
  const next = { ...state, ballots: { ...state.ballots, [slotKey(day, slot)]: { ...ballot, words } } };
  if (words.includes(null)) return next;

  // Jedes Wort zählt einmal, an der Stelle seiner ersten Nennung.
  const keys = words.map((w) => sameWordKey(w!));
  const counts = keys.map((key, i) => (keys.indexOf(key) === i ? keys.filter((k) => k === key).length : 0));
  if (Math.max(...counts) < 2) return next;
  const { index, lot } = pickTop(counts, random);
  return decide(next, day, slot, words[index]!, { by: 'double', count: counts[index], lot });
}

export function castVote(state: GameState, day: number, player: number, choice: number, random: number, slot: Slot = 'word'): GameState {
  const turn = turnOf(state, day, slot);
  if (turn.round !== 'vote' || turn.player !== player || !choicesFor(state, day, player, slot).some((c) => c.id === choice && !c.own)) return state;
  const ballot = state.ballots[slotKey(day, slot)];
  const votes = ballot.votes.map((v, i) => (i === player ? choice : v));
  const next = { ...state, ballots: { ...state.ballots, [slotKey(day, slot)]: { ...ballot, votes } } };
  if (votes.includes(null)) return next;

  const counts = ballot.words.map((_, i) => votes.filter((v) => v === i).length);
  const { index, lot } = pickTop(counts, random);
  return decide(next, day, slot, ballot.words[index]!, { by: 'votes', count: counts[index], lot });
}

export function restartBallot(state: GameState, day: number, slot: Slot = 'word'): GameState {
  const { [slotKey(day, slot)]: _removed, ...ballots } = state.ballots;
  return { ...state, ballots };
}

/** Wie das Wort zustande kam. */
export function originText({ by, count, lot }: WordOrigin): string {
  if (by === 'double') return lot ? `Mehrere Wörter kamen ${count}-mal vor. Das Los hat entschieden.` : `${count} Personen hatten dieselbe Idee.`;
  const votes = `${count} ${count === 1 ? 'Stimme' : 'Stimmen'}`;
  return lot ? `Gleichstand mit je ${votes}. Das Los hat entschieden.` : `Gewählt mit ${votes}.`;
}

export type TourResult = { winner: number; count: number; /** Gleichstand, das Los hat entschieden. */ lot: boolean };
/** Beste Stadtführung: Wer die meisten Stimmen hat, gewinnt. `random` (0 bis 1) entscheidet bei Gleichstand. */
export function bestTour(votes: readonly number[], random: number): TourResult {
  const counts = new Map<number, number>();
  votes.forEach((p) => counts.set(p, (counts.get(p) ?? 0) + 1));
  const count = Math.max(...counts.values());
  const best = [...counts.keys()].filter((p) => counts.get(p) === count).sort((a, b) => a - b);
  return { winner: best[Math.min(best.length - 1, Math.floor(random * best.length))], count, lot: best.length > 1 };
}
