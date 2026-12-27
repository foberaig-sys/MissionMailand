// Der Ablauf der Reise: welche Challenge an welchem Tag, in welchen Schritten, und was als Nächstes kommt.
// Zum Verschieben einer Challenge genügt es, PLAN zu ändern.
import type { SFSymbol } from 'sf-symbols-typescript';

import { DAYS } from './content';
import {
  currentDay,
  missionFor,
  PLAYER_COUNT,
  playerName,
  type GameState,
  type LogEntry,
  type StepResult,
} from './game';

export type Kind = 'draw' | 'tour' | 'reveal' | 'object' | 'word' | 'midnight' | 'final';

export const PLAN: readonly (readonly Kind[])[] = [
  ['draw', 'reveal', 'object', 'word'],
  ['draw', 'tour', 'reveal', 'object', 'word', 'midnight'],
  ['draw', 'reveal', 'object', 'word'],
  ['final'],
];

type ChallengeInfo = {
  title: string;
  when: string;
  points: string;
  symbol: SFSymbol;
  /** Anleitung, Schritt für Schritt. */
  how: readonly string[];
};

export const CHALLENGES: Record<Kind, ChallengeInfo> = {
  draw: {
    title: 'Geheimmission ziehen',
    when: 'Am Morgen',
    points: '+1, schwere +2',
    symbol: 'ticket.fill',
    how: [
      'Legt gemeinsam das verbotene Wort des Tages fest.',
      'Gebt das Handy reihum weiter. Wer dran ist, öffnet die eigene Mission mit der PIN und liest sie allein.',
      'Tippt auf „Verstecken“, bevor ihr das Handy weitergebt.',
      'Erfüllt eure Mission bis zum Abendessen, ohne dass euch jemand enttarnt.',
      'Jeder darf einmal pro Reise tauschen. Die Ersatzmission zählt 1 Punkt.',
    ],
  },
  tour: {
    title: 'Falsche Stadtführung',
    when: 'Tagsüber',
    points: '+3, +2, +1',
    symbol: 'map.fill',
    how: [
      'Jede Person führt die Gruppe einmal und erzählt dabei frei Erfundenes über die Stadt.',
      'Tippt nach jeder Führung auf „Führung beendet“.',
      'Stimmt am Ende geheim über die besten drei ab, nicht für euch selbst.',
      'Tragt den 1., 2. und 3. Platz ein.',
    ],
  },
  reveal: {
    title: 'Missionen auflösen',
    when: 'Beim Abendessen',
    points: '+1, schwere +2',
    symbol: 'eye.fill',
    how: [
      'Jede Person verrät reihum ihre Mission und ob sie geschafft ist.',
      'Wer enttarnt wurde, bekommt nichts. Wer enttarnt hat, bekommt 1 Punkt und muss grob gesagt haben, was der andere tun sollte.',
      'Jeder hat 2 Anschuldigungen pro Tag. Eine falsche kostet 1 Punkt.',
    ],
  },
  object: {
    title: 'Verfluchtes Objekt',
    when: 'Beim Abendessen',
    points: '−1',
    symbol: 'flame.fill',
    how: ['Schaut nach, wer das verfluchte Objekt gerade bei sich hat.', 'Diese Person verliert 1 Punkt.'],
  },
  word: {
    title: 'Verbotenes Wort',
    when: 'Am Abend',
    points: '−1',
    symbol: 'exclamationmark.bubble.fill',
    how: [
      'Zählt zusammen, wer das verbotene Wort heute am öftesten gesagt hat.',
      'Diese Person verliert 1 Punkt. Bei Gleichstand gilt es für alle Betroffenen.',
    ],
  },
  midnight: {
    title: 'Objekt um Mitternacht',
    when: 'Um Mitternacht',
    points: '−2',
    symbol: 'moon.stars.fill',
    how: ['Wer das verfluchte Objekt zu Silvester um Mitternacht hat, verliert 2 Punkte.'],
  },
  final: {
    title: 'Finale',
    when: 'Zum Abschluss',
    points: 'Sieg',
    symbol: 'trophy.fill',
    how: [
      'Prüft gemeinsam, ob im Punktestand etwas fehlt.',
      'Bei Gleichstand entscheidet ein Fremder, wer sympathischer wirkt.',
      'Der Letzte nimmt das verfluchte Objekt mit nach Hause.',
    ],
  },
};

/** Jederzeit spielbar, unabhängig vom Tag und ohne Punkte. */
export const SIDEQUESTS: readonly { title: string; symbol: SFSymbol; how: readonly string[] }[] = [
  {
    title: 'Wer von uns …?',
    symbol: 'hand.point.right.fill',
    how: [
      'Überlegt euch eine Frage, die mit „Wer von uns …?“ beginnt.',
      'Jeder tippt verdeckt, auf wen der Passant zeigen wird.',
      'Fragt einen Passanten und vergleicht seine Antwort mit euren Tipps.',
    ],
  },
  {
    title: 'Lebensweisheiten',
    symbol: 'quote.bubble.fill',
    how: ['Bittet Passanten um einen Ratschlag fürs Leben.', 'Sammelt die Antworten und kürt gemeinsam eure liebste.'],
  },
];

export type Step = { id: string; day: number; kind: Kind; player?: number; part?: 'vote' };

const everyone = Array.from({ length: PLAYER_COUNT }, (_, i) => i);

/** Die Kennung wird gespeichert und darf sich nicht ändern. */
export function stepsOf(day: number, kind: Kind): Step[] {
  const step = (key: string | number, rest: Partial<Step> = {}): Step => ({ id: `${day}/${kind}/${key}`, day, kind, ...rest });
  const each = everyone.map((player) => step(player, { player }));
  switch (kind) {
    case 'draw':
    case 'reveal':
      return each;
    case 'tour':
      return [...each, step('vote', { part: 'vote' })];
    default:
      return [step('all')];
  }
}

export const daySteps = (day: number) => PLAN[day].flatMap((kind) => stepsOf(day, kind));

export type Progress = { done: number; total: number; complete: boolean };

const progress = (state: GameState, steps: Step[]): Progress => {
  const done = steps.filter((s) => state.done[s.id]).length;
  return { done, total: steps.length, complete: done === steps.length };
};
export const challengeProgress = (state: GameState, day: number, kind: Kind) => progress(state, stepsOf(day, kind));
export const dayProgress = (state: GameState, day: number) => progress(state, daySteps(day));

export type Guide = { status: 'step'; step: Step } | { status: 'wait'; day: number } | { status: 'end' };

/** Bis zu dieser Uhrzeit dürfen Reste vom Vorabend zuerst erledigt werden, etwa das Objekt um Mitternacht. */
const CATCH_UP_UNTIL_HOUR = 12;

export function nextStep(state: GameState, now: Date): Guide {
  const open = (steps: Step[]) => steps.find((s) => !state.done[s.id]);
  if (state.phase === 'test') {
    // Im Test lässt sich die ganze Reise am Stück durchspielen.
    const step = open(DAYS.flatMap((_, day) => daySteps(day)));
    return step ? { status: 'step', step } : { status: 'end' };
  }
  const today = currentDay(now);
  const leftover =
    today > 0 && now.getHours() < CATCH_UP_UNTIL_HOUR
      ? open(daySteps(today - 1).filter((s) => s.kind !== 'draw'))
      : undefined;
  const step = leftover ?? open(daySteps(today));
  if (step) return { status: 'step', step };
  return today < DAYS.length - 1 ? { status: 'wait', day: today + 1 } : { status: 'end' };
}

export function stepTitle(state: GameState, step: Step): string {
  const name = step.player === undefined ? '' : playerName(state, step.player);
  switch (step.kind) {
    case 'draw':
      return `${name} zieht eine Mission`;
    case 'reveal':
      return `${name} löst die Mission auf`;
    case 'tour':
      return step.part === 'vote' ? 'Stimmt über die Führungen ab' : `${name} führt durch die Stadt`;
    case 'object':
      return 'Wer hat das verfluchte Objekt?';
    case 'word':
      return 'Wer hatte die meisten Verstöße?';
    case 'midnight':
      return 'Wer hat um Mitternacht das Objekt?';
    case 'final':
      return 'Kürt den Sieger';
  }
}

/** „Challenge 2 von 6 · Person 3 von 6“ */
export function stepPosition(step: Step): string {
  const kinds = PLAN[step.day];
  const challenge = `Challenge ${kinds.indexOf(step.kind) + 1} von ${kinds.length}`;
  if (step.player !== undefined) return `${challenge} · Person ${step.player + 1} von ${PLAYER_COUNT}`;
  if (step.part === 'vote') return `${challenge} · Abstimmung`;
  return `${challenge} · Alle zusammen`;
}

/**
 * Punkte, die ein Ergebnis bringt. `players` ist je nach Schritt:
 * wer enttarnt hat (reveal), Platz 1 bis 3 (tour), wer verliert (object, word, midnight), Sieger und Letzter (final).
 */
export function stepEvents(state: GameState, step: Step, result: StepResult): { player: number; event: string }[] {
  const players = result.players ?? [];
  if (result.skipped) return [];
  switch (step.kind) {
    case 'reveal':
      if (step.player === undefined) return [];
      if (result.outcome === 'done') {
        const hard = missionFor(state, step.player, step.day).points === 2;
        return [{ player: step.player, event: hard ? 'mission-2' : 'mission-1' }];
      }
      return result.outcome === 'exposed' ? players.map((player) => ({ player, event: 'expose-right' })) : [];
    case 'tour':
      return step.part === 'vote' ? players.slice(0, 3).map((player, i) => ({ player, event: `tour-${i + 1}` })) : [];
    case 'object':
      return players.map((player) => ({ player, event: 'object-dinner' }));
    case 'word':
      return players.map((player) => ({ player, event: 'word-most' }));
    case 'midnight':
      return players.map((player) => ({ player, event: 'object-midnight' }));
    default:
      return [];
  }
}

export function undoStep(state: GameState, stepId: string): GameState {
  const { [stepId]: _removed, ...done } = state.done;
  return { ...state, done, log: state.log.filter((x) => x.step !== stepId) };
}

/** Schließt einen Schritt ab und trägt seine Punkte ein. Erneutes Abschließen ersetzt das alte Ergebnis. */
export function completeStep(state: GameState, step: Step, result: StepResult): GameState {
  const clean = undoStep(state, step.id);
  const entries: LogEntry[] = stepEvents(clean, step, result).map(({ player, event }) => ({
    id: `${step.id}/${player}`,
    player,
    event,
    day: step.day,
    step: step.id,
  }));
  return { ...clean, done: { ...clean.done, [step.id]: result }, log: [...clean.log, ...entries] };
}
