// Regeln von „The Race“ ohne React und ohne Netz. Die Uhr rechnet nur mit gespeicherten Zeitpunkten,
// stimmt also auch nach gesperrtem Handy, Absturz oder Neustart.

import { parseThemes, type ThemeSetting } from '../game/themes';
import { ROUTES, START_OFFSET_MS, TEST_ROUTE, type Route } from './routes';

/** Stationen je Team auf der Standardroute. */
export const STOP_COUNT = 3;
export const MAX_STOPS = 8;
export const TEAM_SIZE = 3;
export const COUNTDOWN_MS = 3_000;
export const PAUSE_MS = 90_000;
export const MIN_PAUSE_MS = 30_000;
export const MAX_PAUSE_MS = 10 * 60_000;
export const MAX_OFFSET_MS = 30 * 60_000;
/** Kürzere Pause beim Ausprobieren mit simuliertem Weg. */
export const SIMULATED_PAUSE_MS = 10_000;
/** Weiter entfernt fragt „Angekommen“ nach. */
export const ARRIVAL_RADIUS_M = 150;
/** Ungenauere Messungen sind unbrauchbar. Sprünge genauer Punkte bleiben dagegen erhalten (U-Bahn). */
export const MAX_ACCURACY_M = 100;
/** Ab dieser Lücke in Zeit und Weg gilt die Strecke als ohne GPS zurückgelegt. */
const GAP_MS = 45_000;
const SIMULATED_GAP_MS = 4_000;
const GAP_M = 100;
/** Ältere Standorte sagen nichts mehr darüber, ob das Team am Ziel ist. */
const FRESH_MS = 60_000;

export type Place = { name: string; lat: number; lon: number };
export type Team = { name: string; players: number[] };
/** `names`: Spielernamen je Platz, damit sie auch auf dem zweiten Handy stehen. */
export type RaceSetup = { teams: [Team, Team]; names?: string[]; /** Farben der Spieler, nur beim Teilen. */ colors?: string[]; /** Themen, nur beim Teilen. */ themes?: ThemeSetting; /** Fehlt = Standard. */ course?: Course };

/** Route und Zeiten eines Rennens. */
export type Course = {
  /** Eigene Orte statt der eingebauten, geheimen Route. */
  own: boolean;
  start: Place | null;
  finish: Place | null;
  /** Stationen je Team. Beide haben gleich viele. */
  stops: [(Place | null)[], (Place | null)[]];
  /** Stand der Uhr beim Start, je Team. Negativ = Vorteil. */
  offsets: [number, number];
  /** Pause der Uhr an jeder Station. */
  pause: number;
};

export const standardCourse = (): Course => ({
  own: false,
  start: ROUTES[0].start,
  finish: null,
  stops: [Array(STOP_COUNT).fill(null), Array(STOP_COUNT).fill(null)],
  offsets: [...START_OFFSET_MS],
  pause: PAUSE_MS,
});
export const courseOf = (setup: RaceSetup): Course => setup.course ?? standardCourse();
export const isStandardCourse = (setup: RaceSetup) => {
  const { own, offsets, pause } = courseOf(setup);
  return !own && pause === PAUSE_MS && offsets.every((o, i) => o === START_OFFSET_MS[i]);
};

/** Noch nicht gesetzte Orte der eigenen Route. */
export const missingPlaces = ({ own, start, finish, stops }: Course) => (own ? [start, finish, ...stops.flat()].filter((p) => !p).length : 0);

/** Weg eines Teams; null, solange Orte fehlen. */
export function routeFor(setup: RaceSetup, team: 0 | 1): Route | null {
  const course = courseOf(setup);
  if (!course.own) return ROUTES[team];
  if (missingPlaces(course)) return null;
  const named = (place: Place | null, fallback: string): Place => ({ ...place!, name: place!.name.trim() || fallback });
  return {
    start: named(course.start, 'Start'),
    targets: [...course.stops[team].map((p, i) => named(p, `Station ${i + 1}`)), named(course.finish, 'Ziel')],
  };
}

/** Mehr oder weniger Stationen, für beide Teams gleich. */
export function withStopCount(course: Course, count: number): Course {
  const size = Math.max(1, Math.min(MAX_STOPS, count));
  return { ...course, stops: course.stops.map((list) => Array.from({ length: size }, (_, i) => list[i] ?? null)) as Course['stops'] };
}
export const withoutStop = (course: Course, index: number): Course =>
  course.stops[0].length <= 1 ? course : { ...course, stops: course.stops.map((list) => list.filter((_, i) => i !== index)) as Course['stops'] };

export type Arrival = { at: number; distance: number | null; forced?: boolean };
export type Run = {
  /** Kennung des Rennens im roten Faden, zum Beispiel „1/race“. */
  race?: string;
  /** Eigene Route, beim Start festgehalten. Fehlt = Standard. */
  route?: Route;
  offset?: number;
  pause?: number;
  phase: 'test' | 'real';
  team: 0 | 1;
  /** Beginn der Zeitmessung nach dem Countdown. */
  startAt: number;
  /** Wer an welcher Station die Führung aufnimmt. */
  guides: number[];
  arrivals: Arrival[];
  /** Zeitpunkte, zu denen die Aufnahme als fertig gemeldet wurde. */
  recorded: number[];
  /** Weg wird mit GPS aufgezeichnet. */
  gps: boolean;
  simulated: boolean;
};
/** Zeit, Breite, Länge, Genauigkeit in Metern. */
export type TrackPoint = [t: number, lat: number, lon: number, accuracy: number];

export const emptySetup = (): RaceSetup => ({
  teams: [
    { name: '', players: [0, 1, 2] },
    { name: '', players: [3, 4, 5] },
  ],
});

export const TEAM_LABELS = ['Team A', 'Team B'];
export const teamName = (setup: RaceSetup, team: number) => setup.teams[team].name.trim() || TEAM_LABELS[team];

/** Orte dieses Laufs. Beim Ausprobieren sind es erfundene. */
export const routeOf = (run: Run): Route => (run.simulated ? TEST_ROUTE : (run.route ?? ROUTES[run.team]));
/** Etappen: alle Stationen und der gemeinsame Zielort. */
export const legCount = (run: Run) => routeOf(run).targets.length;
export const stopCount = (run: Run) => legCount(run) - 1;

/** Beide Teams haben genau drei Personen. */
export const teamsComplete = (setup: RaceSetup) => setup.teams.every((t) => t.players.length === TEAM_SIZE);

/** Name einer Person: der von diesem Handy, sonst der aus der geteilten Teams. */
export const personName = (setup: RaceSetup, names: string[], player: number) =>
  names[player]?.trim() || setup.names?.[player]?.trim() || `Person ${player + 1}`;

function parsePlace(raw: any): Place | null {
  const ok = raw && Number.isFinite(raw.lat) && Number.isFinite(raw.lon) && Math.abs(raw.lat) <= 85 && Math.abs(raw.lon) <= 180;
  return ok ? { name: typeof raw.name === 'string' ? raw.name.slice(0, 60) : '', lat: raw.lat, lon: raw.lon } : null;
}

/** Route und Zeiten aus Gespeichertem oder Geteiltem. Unbrauchbares wird zum Standard. */
function parseCourse(raw: any): Course | undefined {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.stops) || raw.stops.length !== 2 || !raw.stops.every(Array.isArray)) return undefined;
  const standard = standardCourse();
  const count = raw.stops[0].length;
  const time = (value: any, fallback: number, min: number, max: number) => (Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback);
  return withStopCount(
    {
      own: raw.own === true,
      start: parsePlace(raw.start),
      finish: parsePlace(raw.finish),
      stops: raw.stops.map((list: any[]) => list.map(parsePlace)) as Course['stops'],
      offsets: standard.offsets.map((o, i) => time(raw.offsets?.[i], o, -MAX_OFFSET_MS, MAX_OFFSET_MS)) as Course['offsets'],
      pause: time(raw.pause, PAUSE_MS, MIN_PAUSE_MS, MAX_PAUSE_MS),
    },
    count,
  );
}

/** Text fürs zweite Handy. Die Route ist verschlüsselt, damit sie niemand in der Nachricht mitliest. */
export const shareText = (setup: RaceSetup, names: string[], colors: string[], themes: ThemeSetting): string =>
  JSON.stringify({ teams: setup.teams, names, colors, themes, ...(isStandardCourse(setup) ? {} : { course: btoa(encodeURIComponent(JSON.stringify(setup.course))) }) });

/** Liest gespeicherte oder geteilte Teams. null = nicht lesbar. */
export function parseSetup(raw: string | null): RaceSetup | null {
  try {
    // Beim Teilen über Nachrichten kommt manchmal Text davor oder danach mit.
    const text = raw ?? '';
    const data = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    if (!Array.isArray(data?.teams) || data.teams.length !== 2) return null;
    const used = new Set<number>();
    const teams = data.teams.map((team: any): Team => ({
      name: typeof team?.name === 'string' ? team.name.slice(0, 30) : '',
      players: (Array.isArray(team?.players) ? team.players : []).filter(
        (p: any) => Number.isInteger(p) && p >= 0 && p < 6 && !used.has(p) && used.add(p),
      ),
    })) as [Team, Team];
    const names = Array.isArray(data.names) ? data.names.slice(0, 6).map((n: any) => (typeof n === 'string' ? n.slice(0, 20) : '')) : undefined;
    const course = parseCourse(typeof data.course === 'string' ? JSON.parse(decodeURIComponent(atob(data.course))) : data.course);
    const colors = Array.isArray(data.colors) ? data.colors.filter((c: any) => typeof c === 'string').slice(0, 6) : undefined;
    return { teams, ...(names ? { names } : {}), ...(colors ? { colors } : {}), ...(data.themes ? { themes: parseThemes(data.themes) } : {}), ...(course ? { course } : {}) };
  } catch {
    return null;
  }
}

export function parseRun(raw: string | null): Run | null {
  try {
    const run = JSON.parse(raw ?? '');
    const valid =
      run && typeof run.startAt === 'number' && (run.team === 0 || run.team === 1) && Array.isArray(run.arrivals) && Array.isArray(run.recorded) &&
      (run.route === undefined || (parsePlace(run.route?.start) && run.route.targets?.length > 1 && run.route.targets.every(parsePlace))) &&
      run.guides?.length === stopCount(run);
    return valid ? run : null;
  } catch {
    return null;
  }
}

export function shuffle<T>(list: readonly T[], random = Math.random): T[] {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Alle kommen gleich oft dran: erst jede Person einmal, dann von vorn. */
function drawGuides(players: number[], count: number): number[] {
  const list: number[] = [];
  while (list.length < count && players.length) list.push(...shuffle(players));
  return list.slice(0, count);
}

export function newRun(setup: RaceSetup, options: Pick<Run, 'race' | 'phase' | 'team' | 'gps' | 'simulated'>, now: number): Run {
  const { own, offsets, pause } = courseOf(setup);
  const route = own && !options.simulated ? routeFor(setup, options.team) : null;
  return {
    ...options,
    ...(route ? { route } : {}),
    offset: offsets[options.team],
    pause,
    startAt: now + COUNTDOWN_MS,
    guides: drawGuides(setup.teams[options.team].players, route ? route.targets.length - 1 : STOP_COUNT),
    arrivals: [],
    recorded: [],
  };
}

export const pauseMs = (run: Run) => (run.simulated ? SIMULATED_PAUSE_MS : (run.pause ?? PAUSE_MS));

/** Beginn eines Abschnitts: Start oder Ende der Pause an der Station davor. */
export const legStart = (run: Run, index: number) => (index === 0 ? run.startAt : run.arrivals[index - 1].at + pauseMs(run));

export type Stage =
  | { kind: 'countdown'; left: number }
  | { kind: 'travel'; index: number }
  /** `recorded`: Aufnahme gemeldet, die Pause läuft aber noch. */
  | { kind: 'guide'; index: number; pauseLeft: number; recorded: boolean }
  | { kind: 'result' };

export function stageOf(run: Run, now: number): Stage {
  if (now < run.startAt) return { kind: 'countdown', left: Math.min(COUNTDOWN_MS, run.startAt - now) };
  const last = run.arrivals.length - 1;
  if (last < 0) return { kind: 'travel', index: 0 };
  if (last === legCount(run) - 1) return { kind: 'result' };
  const recorded = run.recorded.length > last;
  const pauseLeft = Math.max(0, Math.min(pauseMs(run), run.arrivals[last].at + pauseMs(run) - now));
  // Das nächste Ziel erscheint erst, wenn die Uhr wieder läuft. So bringt frühes Tippen keinen Vorteil.
  return recorded && pauseLeft === 0 ? { kind: 'travel', index: last + 1 } : { kind: 'guide', index: last, pauseLeft, recorded };
}

/** Reisezeiten je Abschnitt ohne Aufnahmepausen; der laufende Abschnitt zählt bis jetzt. */
export function legTimes(run: Run, now: number): number[] {
  const count = Math.min(legCount(run), run.arrivals.length + 1);
  return Array.from({ length: count }, (_, i) => Math.max(0, (run.arrivals[i]?.at ?? now) - legStart(run, i)));
}
/** Zeit, mit der die Uhr dieses Teams beginnt. */
export const startOffset = (run: Run) => run.offset ?? START_OFFSET_MS[run.team];
/** Gesamtzeit einschließlich Startwert. Für Team B anfangs negativ. */
export const totalTime = (run: Run, now: number) => legTimes(run, now).reduce((a, b) => a + b, startOffset(run));
export const finished = (run: Run) => run.arrivals.length === legCount(run);

/** Meldet die Ankunft an genau dieser Station. Doppeltes Tippen ändert nichts. */
export function arrive(run: Run, index: number, now: number, distance: number | null, forced: boolean): Run {
  const stage = stageOf(run, now);
  if (stage.kind !== 'travel' || stage.index !== index) return run;
  return { ...run, arrivals: [...run.arrivals, { at: now, distance, ...(forced ? { forced } : {}) }] };
}

/** Nimmt die letzte Ankunft zurück. Die Uhr läuft weiter, als hätte niemand getippt: Die Zeit des Abschnitts zählt ab seinem Beginn. */
export function undoArrival(run: Run, index: number): Run {
  if (index < 0 || index !== run.arrivals.length - 1) return run;
  return { ...run, arrivals: run.arrivals.slice(0, index), recorded: run.recorded.slice(0, index) };
}

export function finishRecording(run: Run, index: number, now: number): Run {
  const stage = stageOf(run, now);
  if (stage.kind !== 'guide' || stage.index !== index || stage.recorded) return run;
  return { ...run, recorded: [...run.recorded, now] };
}

/** Luftlinie in Metern. */
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Nimmt neue Messungen auf. Verworfen werden nur ungenaue, veraltete und solche außerhalb der Spielzeit. */
export function addPoints(run: Run, track: TrackPoint[], points: TrackPoint[]): TrackPoint[] {
  const end = run.arrivals[legCount(run) - 1]?.at ?? Infinity;
  const result = [...track];
  for (const point of points) {
    const [t, lat, lon, accuracy] = point;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || accuracy > MAX_ACCURACY_M || t < run.startAt || t > end) continue;
    if (result.length && t <= result[result.length - 1][0]) continue;
    result.push(point);
  }
  return result.length === track.length ? track : result;
}

export type Coord = [lon: number, lat: number];
export type Segment = { gap: boolean; coords: Coord[] };

/** Teilt den Weg in gemessene Stücke (durchgezogen) und Lücken ohne GPS (gestrichelt). */
export function segments(track: readonly TrackPoint[], simulated = false): Segment[] {
  const result: Segment[] = [];
  track.forEach((point, i) => {
    const coord: Coord = [point[2], point[1]];
    const previous = track[i - 1];
    if (!previous) return void result.push({ gap: false, coords: [coord] });
    const far = distanceM({ lat: previous[1], lon: previous[2] }, { lat: point[1], lon: point[2] }) > GAP_M;
    if (far && point[0] - previous[0] > (simulated ? SIMULATED_GAP_MS : GAP_MS)) {
      result.push({ gap: true, coords: [[previous[2], previous[1]], coord] }, { gap: false, coords: [coord] });
    } else {
      result[result.length - 1].coords.push(coord);
    }
  });
  return result;
}

/** Entfernung zum Ziel laut letztem brauchbarem Standort; null, wenn es keinen aktuellen gibt. */
export function distanceTo(target: Place, last: TrackPoint | null, now: number): number | null {
  if (!last || now - last[0] > FRESH_MS || last[3] > MAX_ACCURACY_M) return null;
  return distanceM(target, { lat: last[1], lon: last[2] });
}

/** Weg je Abschnitt fürs Video. Abschnitte ohne GPS werden zur gestrichelten Luftlinie. */
export function legSegments(run: Run, track: readonly TrackPoint[]): Segment[][] {
  const { start, targets: stops } = routeOf(run);
  const toCoord = (p: Place): Coord => [p.lon, p.lat];
  let from = toCoord(start);
  return stops.map((stop, i) => {
    const since = i === 0 ? -Infinity : run.arrivals[i - 1].at;
    const points = track.filter(([t]) => t > since && t <= run.arrivals[i].at);
    const measured = segments(points, run.simulated);
    const to = toCoord(stop);
    if (points.length < 2) {
      const line: Segment = { gap: true, coords: [from, to] };
      from = to;
      return [line];
    }
    const last = points[points.length - 1];
    const first: Coord = [points[0][2], points[0][1]];
    const end: Coord = [last[2], last[1]];
    // Stücke zwischen Messung und Station: kurz = mitgegangen, weit = Lücke.
    const link = (a: Coord, b: Coord): Segment => ({
      gap: distanceM({ lat: a[1], lon: a[0] }, { lat: b[1], lon: b[0] }) > GAP_M,
      coords: [a, b],
    });
    const result = [link(from, first), ...measured.filter((s) => s.coords.length > 1), link(end, to)];
    from = to;
    return result;
  });
}

/** Erfundener Weg zum Ausprobieren: je Abschnitt 20 Sekunden, dazwischen eine U-Bahn-Lücke. */
export function simulatedPoint(run: Run, now: number): TrackPoint | null {
  const index = run.arrivals.length;
  if (index >= legCount(run) || now < legStart(run, index)) return null;
  const { start, targets: stops } = routeOf(run);
  const from = index === 0 ? start : stops[index - 1];
  const to = stops[index];
  const f = Math.min(1, (now - legStart(run, index)) / 20_000);
  if (f > 0.35 && f < 0.65) return null;
  const bend = Math.sin(f * Math.PI * 4) * 0.0006;
  return [now, from.lat + (to.lat - from.lat) * f + bend, from.lon + (to.lon - from.lon) * f - bend, 8];
}

/** 3725000 → "1:02:05", 65000 → "1:05", -5000 → "−0:05" */
export function formatTime(ms: number): string {
  const whole = Math.floor(ms / 1000);
  const sign = whole < 0 ? '−' : '';
  const s = Math.abs(whole);
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${sign}${h}:${two(m)}:${two(s % 60)}` : `${sign}${m}:${two(s % 60)}`;
}

export const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
