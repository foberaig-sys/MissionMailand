// Spiellogik ohne React, damit sie sich einzeln testen lässt.
import { CATEGORIES, DAYS, EVENTS, MISSIONS, REPLACEMENTS, type CategoryId, type ScoreEvent } from './content';

export const PLAYER_COUNT = 6;

export type LogEntry = { id: string; player: number; event: string };

export type GameState = {
  names: string[];
  log: LogEntry[];
  /** Platz → Tag, an dem getauscht wurde. */
  swaps: Record<number, number>;
};

export const emptyState = (): GameState => ({ names: Array(PLAYER_COUNT).fill(''), log: [], swaps: {} });

const eventById = new Map<string, ScoreEvent>(EVENTS.map((e) => [e.id, e]));

export function getEvent(id: string): ScoreEvent {
  const event = eventById.get(id);
  if (!event) throw new Error(`Unbekannter Eintrag: ${id}`);
  return event;
}

/** Macht aus gespeicherten Daten einen gültigen Zustand; Unbrauchbares fällt weg. */
export function parseState(raw: string | null): GameState {
  const state = emptyState();
  if (!raw) return state;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return state;
  }
  if (typeof data !== 'object' || data === null) return state;
  const { names, log, swaps } = data as Record<string, unknown>;
  const isIndex = (v: unknown, count: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < count;

  if (Array.isArray(names)) state.names = state.names.map((_, i) => (typeof names[i] === 'string' ? names[i] : ''));
  if (Array.isArray(log)) {
    state.log = log.filter(
      (x): x is LogEntry =>
        !!x && typeof x.id === 'string' && isIndex(x.player, PLAYER_COUNT) && eventById.has(x.event),
    );
  }
  if (typeof swaps === 'object' && swaps !== null) {
    for (const [player, day] of Object.entries(swaps)) {
      if (isIndex(Number(player), PLAYER_COUNT) && isIndex(day, DAYS.length)) state.swaps[Number(player)] = day;
    }
  }
  return state;
}

export const playerName = (state: GameState, player: number) =>
  state.names[player]?.trim() || `Person ${player + 1}`;

export const isOpen = (day: number, now: Date) => now >= DAYS[day].opens;

/** Letzter bereits geöffneter Tag; vor der Reise der erste. */
export const currentDay = (now: Date) => DAYS.reduce((found, _, i) => (isOpen(i, now) ? i : found), 0);

export type Mission = { text: string; points: number; swapped: boolean };

/** Jeder Platz bekommt über die drei Tage je eine leichte, mittlere und schwere Mission. */
export function missionFor(state: GameState, player: number, day: number): Mission {
  if (state.swaps[player] === day) return { text: REPLACEMENTS[player], points: 1, swapped: true };
  const level = (player + day) % 3;
  return { text: MISSIONS[level][player], points: level === 2 ? 2 : 1, swapped: false };
}

export type CategoryScore = { id: CategoryId; name: string; points: number; capped: boolean };

export function categoryScores(log: LogEntry[], player: number): CategoryScore[] {
  return CATEGORIES.map(({ id, name, cap }) => {
    const raw = log
      .filter((x) => x.player === player)
      .map((x) => getEvent(x.event))
      .filter((e) => e.category === id)
      .reduce((sum, e) => sum + e.points, 0);
    return { id, name, points: Math.max(-cap, Math.min(cap, raw)), capped: Math.abs(raw) >= cap };
  });
}

export const totalScore = (log: LogEntry[], player: number) =>
  categoryScores(log, player).reduce((sum, c) => sum + c.points, 0);

/** Wie viele Punkte ein Eintrag wegen der Obergrenze tatsächlich bringt. */
export const effectOf = (log: LogEntry[], player: number, event: string) =>
  totalScore([...log, { id: '', player, event }], player) - totalScore(log, player);

export type Standing = { player: number; rank: number; total: number; scores: CategoryScore[] };

/** Rangliste; bei Punktgleichstand teilen sich Spieler den Platz. */
export function standings(log: LogEntry[]): Standing[] {
  const rows = Array.from({ length: PLAYER_COUNT }, (_, player) => {
    const scores = categoryScores(log, player);
    return { player, scores, total: scores.reduce((sum, c) => sum + c.points, 0) };
  });
  return rows
    .map((row) => ({ ...row, rank: 1 + rows.filter((other) => other.total > row.total).length }))
    .sort((a, b) => b.total - a.total || a.player - b.player);
}

/** 2 → "+2", -1 → "−1", 0 → "0" */
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

export const pointsLabel = (n: number) => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`;
