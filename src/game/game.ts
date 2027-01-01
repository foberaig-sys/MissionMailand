// Spiellogik ohne React, damit sie sich einzeln testen lässt.
import {
  CATEGORIES,
  COLORS,
  DAYS,
  DEFAULT_COLORS,
  DEFAULT_PLAN,
  EVENTS,
  EXTRA_MISSIONS,
  GAME_START,
  kindOf,
  KINDS,
  LAST_DAY_MISSIONS,
  MISSIONS,
  ONCE,
  REPLACEMENTS,
  TEST_MISSIONS,
  TEST_REPLACEMENT,
  type CategoryId,
  slotKey,
  type Plan,
  type PlayerColor,
  type ScoreEvent,
  type Slot,
} from './content';
import { inkOn, isHex } from './color';
import { mixed } from './seed';
import { DEFAULT_THEMES, ideaOf, isTheme, parseThemes, THEME_MISSIONS, themeFor, THEMES, type IdeaTopic, type Themed, type ThemeId, type ThemeSetting } from './themes';

export const PLAYER_COUNT = 6;
export const PIN_LENGTH = 4;
/** Nach so vielen falschen PINs in Folge ist der Platz kurz gesperrt. */
export const MAX_PIN_FAILS = 5;
export const PIN_LOCK_MS = 60_000;

/** `step` verweist auf den Spielschritt, der den Eintrag erzeugt hat; ohne = von Hand eingetragen. */
export type LogEntry = { id: string; player: number; event: string; day: number; step?: string };

/** Ergebnis eines Spielschritts. Was `players` bedeutet, hängt vom Schritt ab (siehe plan.ts). */
export type StepResult = {
  skipped?: boolean;
  outcome?: 'done' | 'failed' | 'exposed';
  players?: number[];
};

/** Wie das Tabuwort zustande kam: `count` Nennungen oder Stimmen, bei Gleichstand per Los. */
export type WordOrigin = { by: 'double' | 'votes'; count: number; lot: boolean };

/** Laufende Auslosung, je Platz: das eigene Wort und der Platz, für dessen Wort gestimmt wurde. */
export type Ballot = { words: (string | null)[]; votes: (number | null)[] };

export type Language = 'it' | 'en';

/** Hell, dunkel oder wie im System eingestellt. */
export type Appearance = 'auto' | 'light' | 'dark';

export type Phase = 'test' | 'real';

export type GameState = {
  /** Das Los dieses Spiels: Es bestimmt, wer welche Mission bekommt. 0 = noch die feste Verteilung. */
  seed: number;
  /** Vor der Reise Testmissionen, ab GAME_START das echte Spiel. Wechselt nur in diese Richtung. */
  phase: Phase;
  names: string[];
  /** Farbe je Platz, keine doppelt. */
  colors: string[];
  /** Der rote Faden: Challenges je Tag. Übersteht Zurücksetzen und den Wechsel ins echte Spiel. */
  plan: Plan;
  /** Sprache der Straßenumfragen. */
  language: Language;
  appearance: Appearance;
  log: LogEntry[];
  /** Platz → Mission, die getauscht wurde (`slotKey`). */
  swaps: Record<number, string>;
  /** Platz → PIN, die beim ersten Öffnen festgelegt wurde. */
  pins: Record<number, string>;
  pinFails: Record<number, { count: number; lockedUntil: number }>;
  /** Für alle sichtbar, damit niemand heimlich eine fremde PIN löscht. */
  pinResets: { player: number; at: number }[];
  /** Erledigte Spielschritte. */
  done: Record<string, StepResult>;
  /** `slotKey` → Tabuwort und gezählte Verstöße je Platz. */
  words: Record<string, { word: string; counts: number[]; origin?: WordOrigin }>;
  /** `slotKey` → laufende Auslosung. Wird gelöscht, sobald das Wort feststeht. */
  ballots: Record<string, Ballot>;
  /** Kennungen erledigter Sidequests. */
  side: string[];
  /** Wer die Themen bestimmt und welche gelten. */
  themes: ThemeSetting;
  /** `pickKey` → Thema einer gezogenen Mission. Steht ab dem ersten Ansehen fest, auch wenn sich die Einstellung ändert. */
  picked: Record<string, ThemeId>;
  /** Gewähltes Objekt für Paranoia und gewählte Siegerehrung (`ideaId`). */
  ideas: Partial<Record<IdeaTopic, string>>;
};

export const emptyState = (): GameState => ({
  seed: 0,
  phase: 'test',
  names: Array(PLAYER_COUNT).fill(''),
  colors: [...DEFAULT_COLORS],
  plan: DEFAULT_PLAN,
  language: 'it',
  appearance: 'auto',
  log: [],
  swaps: {},
  pins: {},
  pinFails: {},
  pinResets: [],
  done: {},
  words: {},
  ballots: {},
  side: [],
  themes: DEFAULT_THEMES,
  picked: {},
  ideas: {},
});

/** Startet das echte Spiel: Namen, Farben, roter Faden, Themen, Objekt, Sprache und Ansicht bleiben aus dem Test erhalten. */
export const startGame = (state: GameState, seed = 0): GameState => ({ ...emptyState(), seed, phase: 'real', names: state.names, colors: state.colors, plan: state.plan, language: state.language, appearance: state.appearance, themes: state.themes, ideas: state.ideas });

export const gameHasStarted = (now: Date) => now >= GAME_START;

const eventById = new Map<string, ScoreEvent>(EVENTS.map((e) => [e.id, e]));

export function getEvent(id: string): ScoreEvent {
  const event = eventById.get(id);
  if (!event) throw new Error(`Unbekannter Eintrag: ${id}`);
  return event;
}

const SLOT = new RegExp(`^(${KINDS.join('|')})(~[1-9]\\d?)?$`);
/** Früherer Standard. Derselbe Ablauf steht heute in anderer Reihenfolge im Plan. */
const OLD_DEFAULT = '[["mission","object"],["mission","race","word"],["mission","object"],["mission","word","final"]]';

/** Prüft einen gespeicherten roten Faden. Doppeltes und Unbekanntes fällt weg; fehlt er ganz, gilt der Standard. */
export function parsePlan(raw: unknown): Plan {
  if (!Array.isArray(raw) || raw.length !== DAYS.length || !raw.every(Array.isArray) || JSON.stringify(raw) === OLD_DEFAULT) return DEFAULT_PLAN;
  const used = new Set<string>();
  return raw.map((day: unknown[]) =>
    (day as Slot[]).filter((slot, i) => {
      if (typeof slot !== 'string' || !SLOT.test(slot) || day.indexOf(slot) !== i) return false;
      const kind = kindOf(slot);
      if (ONCE.includes(kind) && used.has(kind)) return false;
      used.add(kind);
      return true;
    }),
  );
}

/** Macht aus gespeicherten Daten einen gültigen Zustand; Unbrauchbares fällt weg. */
export function parseState(raw: string | null, now: Date): GameState {
  const state = emptyState();
  if (!raw) return state;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return state;
  }
  if (typeof data !== 'object' || data === null) return state;
  const { seed, phase, names, colors, plan, language, appearance, log, swaps, pins, pinFails, pinResets, done, words, ballots, side, themes, picked, ideas } = data as Record<string, unknown>;
  if (typeof seed === 'number' && Number.isSafeInteger(seed) && seed > 0) state.seed = seed;
  // Stände der ersten App-Version kennen keine Phase; nach dem Start sind sie echt.
  state.phase = phase === 'real' || (phase !== 'test' && gameHasStarted(now)) ? 'real' : 'test';
  const isIndex = (v: unknown, count: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < count;

  if (Array.isArray(names)) state.names = state.names.map((_, i) => (typeof names[i] === 'string' ? names[i] : ''));
  state.colors = parseColors(colors);
  state.plan = parsePlan(plan);
  if (language === 'en') state.language = language;
  if (appearance === 'light' || appearance === 'dark') state.appearance = appearance;
  if (Array.isArray(log)) {
    state.log = log
      .filter((x) => !!x && typeof x.id === 'string' && isIndex(x.player, PLAYER_COUNT) && eventById.has(x.event))
      .map((x) => ({
        id: x.id,
        player: x.player,
        event: x.event,
        // Ältere Einträge haben keinen Tag; ihre Kennung beginnt mit dem Zeitstempel.
        day: isIndex(x.day, DAYS.length) ? x.day : currentDay(new Date(parseInt(x.id, 10) || 0)),
        ...(typeof x.step === 'string' ? { step: x.step } : {}),
      }));
  }
  if (typeof swaps === 'object' && swaps !== null) {
    for (const [player, day] of Object.entries(swaps)) {
      if (isIndex(Number(player), PLAYER_COUNT) && isSlotKey(String(day))) state.swaps[Number(player)] = String(day);
    }
  }
  if (typeof pins === 'object' && pins !== null) {
    for (const [player, pin] of Object.entries(pins)) {
      if (isIndex(Number(player), PLAYER_COUNT) && isValidPin(pin)) state.pins[Number(player)] = pin;
    }
  }
  if (typeof pinFails === 'object' && pinFails !== null) {
    for (const [player, fails] of Object.entries(pinFails)) {
      if (isIndex(Number(player), PLAYER_COUNT) && typeof fails?.count === 'number' && typeof fails.lockedUntil === 'number') {
        state.pinFails[Number(player)] = { count: fails.count, lockedUntil: fails.lockedUntil };
      }
    }
  }
  if (Array.isArray(pinResets)) {
    state.pinResets = pinResets.filter((x) => !!x && isIndex(x.player, PLAYER_COUNT) && typeof x.at === 'number');
  }
  if (typeof words === 'object' && words !== null) {
    for (const [day, entry] of Object.entries(words)) {
      if (!isSlotKey(day) || typeof entry?.word !== 'string') continue;
      const counts = state.names.map((_, i) => Math.max(0, Number(entry.counts?.[i]) || 0));
      const { by, count, lot } = entry.origin ?? {};
      const known = (by === 'double' || by === 'votes') && typeof count === 'number';
      state.words[day] = { word: entry.word, counts, ...(known ? { origin: { by, count, lot: lot === true } } : {}) };
    }
  }
  if (typeof ballots === 'object' && ballots !== null) {
    for (const [day, entry] of Object.entries(ballots)) {
      if (!isSlotKey(day) || !Array.isArray(entry?.words) || !Array.isArray(entry.votes)) continue;
      const written = state.names.map((_, i) => (typeof entry.words[i] === 'string' ? entry.words[i] : null));
      // Stimmen zählen nur, wenn alle Wörter da sind.
      const votes = state.names.map((_, i) => (!written.includes(null) && isIndex(entry.votes[i], PLAYER_COUNT) ? entry.votes[i] : null));
      state.ballots[day] = { words: written, votes };
    }
  }
  state.themes = parseThemes(themes);
  if (typeof picked === 'object' && picked !== null) {
    for (const [key, theme] of Object.entries(picked)) {
      const [slot, player] = key.split('/');
      if (isSlotKey(slot) && isIndex(Number(player ?? NaN), PLAYER_COUNT) && isTheme(theme)) state.picked[key] = theme;
    }
  }
  if (typeof ideas === 'object' && ideas !== null) {
    for (const topic of ['object', 'final'] as const) {
      const id = (ideas as Record<string, unknown>)[topic];
      if (typeof id === 'string' && ideaOf(topic, id)) state.ideas[topic] = id;
    }
  }
  if (Array.isArray(side)) state.side = side.filter((x) => typeof x === 'string');
  if (typeof done === 'object' && done !== null) {
    for (const [step, result] of Object.entries(done)) {
      if (typeof result !== 'object' || result === null) continue;
      const { skipped, outcome, players } = result as Record<string, unknown>;
      state.done[step] = {
        ...(skipped === true ? { skipped } : {}),
        ...(outcome === 'done' || outcome === 'failed' || outcome === 'exposed' ? { outcome } : {}),
        ...(Array.isArray(players) ? { players: players.filter((p) => isIndex(p, PLAYER_COUNT)) } : {}),
      };
    }
  }
  // Rennen, die vor der Einführung der Abstimmung übersprungen wurden, bleiben ganz übersprungen.
  for (const [step, { skipped }] of Object.entries(state.done)) {
    const tour = step.replace(/\/all$/, '/tour');
    if (skipped && /^\d\/race(~\d+)?\/all$/.test(step) && !state.done[tour]) state.done[tour] = { skipped };
  }
  return state;
}

/** Schlüssel wie „1“ oder „1~2“. */
const isSlotKey = (key: string) => /^\d(~[1-9]\d?)?$/.test(key) && Number(key[0]) < DAYS.length;

/** Farbe zu ihrer Kennung: eine der festen oder eine eigene als „#RRGGBB“. */
export const colorFor = (id: unknown): PlayerColor | undefined =>
  COLORS.find((c) => c.id === id) ?? (isHex(id) ? { id, name: 'Eigene Farbe', color: id, on: inkOn(id) } : undefined);

/** Gespeicherte Farben. Fehlt eine, ist unbekannt oder doppelt, gelten die Standardfarben. */
export function parseColors(raw: unknown): string[] {
  const valid = Array.isArray(raw) && raw.length === PLAYER_COUNT && new Set(raw).size === PLAYER_COUNT && raw.every((id) => colorFor(id) !== undefined);
  return valid ? [...raw] : [...DEFAULT_COLORS];
}
export const colorOf = (state: GameState, player: number): PlayerColor => colorFor(state.colors[player])!;
/** Wählt eine Farbe. Hat sie schon jemand anderes, ändert sich nichts. */
export function setColor(state: GameState, player: number, choice: string): GameState {
  // Trifft die Palette genau eine feste Farbe, ist es diese. So bleibt sie auch dann nur einmal vergeben.
  const id = COLORS.find((c) => c.color === choice)?.id ?? choice;
  return state.colors.includes(id) || !colorFor(id) ? state : { ...state, colors: state.colors.map((c, i) => (i === player ? id : c)) };
}

export const playerName = (state: GameState, player: number) =>
  state.names[player]?.trim() || `Person ${player + 1}`;

export const isValidPin = (pin: unknown): pin is string => typeof pin === 'string' && /^\d{4}$/.test(pin);

/** Legt die PIN beim ersten Öffnen fest. Eine vorhandene wird nie überschrieben. */
export const setPin = (state: GameState, player: number, pin: string): GameState =>
  state.pins[player] === undefined && isValidPin(pin) ? { ...state, pins: { ...state.pins, [player]: pin } } : state;

/** Verbleibende Sperre in Millisekunden, 0 = nicht gesperrt. Zurückgestellte Uhren sperren nie länger als vorgesehen. */
export function pinLockLeft(state: GameState, player: number, now: number): number {
  const left = (state.pinFails[player]?.lockedUntil ?? 0) - now;
  return Math.max(0, Math.min(PIN_LOCK_MS, left));
}

export function checkPin(state: GameState, player: number, pin: string, now: number): { ok: boolean; state: GameState } {
  if (pinLockLeft(state, player, now) > 0) return { ok: false, state };
  const { [player]: previous, ...others } = state.pinFails;
  if (state.pins[player] === pin) return { ok: true, state: previous ? { ...state, pinFails: others } : state };
  const count = (previous?.count ?? 0) + 1;
  const fails = count >= MAX_PIN_FAILS ? { count: 0, lockedUntil: now + PIN_LOCK_MS } : { count, lockedUntil: 0 };
  return { ok: false, state: { ...state, pinFails: { ...others, [player]: fails } } };
}

export function forgetPin(state: GameState, player: number, now: number): GameState {
  const { [player]: _pin, ...pins } = state.pins;
  const { [player]: _fails, ...pinFails } = state.pinFails;
  return { ...state, pins, pinFails, pinResets: [...state.pinResets, { player, at: now }] };
}

const dayReached = (day: number, now: Date) => now >= DAYS[day].opens;

/** Im Testmodus sind alle Tage offen. */
export const isOpen = (state: GameState, day: number, now: Date) => state.phase === 'test' || dayReached(day, now);

/** Letzter bereits geöffneter Tag; vor der Reise der erste. */
export const currentDay = (now: Date) => DAYS.reduce((found, _, i) => (dayReached(i, now) ? i : found), 0);

/** Schlüssel der Mission einer Person: „1/3“ oder „1~2/3“. */
export const pickKey = (player: number, day: number, slot: Slot) => `${slotKey(day, slot)}/${player}`;
/** Legt das Thema einer Mission fest. Ein festgelegtes bleibt, damit niemand mehrere Missionen ansieht. */
export const pickTheme = (state: GameState, player: number, day: number, slot: Slot, theme: ThemeId): GameState => {
  const key = pickKey(player, day, slot);
  return state.picked[key] ? state : { ...state, picked: { ...state.picked, [key]: theme } };
};
/** Thema der Mission. undefined = die Person muss es erst wählen. */
export const missionTheme = (state: GameState, player: number, day: number, slot: Slot = 'mission'): ThemeId | undefined =>
  state.picked[pickKey(player, day, slot)] ?? themeFor(state.themes, 'mission');

export type Mission = { text: string; points: number; swapped: boolean };

/** Über die ersten drei Tage je eine leichte, mittlere und schwere Mission, am letzten Tag noch eine leichte. */
export function missionFor(state: GameState, player: number, day: number, slot: Slot = 'mission'): Mission {
  const test = state.phase === 'test';
  if (state.swaps[player] === slotKey(day, slot)) {
    return { text: test ? TEST_REPLACEMENT : mixed(REPLACEMENTS, state.seed, 'swap')[player], points: 1, swapped: true };
  }
  if (test) {
    const level = slot === 'mission' && day < DAYS.length - 1 ? (player + day) % 3 : 0;
    return { text: TEST_MISSIONS[level], points: level === 2 ? 2 : 1, swapped: false };
  }
  const { seed } = state;
  const round = Number(slot.split('~')[1] ?? 1);
  const theme = missionTheme(state, player, day, slot) ?? 'mix';
  const themed = theme === 'mix' ? undefined : THEME_MISSIONS[theme];
  /** Sechs leichte Missionen eines Themas: 0 für die ersten Tage, 1 für den letzten, 2 für weitere Runden. */
  const easy = (id: Themed, block: number) => mixed(THEME_MISSIONS[id].easy.slice(block * PLAYER_COUNT, (block + 1) * PLAYER_COUNT), seed, `${id}/easy/${block}`);
  if (round > 1) {
    // Weitere Runden am selben Tag: zuerst je Tag sechs neue, ab der dritten Runde um je einen Platz verschoben.
    const text = themed
      ? easy(theme as Themed, 2)[(player + day + round - 2) % PLAYER_COUNT]
      : mixed(EXTRA_MISSIONS, seed, 'extra')[(day * PLAYER_COUNT + ((player + round - 2) % PLAYER_COUNT)) % EXTRA_MISSIONS.length];
    return { text, points: 1, swapped: false };
  }
  // Der bunte Mix greift mit Los in alle Themen. Jede Person hat überall ihren eigenen Platz, deshalb kommt nichts doppelt vor.
  const source: ThemeId = themed || !seed ? theme : mixed(THEMES, seed, `mix/${day}/${player}`)[0].id;
  if (day === DAYS.length - 1) {
    return { text: (source === 'mix' ? mixed(LAST_DAY_MISSIONS, seed, 'last') : easy(source, 1))[player], points: 1, swapped: false };
  }
  // Auch wer an welchem Tag die schwere bekommt, entscheidet das Los.
  const level = (mixed([0, 1, 2, 3, 4, 5], seed, 'levels')[player] + day) % 3;
  const pool =
    source === 'mix' ? mixed(MISSIONS[level], seed, `mix/${level}`)
    : level === 0 ? easy(source, 0)
    : mixed(THEME_MISSIONS[source][level === 1 ? 'medium' : 'hard'], seed, `${source}/${level}`);
  return { text: pool[player], points: level === 2 ? 2 : 1, swapped: false };
}

export type CategoryScore = { id: CategoryId; name: string; points: number; capped: boolean };

export function categoryScores(log: LogEntry[], player: number): CategoryScore[] {
  return CATEGORIES.map(({ id, name, max, min }) => {
    const raw = log
      .filter((x) => x.player === player)
      .map((x) => getEvent(x.event))
      .filter((e) => e.category === id)
      .reduce((sum, e) => sum + e.points, 0);
    return { id, name, points: Math.max(min, Math.min(max, raw)), capped: (max > 0 && raw >= max) || (min < 0 && raw <= min) };
  });
}

export const totalScore = (log: LogEntry[], player: number) =>
  categoryScores(log, player).reduce((sum, c) => sum + c.points, 0);

/** Wie viele Punkte ein Eintrag wegen des Maximums tatsächlich bringt. */
export const effectOf = (log: LogEntry[], player: number, event: string) =>
  totalScore([...log, { id: '', player, event, day: 0 }], player) - totalScore(log, player);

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

/** Was ein Tag zum Gesamtstand beiträgt. Alle Tage zusammen ergeben immer genau den Gesamtstand. */
export const dayScore = (log: LogEntry[], player: number, day: number) =>
  totalScore(log.filter((x) => x.day <= day), player) - totalScore(log.filter((x) => x.day < day), player);

/** Was jeder Eintrag eines Tages wirklich bringt, nach Kennung. Zusammen ergibt das je Person `dayScore`. */
export function dayEffects(log: LogEntry[], day: number): Record<string, number> {
  const before = log.filter((x) => x.day < day);
  const today = log.filter((x) => x.day === day);
  return Object.fromEntries(
    today.map((entry, i) => [entry.id, totalScore([...before, ...today.slice(0, i + 1)], entry.player) - totalScore([...before, ...today.slice(0, i)], entry.player)]),
  );
}

/** 2 → "+2", -1 → "−1", 0 → "0" */
export const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

export const pointsLabel = (n: number) => `${n < 0 ? signed(n) : n} ${Math.abs(n) === 1 ? 'Punkt' : 'Punkte'}`;
