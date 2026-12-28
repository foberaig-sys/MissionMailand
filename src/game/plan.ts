// Der Ablauf der Reise: in welchen Schritten die Challenges eines Tages laufen und was als Nächstes kommt.
// Welche Challenge an welchem Tag dran ist, steht im Spielstand (state.plan), der Standard in content.ts.
import type { SFSymbol } from 'sf-symbols-typescript';

import { DAYS, DEFAULT_PLAN, KINDS, ONCE, type Kind, type Plan } from './content';
import {
  currentDay,
  missionFor,
  PLAYER_COUNT,
  playerName,
  type GameState,
  type LogEntry,
  type StepResult,
  type WordOrigin,
} from './game';

/** Abschnitt einer Challenge. Missionen und Wort laufen zwischen Beginn und Auflösung im Hintergrund. */
export type Part = 'draw' | 'reveal' | 'start' | 'end' | 'all';

const PARTS: Record<Kind, readonly Part[]> = {
  mission: ['draw', 'reveal'],
  word: ['start', 'end'],
  object: ['all'],
  race: ['all'],
  final: ['all'],
};

export type Challenge = { day: number; kind: Kind; number: number };

/** Alle Challenges der Reise. Die Nummer zählt über alle Tage durch. */
export const allChallenges = (plan: Plan): Challenge[] =>
  plan.flatMap((kinds, day) => kinds.map((kind) => ({ day, kind }))).map((challenge, i) => ({ ...challenge, number: i + 1 }));

export const challengeNumber = (plan: Plan, day: number, kind: Kind) =>
  allChallenges(plan).find((c) => c.day === day && c.kind === kind)?.number ?? 0;

type ChallengeInfo = {
  title: string;
  points: string;
  symbol: SFSymbol;
  /** Läuft den ganzen Tag neben anderen Challenges. */
  background?: boolean;
  /** Anleitung, Schritt für Schritt. */
  how: readonly string[];
};

export const CHALLENGES: Record<Kind, ChallengeInfo> = {
  mission: {
    title: 'Geheimmission',
    points: '+1, schwere +2',
    symbol: 'ticket.fill',
    background: true,
    how: [
      'Gebt das Handy am Morgen reihum weiter. Wer dran ist, öffnet die eigene Mission mit der PIN und liest sie allein.',
      'Tippt auf „Verstecken“, bevor ihr das Handy weitergebt.',
      'Erfüllt eure Mission bis zum Abendessen, ohne dass euch jemand enttarnt.',
      'Jeder hat 2 Anschuldigungen pro Tag. Wer richtig liegt, bekommt 1 Punkt. Eine falsche kostet 1 Punkt.',
      'Beim Abendessen verrät jede Person reihum ihre Mission und ob sie geschafft ist.',
      'Jeder darf einmal pro Reise tauschen. Die Ersatzmission zählt 1 Punkt.',
    ],
  },
  object: {
    title: 'Paranoia',
    points: '−1',
    symbol: 'flame.fill',
    how: ['Schaut beim Abendessen nach, wer das verfluchte Objekt gerade bei sich hat.', 'Diese Person verliert 1 Punkt.'],
  },
  race: {
    title: 'The Race',
    points: '+1',
    symbol: 'flag.checkered',
    how: [
      'Bildet zwei Teams zu je 3 Personen. Jedes Team nimmt ein eigenes Handy mit dieser App.',
      'Startet gemeinsam am Startpunkt und drückt gleichzeitig „Start“.',
      'Fahrt mit der U-Bahn oder geht zu euren 3 Sehenswürdigkeiten. Die App verrät immer erst das nächste Ziel.',
      'Tippt dort auf „Angekommen“. Die ausgeloste Person nimmt eine falsche Stadtführung auf: mindestens 1 Minute, mit der normalen Kamera.',
      'Nach 1:30 Minuten läuft die Uhr weiter. Nach der dritten Station geht es zum gemeinsamen Zielort. Dort steht die Endzeit fest.',
      'Vergleicht eure Zeiten. Jede Person im schnelleren Team bekommt 1 Punkt.',
    ],
  },
  word: {
    title: 'Verbotenes Wort',
    points: '−1',
    symbol: 'exclamationmark.bubble.fill',
    background: true,
    how: [
      'Gebt das Handy am Morgen reihum weiter. Jeder schreibt heimlich ein Wort, das heute niemand sagen soll.',
      'Ist ein Wort doppelt, ist es sofort das verbotene Wort.',
      'Ist keines doppelt, geht das Handy noch einmal herum. Jeder stimmt für ein fremdes Wort. Wer es geschrieben hat, steht nicht dabei. Bei Gleichstand entscheidet das Los.',
      'Zählt jeden Verstoß hier mit.',
      'Wer am Abend die meisten Verstöße hat, verliert 1 Punkt. Bei Gleichstand gilt es für alle Betroffenen.',
    ],
  },
  final: {
    title: 'Finale',
    points: 'Sieg',
    symbol: 'trophy.fill',
    how: [
      'Prüft gemeinsam, ob im Punktestand etwas fehlt.',
      'Bei Gleichstand entscheidet ein Fremder, wer sympathischer wirkt.',
      'Der Letzte nimmt das verfluchte Objekt mit nach Hause.',
    ],
  },
};

const WHEN: Record<Kind, Partial<Record<Part, string>>> = {
  mission: { draw: 'Am Morgen', reveal: 'Beim Abendessen' },
  object: { all: 'Beim Abendessen' },
  race: { all: 'Tagsüber' },
  word: { start: 'Am Morgen', end: 'Am Abend' },
  final: { all: 'Zum Abschluss' },
};
export const challengeWhen = (kind: Kind) => (CHALLENGES[kind].background ? 'Den ganzen Tag' : WHEN[kind].all!);

export type Step = { id: string; day: number; kind: Kind; part: Part; player?: number };

export type { Kind, Plan };

const everyone = Array.from({ length: PLAYER_COUNT }, (_, i) => i);

/** Die Kennung wird gespeichert und darf sich nicht ändern. */
export const partSteps = (day: number, kind: Kind, part: Part): Step[] =>
  part === 'draw' || part === 'reveal'
    ? everyone.map((player) => ({ id: `${day}/${kind}/${part}/${player}`, day, kind, part, player }))
    : [{ id: `${day}/${kind}/${part}`, day, kind, part }];

export const stepsOf = (day: number, kind: Kind) => PARTS[kind].flatMap((part) => partSteps(day, kind, part));

/**
 * Schritte eines Tages in Spielreihenfolge. Was den ganzen Tag läuft, beginnt am Morgen und wird am Abend aufgelöst,
 * nach The Race und vor allem, was im Faden danach kommt.
 */
export function daySteps(plan: Plan, day: number): Step[] {
  const kinds = plan[day];
  const running = kinds.filter((k) => CHALLENGES[k].background);
  const single = kinds.filter((k) => !CHALLENGES[k].background);
  const evening = single.indexOf('race') + 1;
  const all = (list: readonly Kind[]) => list.flatMap((kind) => partSteps(day, kind, 'all'));
  return [
    ...running.flatMap((kind) => partSteps(day, kind, PARTS[kind][0])),
    ...all(single.slice(0, evening)),
    ...running.flatMap((kind) => partSteps(day, kind, PARTS[kind][1])),
    ...all(single.slice(evening)),
  ];
}

export type Progress = { done: number; total: number; complete: boolean };

const progress = (state: GameState, steps: Step[]): Progress => {
  const done = steps.filter((s) => state.done[s.id]).length;
  return { done, total: steps.length, complete: done === steps.length };
};
export const challengeProgress = (state: GameState, day: number, kind: Kind) => progress(state, stepsOf(day, kind));

/** Gemeinsam übersprungen: Der letzte Abschnitt wurde von niemandem gespielt. */
export const challengeSkipped = (state: GameState, day: number, kind: Kind) =>
  challengeProgress(state, day, kind).complete && partSteps(day, kind, PARTS[kind].at(-1)!).every((s) => state.done[s.id].skipped);

export type Guide = { status: 'step'; step: Step } | { status: 'wait'; day: number } | { status: 'end' };

/** Bis zu dieser Uhrzeit dürfen Reste vom Vorabend zuerst erledigt werden. */
const CATCH_UP_UNTIL_HOUR = 12;

export function nextStep(state: GameState, now: Date): Guide {
  const open = (steps: Step[]) => steps.find((s) => !state.done[s.id]);
  if (state.phase === 'test') {
    // Im Test lässt sich die ganze Reise am Stück durchspielen.
    const step = open(DAYS.flatMap((_, day) => daySteps(state.plan, day)));
    return step ? { status: 'step', step } : { status: 'end' };
  }
  const today = currentDay(now);
  const leftover =
    today > 0 && now.getHours() < CATCH_UP_UNTIL_HOUR
      ? open(daySteps(state.plan, today - 1).filter((s) => s.part !== 'draw' && s.part !== 'start'))
      : undefined;
  const step = leftover ?? open(daySteps(state.plan, today));
  if (step) return { status: 'step', step };
  // Leere Tage überspringen.
  const next = state.plan.findIndex((kinds, day) => day > today && kinds.length > 0);
  return next > 0 ? { status: 'wait', day: next } : { status: 'end' };
}

/** Hintergrund-Challenges des Tages, die neben dem aktuellen Schritt erreichbar bleiben. */
export const alongside = (state: GameState, step: Step): Kind[] =>
  state.plan[step.day].filter(
    (kind) => CHALLENGES[kind].background && kind !== step.kind && !challengeProgress(state, step.day, kind).complete,
  );

export function stepTitle(state: GameState, step: Step): string {
  const name = step.player === undefined ? '' : playerName(state, step.player);
  switch (step.kind) {
    case 'mission':
      return step.part === 'draw' ? `${name} zieht eine Mission` : `${name} löst die Mission auf`;
    case 'object':
      return 'Wer hat das verfluchte Objekt?';
    case 'race':
      return 'Zwei Teams, ein Ziel';
    case 'word':
      return step.part === 'start' ? 'Lost das verbotene Wort aus' : 'Wer hatte die meisten Verstöße?';
    case 'final':
      return 'Kürt den Sieger';
  }
}

export const stepWhen = (step: Step) => WHEN[step.kind][step.part] ?? '';

/** „Challenge 3 von 10 · Person 2 von 6“ */
export function stepPosition(plan: Plan, step: Step): string {
  const challenge = `Challenge ${challengeNumber(plan, step.day, step.kind)} von ${allChallenges(plan).length}`;
  return `${challenge} · ${step.player === undefined ? 'Alle zusammen' : `Person ${step.player + 1} von ${PLAYER_COUNT}`}`;
}

/**
 * Punkte, die ein Ergebnis bringt. `players` ist je nach Schritt:
 * wer enttarnt hat (reveal), das schnellere Team (race), wer verliert (object, word), Sieger und Letzter (final).
 */
export function stepEvents(state: GameState, step: Step, result: StepResult): { player: number; event: string }[] {
  const players = result.players ?? [];
  if (result.skipped) return [];
  switch (step.kind) {
    case 'mission':
      if (step.part !== 'reveal' || step.player === undefined) return [];
      if (result.outcome === 'done') {
        const hard = missionFor(state, step.player, step.day).points === 2;
        return [{ player: step.player, event: hard ? 'mission-2' : 'mission-1' }];
      }
      return result.outcome === 'exposed' ? players.map((player) => ({ player, event: 'expose-right' })) : [];
    case 'race':
      return players.map((player) => ({ player, event: 'race-win' }));
    case 'object':
      return players.map((player) => ({ player, event: 'object-dinner' }));
    case 'word':
      return step.part === 'end' ? players.map((player) => ({ player, event: 'word-most' })) : [];
    case 'final':
      return [];
  }
}

export function undoStep(state: GameState, stepId: string): GameState {
  const { [stepId]: _removed, ...done } = state.done;
  // Ein neu begonnenes oder abgeschlossenes Wort braucht keine alten Zettel mehr.
  const ballots = Object.fromEntries(Object.entries(state.ballots).filter(([day]) => stepId !== `${day}/word/start`));
  return { ...state, done, ballots, log: state.log.filter((x) => x.step !== stepId) };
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

/** Das ganze Team lässt eine Challenge aus. Schon Gespieltes bleibt, alles Offene gilt als übersprungen. */
export const skipChallenge = (state: GameState, day: number, kind: Kind): GameState =>
  stepsOf(day, kind)
    .filter((step) => !state.done[step.id])
    .reduce((s, step) => completeStep(s, step, { skipped: true }), state);

/** Macht das Überspringen rückgängig. */
export const resumeChallenge = (state: GameState, day: number, kind: Kind): GameState =>
  stepsOf(day, kind)
    .filter((step) => state.done[step.id]?.skipped)
    .reduce((s, step) => undoStep(s, step.id), state);

export const isDefaultPlan = (plan: Plan) => JSON.stringify(plan) === JSON.stringify(DEFAULT_PLAN);

/** Was sich an diesem Tag noch hinzufügen lässt: jede Challenge einmal am Tag, The Race und Finale einmal pro Reise. */
export const addable = (plan: Plan, day: number): Kind[] =>
  KINDS.filter((kind) => !plan[day].includes(kind) && !(ONCE.includes(kind) && plan.some((kinds) => kinds.includes(kind))));

export const withChallenge = (plan: Plan, day: number, kind: Kind): Plan => plan.map((kinds, i) => (i === day ? [...kinds, kind] : kinds));
export const withoutChallenge = (plan: Plan, day: number, kind: Kind): Plan =>
  plan.map((kinds, i) => (i === day ? kinds.filter((k) => k !== kind) : kinds));

/** Eine Stelle nach oben (-1) oder unten (1). Am Rand geht es in den nächsten Tag, der sie noch nicht hat; sonst null. */
export function moveChallenge(plan: Plan, day: number, kind: Kind, by: -1 | 1): Plan | null {
  const from = plan[day].indexOf(kind);
  const to = from + by;
  if (to >= 0 && to < plan[day].length) {
    const kinds = [...plan[day]];
    [kinds[from], kinds[to]] = [kinds[to], kinds[from]];
    return plan.map((k, i) => (i === day ? kinds : k));
  }
  let target = day + by;
  while (plan[target]?.includes(kind)) target += by;
  if (!plan[target]) return null;
  return withoutChallenge(plan, day, kind).map((k, i) => (i === target ? (by > 0 ? [kind, ...k] : [...k, kind]) : k));
}

const started = (state: GameState, day: number, kind: Kind) =>
  stepsOf(day, kind).some((s) => state.done[s.id]) || (kind === 'word' && (!!state.ballots[day] || !!state.words[day]));

/** Begonnene Challenges, die mit dem neuen Faden von ihrem Tag verschwinden. */
export const lostChallenges = (state: GameState, plan: Plan): Challenge[] =>
  allChallenges(state.plan).filter(({ day, kind }) => !plan[day].includes(kind) && started(state, day, kind));

/** Setzt den roten Faden. Ergebnisse und Punkte verschwundener Challenges werden gelöscht. */
export function setPlan(state: GameState, plan: Plan): GameState {
  const clean = lostChallenges(state, plan).reduce((s, { day, kind }) => {
    const next = stepsOf(day, kind).reduce((x, step) => undoStep(x, step.id), s);
    if (kind === 'mission') return { ...next, swaps: Object.fromEntries(Object.entries(next.swaps).filter(([, d]) => d !== day)) };
    if (kind !== 'word') return next;
    const { [day]: _word, ...words } = next.words;
    return { ...next, words };
  }, state);
  return { ...clean, plan };
}

/** Setzt das Wort; schon gezählte Verstöße bleiben beim Ändern erhalten. */
export const setWord = (state: GameState, day: number, word: string, origin?: WordOrigin): GameState => ({
  ...state,
  words: { ...state.words, [day]: { word: word.trim(), counts: state.words[day]?.counts ?? Array(PLAYER_COUNT).fill(0), ...(origin ? { origin } : {}) } },
});

export function countViolation(state: GameState, day: number, player: number, by: number): GameState {
  const entry = state.words[day];
  if (!entry) return state;
  const counts = entry.counts.map((n, i) => (i === player ? Math.max(0, n + by) : n));
  return { ...state, words: { ...state.words, [day]: { ...entry, counts } } };
}

/** Alle mit den meisten Verstößen; niemand, wenn nichts gezählt wurde. */
export function mostViolations(state: GameState, day: number): number[] {
  const counts = state.words[day]?.counts ?? [];
  const most = Math.max(0, ...counts);
  return most === 0 ? [] : everyone.filter((p) => counts[p] === most);
}
