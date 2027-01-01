// Der Ablauf der Reise: in welchen Schritten die Challenges eines Tages laufen und was als Nächstes kommt.
// Welche Challenge an welchem Tag dran ist, steht im Spielstand (state.plan), der Standard in content.ts.
import type { SFSymbol } from 'sf-symbols-typescript';

import { DAYS, DEFAULT_PLAN, kindOf, KINDS, ONCE, slotKey, type Kind, type Plan, type Slot } from './content';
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
export type Part = 'draw' | 'reveal' | 'start' | 'end' | 'all' | 'tour';

const PARTS: Record<Kind, readonly Part[]> = {
  mission: ['draw', 'reveal'],
  word: ['start', 'end'],
  object: ['all'],
  /** Zuerst das Rennen, danach die Abstimmung über die beste Stadtführung. */
  race: ['all', 'tour'],
  final: ['all'],
};

export type Challenge = { day: number; slot: Slot; kind: Kind; number: number };

/** Alle Challenges der Reise. Die Nummer zählt über alle Tage durch. */
export const allChallenges = (plan: Plan): Challenge[] =>
  plan.flatMap((slots, day) => slots.map((slot) => ({ day, slot, kind: kindOf(slot) }))).map((challenge, i) => ({ ...challenge, number: i + 1 }));

export const challengeNumber = (plan: Plan, day: number, slot: Slot) =>
  allChallenges(plan).find((c) => c.day === day && c.slot === slot)?.number ?? 0;

/** Kennungen aller Rennen, zum Beispiel „1/race“ und „1/race~2“. */
export const raceIds = (plan: Plan): string[] => allChallenges(plan).filter((c) => c.kind === 'race').map((c) => `${c.day}/${c.slot}`);

/** Wievielte ihrer Art an diesem Tag, und wie viele es sind. */
function roundOf(plan: Plan, day: number, slot: Slot): { round: number; of: number } {
  const same = plan[day].filter((s) => kindOf(s) === kindOf(slot));
  return { round: Math.max(0, same.indexOf(slot)) + 1, of: same.length };
}

/** „The Race“, bei mehreren am selben Tag „The Race 2“. */
export function challengeTitle(plan: Plan, day: number, slot: Slot): string {
  const { round, of } = roundOf(plan, day, slot);
  return CHALLENGES[kindOf(slot)].title + (of > 1 ? ` ${round}` : '');
}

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
      'Tippt auf „Verstecken“, bevor ihr das Handy weitergebt. Vergessen? Unter „Fortschritt“ tippt ihr auf euer Bild und öffnet sie wieder.',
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
    points: 'bis +2',
    symbol: 'flag.checkered',
    how: [
      'Bildet zwei Teams zu je 3 Personen. Jedes Team nimmt ein eigenes Handy mit dieser App.',
      'Startet gemeinsam am Startpunkt und drückt gleichzeitig „Start“.',
      'Fahrt mit der U-Bahn oder geht zu euren Stationen, normalerweise 3 Sehenswürdigkeiten. Die App verrät immer erst das nächste Ziel.',
      'Tippt dort auf „Angekommen“. Die ausgeloste Person nimmt eine falsche Stadtführung auf: mindestens 1 Minute, mit der normalen Kamera.',
      'Nach der Pause, normalerweise 1:30 Minuten, läuft die Uhr weiter. Nach der letzten Station geht es zum gemeinsamen Zielort. Dort steht die Endzeit fest.',
      'Versehentlich auf „Angekommen“ getippt? Mit „Doch noch nicht da“ nehmt ihr es zurück, und die Uhr läuft weiter.',
      'Vergleicht eure Zeiten. Jede Person im schnelleren Team bekommt 1 Punkt.',
      'Schaut euch alle Stadtführungen an und stimmt geheim ab. Die beste bringt 1 Punkt.',
    ],
  },
  word: {
    title: 'Tabu',
    points: '−1',
    symbol: 'exclamationmark.bubble.fill',
    background: true,
    how: [
      'Gebt das Handy am Morgen reihum weiter. Jeder schreibt heimlich ein Wort, das heute niemand sagen soll.',
      'Ist ein Wort doppelt, ist es sofort das Tabuwort.',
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
  race: { all: 'Tagsüber', tour: 'Nach dem Rennen' },
  word: { start: 'Am Morgen', end: 'Am Abend' },
  final: { all: 'Zum Abschluss' },
};

export type Step = { id: string; day: number; slot: Slot; kind: Kind; part: Part; player?: number };

export type { Kind, Plan, Slot };

const everyone = Array.from({ length: PLAYER_COUNT }, (_, i) => i);

/** Die Kennung wird gespeichert und darf sich nicht ändern. */
export function partSteps(day: number, slot: Slot, part: Part): Step[] {
  const step = { id: `${day}/${slot}/${part}`, day, slot, kind: kindOf(slot), part };
  return part === 'draw' || part === 'reveal' ? everyone.map((player) => ({ ...step, id: `${step.id}/${player}`, player })) : [step];
}

export const stepsOf = (day: number, slot: Slot) => PARTS[kindOf(slot)].flatMap((part) => partSteps(day, slot, part));

/**
 * Schritte eines Tages in Spielreihenfolge: Alles beginnt der Reihe nach. Geheimmission und Tabu laufen dann weiter,
 * bis die nächste Runde derselben Art beginnt, spätestens bis zum Abend: nach dem letzten Rennen und vor Paranoia und Finale.
 */
export function daySteps(plan: Plan, day: number): Step[] {
  const steps: Step[] = [];
  let running: Slot[] = [];
  const end = (list: Slot[]) => {
    list.forEach((slot) => steps.push(...partSteps(day, slot, PARTS[kindOf(slot)][1])));
    running = running.filter((slot) => !list.includes(slot));
  };
  plan[day].forEach((slot, i, slots) => {
    const kind = kindOf(slot);
    if (CHALLENGES[kind].background) {
      end(running.filter((s) => kindOf(s) === kind));
      steps.push(...partSteps(day, slot, PARTS[kind][0]));
      running.push(slot);
    } else {
      if (!slots.slice(i).some((s) => kindOf(s) === 'race')) end(running);
      steps.push(...stepsOf(day, slot));
    }
  });
  end(running);
  return steps;
}

export type Progress = { done: number; total: number; complete: boolean };

const progress = (state: GameState, steps: Step[]): Progress => {
  const done = steps.filter((s) => state.done[s.id]).length;
  return { done, total: steps.length, complete: done === steps.length };
};
export const challengeProgress = (state: GameState, day: number, slot: Slot) => progress(state, stepsOf(day, slot));

/** Gemeinsam übersprungen: Der letzte Abschnitt wurde von niemandem gespielt, bei einem Rennen auch das Rennen selbst nicht. */
export const challengeSkipped = (state: GameState, day: number, slot: Slot) =>
  challengeProgress(state, day, slot).complete && (CHALLENGES[kindOf(slot)].background ? partSteps(day, slot, PARTS[kindOf(slot)].at(-1)!) : stepsOf(day, slot)).every((s) => state.done[s.id].skipped);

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
export const alongside = (state: GameState, step: Step): Slot[] =>
  state.plan[step.day].filter((slot, i, slots) => {
    const kind = kindOf(slot);
    if (!CHALLENGES[kind].background || slot === step.slot || challengeProgress(state, step.day, slot).complete) return false;
    // Spätere Runden derselben Art sind erst dran, wenn die davor erledigt sind.
    return !slots.slice(0, i).some((s) => kindOf(s) === kind && !challengeProgress(state, step.day, s).complete);
  });

export function stepTitle(state: GameState, step: Step): string {
  const name = step.player === undefined ? '' : playerName(state, step.player);
  switch (step.kind) {
    case 'mission':
      return step.part === 'draw' ? `${name} zieht eine Mission` : `${name} löst die Mission auf`;
    case 'object':
      return 'Wer hat das verfluchte Objekt?';
    case 'race':
      return step.part === 'tour' ? 'Wählt die beste Stadtführung' : 'Zwei Teams, ein Ziel';
    case 'word':
      return step.part === 'start' ? 'Lost das Tabuwort aus' : 'Wer hatte die meisten Verstöße?';
    case 'final':
      return 'Kürt den Sieger';
  }
}

export function stepWhen(plan: Plan, { day, slot, kind, part }: Step): string {
  const { round, of } = roundOf(plan, day, slot);
  const before = plan[day].slice(0, plan[day].indexOf(slot));
  if ((part === 'draw' || part === 'start') && (round > 1 || before.some((s) => !CHALLENGES[kindOf(s)].background))) return 'Danach';
  if ((part === 'reveal' || part === 'end') && round < of) return 'Vor der nächsten Runde';
  return WHEN[kind][part] ?? '';
}

/** Wann eine Challenge an ihrer Stelle im Tag läuft. */
export const slotWhen = (plan: Plan, day: number, slot: Slot) =>
  PARTS[kindOf(slot)].filter((part) => part !== 'tour').map((part) => stepWhen(plan, partSteps(day, slot, part)[0])).join(' · ');

/** „Challenge 3 von 10 · Person 2 von 6“ */
export function stepPosition(plan: Plan, step: Step): string {
  const challenge = `Challenge ${challengeNumber(plan, step.day, step.slot)} von ${allChallenges(plan).length}`;
  return `${challenge} · ${step.player === undefined ? 'Alle zusammen' : `Person ${step.player + 1} von ${PLAYER_COUNT}`}`;
}

/**
 * Punkte, die ein Ergebnis bringt. `players` ist je nach Schritt:
 * wer enttarnt hat (reveal), das schnellere Team oder die beste Stadtführung (race), wer verliert (object, word), Sieger und Letzter (final).
 */
export function stepEvents(state: GameState, step: Step, result: StepResult): { player: number; event: string }[] {
  const players = result.players ?? [];
  if (result.skipped) return [];
  switch (step.kind) {
    case 'mission':
      if (step.part !== 'reveal' || step.player === undefined) return [];
      if (result.outcome === 'done') {
        const hard = missionFor(state, step.player, step.day, step.slot).points === 2;
        return [{ player: step.player, event: hard ? 'mission-2' : 'mission-1' }];
      }
      return result.outcome === 'exposed' ? players.map((player) => ({ player, event: 'expose-right' })) : [];
    case 'race':
      return players.map((player) => ({ player, event: step.part === 'tour' ? 'race-tour' : 'race-win' }));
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
  const [day, slot, part] = stepId.split('/');
  const key = part === 'start' ? slotKey(Number(day), slot as Slot) : '';
  const ballots = Object.fromEntries(Object.entries(state.ballots).filter(([k]) => k !== key));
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
export const skipChallenge = (state: GameState, day: number, slot: Slot): GameState =>
  stepsOf(day, slot)
    .filter((step) => !state.done[step.id])
    .reduce((s, step) => completeStep(s, step, { skipped: true }), state);

/** Macht das Überspringen rückgängig. */
export const resumeChallenge = (state: GameState, day: number, slot: Slot): GameState =>
  stepsOf(day, slot)
    .filter((step) => state.done[step.id]?.skipped)
    .reduce((s, step) => undoStep(s, step.id), state);

export const isDefaultPlan = (plan: Plan) => JSON.stringify(plan) === JSON.stringify(DEFAULT_PLAN);

/** Was sich noch hinzufügen lässt: alles beliebig oft, nur das Finale einmal pro Reise. */
export const addable = (plan: Plan): Kind[] => KINDS.filter((kind) => !(ONCE.includes(kind) && plan.some((slots) => slots.some((s) => kindOf(s) === kind))));

/** Erster freier Platz dieser Art an einem Tag: „race“, dann „race~2“, „race~3“ … */
function freeSlot(slots: readonly Slot[], kind: Kind): Slot {
  if (!slots.includes(kind)) return kind;
  let n = 2;
  while (slots.includes(`${kind}~${n}`)) n++;
  return `${kind}~${n}`;
}

export const withChallenge = (plan: Plan, day: number, kind: Kind): Plan => plan.map((slots, i) => (i === day ? [...slots, freeSlot(slots, kind)] : slots));
export const withoutChallenge = (plan: Plan, day: number, slot: Slot): Plan =>
  plan.map((slots, i) => (i === day ? slots.filter((s) => s !== slot) : slots));

/** Setzt eine Challenge an eine andere Stelle. `index` zählt in der Liste ohne sie. An einem anderen Tag bekommt sie dort einen freien Platz. */
export function moveChallenge(plan: Plan, day: number, slot: Slot, toDay: number, index: number): { plan: Plan; slot: Slot } {
  const rest = withoutChallenge(plan, day, slot);
  const moved = toDay === day ? slot : freeSlot(rest[toDay], kindOf(slot));
  const at = Math.max(0, Math.min(rest[toDay].length, index));
  return { plan: rest.map((slots, i) => (i === toDay ? [...slots.slice(0, at), moved, ...slots.slice(at)] : slots)), slot: moved };
}

/** Eine Stelle nach oben (-1) oder unten (1), am Rand in den nächsten Tag. null = schon ganz außen. */
export function nudgeChallenge(plan: Plan, day: number, slot: Slot, by: -1 | 1): { plan: Plan; slot: Slot; day: number } | null {
  const to = plan[day].indexOf(slot) + by;
  if (to >= 0 && to < plan[day].length) return { ...moveChallenge(plan, day, slot, day, to), day };
  const next = day + by;
  if (!plan[next]) return null;
  return { ...moveChallenge(plan, day, slot, next, by > 0 ? 0 : plan[next].length), day: next };
}

const started = (state: GameState, { day, slot, kind }: Challenge) =>
  stepsOf(day, slot).some((s) => state.done[s.id]) || (kind === 'word' && (!!state.ballots[slotKey(day, slot)] || !!state.words[slotKey(day, slot)]));

/** Begonnene Challenges, die mit dem neuen Faden von ihrem Tag verschwinden. */
export const lostChallenges = (state: GameState, plan: Plan): Challenge[] =>
  allChallenges(state.plan).filter((c) => !plan[c.day].includes(c.slot) && started(state, c));

/** Setzt den roten Faden. Ergebnisse und Punkte verschwundener Challenges werden gelöscht. */
export function setPlan(state: GameState, plan: Plan): GameState {
  const clean = lostChallenges(state, plan).reduce((s, { day, slot, kind }) => {
    const next = stepsOf(day, slot).reduce((x, step) => undoStep(x, step.id), s);
    const key = slotKey(day, slot);
    if (kind === 'mission') return { ...next, swaps: Object.fromEntries(Object.entries(next.swaps).filter(([, k]) => k !== key)) };
    if (kind !== 'word') return next;
    const { [key]: _word, ...words } = next.words;
    return { ...next, words };
  }, state);
  return { ...clean, plan };
}

/** Setzt das Wort (`key` wie in `slotKey`); schon gezählte Verstöße bleiben beim Ändern erhalten. */
export const setWord = (state: GameState, key: string, word: string, origin?: WordOrigin): GameState => ({
  ...state,
  words: { ...state.words, [key]: { word: word.trim(), counts: state.words[key]?.counts ?? Array(PLAYER_COUNT).fill(0), ...(origin ? { origin } : {}) } },
});

export function countViolation(state: GameState, key: string, player: number, by: number): GameState {
  const entry = state.words[key];
  if (!entry) return state;
  const counts = entry.counts.map((n, i) => (i === player ? Math.max(0, n + by) : n));
  return { ...state, words: { ...state.words, [key]: { ...entry, counts } } };
}

/** Alle mit den meisten Verstößen; niemand, wenn nichts gezählt wurde. */
export function mostViolations(state: GameState, key: string): number[] {
  const counts = state.words[key]?.counts ?? [];
  const most = Math.max(0, ...counts);
  return most === 0 ? [] : everyone.filter((p) => counts[p] === most);
}

/** Gezogene Missionen, die noch nicht aufgelöst sind, die neueste zuerst. Ihre Besitzer dürfen sie jederzeit ansehen. */
export const openMissions = (state: GameState): { day: number; slot: Slot; players: number[] }[] =>
  allChallenges(state.plan)
    .filter(({ slot }) => kindOf(slot) === 'mission')
    .map(({ day, slot }) => {
      const reveals = partSteps(day, slot, 'reveal');
      const drawn = partSteps(day, slot, 'draw').filter((s, i) => state.done[s.id] && !state.done[s.id].skipped && !state.done[reveals[i].id]);
      return { day, slot, players: drawn.map((s) => s.player!) };
    })
    .filter(({ players }) => players.length > 0)
    .reverse();
