// Regeln von „The Race“ ohne React und ohne Netz. Die Uhr rechnet nur mit gespeicherten Zeitpunkten,
// stimmt also auch nach gesperrtem Handy, Absturz oder Neustart.

/** Stationen je Team, an denen eine Führung aufgenommen wird. */
export const STOP_COUNT = 3;
/** Etappen: drei Stationen und der gemeinsame Zielpunkt. */
export const LEG_COUNT = STOP_COUNT + 1;
export const TEAM_SIZE = 3;
export const COUNTDOWN_MS = 3_000;
export const PAUSE_MS = 90_000;
/** Kürzere Pause beim Ausprobieren mit simuliertem Weg. */
export const SIMULATED_PAUSE_MS = 10_000;
/** Weiter entfernt fragt „Angekommen“ nach. */
export const ARRIVAL_RADIUS_M = 100;
/** Ungenauere Messungen sind unbrauchbar. Sprünge genauer Punkte bleiben dagegen erhalten (U-Bahn). */
export const MAX_ACCURACY_M = 100;
/** Ab dieser Lücke in Zeit und Weg gilt die Strecke als ohne GPS zurückgelegt. */
const GAP_MS = 45_000;
const SIMULATED_GAP_MS = 4_000;
const GAP_M = 100;
/** Ältere Standorte sagen nichts mehr darüber, ob das Team am Ziel ist. */
const FRESH_MS = 60_000;

export type Place = { name: string; lat: number; lon: number };
export type Team = { name: string; players: number[]; stops: (Place | null)[] };
/** `names`: Spielernamen je Platz, damit die Vorbereitung auf dem zweiten Handy vollständig ist. */
export type RaceSetup = { start: Place | null; finish: Place | null; teams: [Team, Team]; names?: string[] };

export type Arrival = { at: number; distance: number | null; forced?: boolean };
export type Run = {
  phase: 'test' | 'real';
  team: 0 | 1;
  /** Beginn der Zeitmessung nach dem Countdown. */
  startAt: number;
  /** Wer an Station 1, 2 und 3 die Führung aufnimmt. */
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
  start: null,
  finish: null,
  teams: [
    { name: '', players: [0, 1, 2], stops: [null, null, null] },
    { name: '', players: [3, 4, 5], stops: [null, null, null] },
  ],
});

export const teamName = (setup: RaceSetup, team: number) => setup.teams[team].name.trim() || `Team ${team + 1}`;

/** Alle Orte eines Teams in Reihenfolge, zuletzt der gemeinsame Zielpunkt. Nur mit vollständiger Vorbereitung. */
export const targetsOf = (setup: RaceSetup, team: number) => [...setup.teams[team].stops, setup.finish] as Place[];

/** Was in der Vorbereitung noch fehlt. */
export function missing(setup: RaceSetup): string[] {
  const list: string[] = [];
  if (!setup.start) list.push('Startpunkt');
  setup.teams.forEach((team, i) => {
    if (team.players.length !== TEAM_SIZE) list.push(`${teamName(setup, i)}: 3 Personen`);
    const open = team.stops.filter((s) => !s).length;
    if (open) list.push(`${teamName(setup, i)}: ${open} ${open === 1 ? 'Station' : 'Stationen'}`);
  });
  if (!setup.finish) list.push('Zielpunkt');
  return list;
}

const isPlace = (p: any): p is Place =>
  !!p && typeof p.name === 'string' && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && typeof p.lat === 'number' && typeof p.lon === 'number';
const toPlace = (p: any): Place | null => (isPlace(p) ? { name: p.name.slice(0, 80), lat: p.lat, lon: p.lon } : null);

/** Name einer Person: der von diesem Handy, sonst der aus der geteilten Vorbereitung. */
export const personName = (setup: RaceSetup, names: string[], player: number) =>
  names[player]?.trim() || setup.names?.[player]?.trim() || `Person ${player + 1}`;

/** Liest eine gespeicherte oder geteilte Vorbereitung. null = nicht lesbar. */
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
      stops: Array.from({ length: STOP_COUNT }, (_, i) => toPlace(team?.stops?.[i])),
    })) as [Team, Team];
    const names = Array.isArray(data.names) ? data.names.slice(0, 6).map((n: any) => (typeof n === 'string' ? n.slice(0, 20) : '')) : undefined;
    return { start: toPlace(data.start), finish: toPlace(data.finish), teams, ...(names ? { names } : {}) };
  } catch {
    return null;
  }
}

export function parseRun(raw: string | null): Run | null {
  try {
    const run = JSON.parse(raw ?? '');
    const valid =
      run && typeof run.startAt === 'number' && (run.team === 0 || run.team === 1) && Array.isArray(run.arrivals) && Array.isArray(run.recorded) && run.guides?.length === STOP_COUNT;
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

export const newRun = (setup: RaceSetup, options: Pick<Run, 'phase' | 'team' | 'gps' | 'simulated'>, now: number): Run => ({
  ...options,
  startAt: now + COUNTDOWN_MS,
  guides: shuffle(setup.teams[options.team].players),
  arrivals: [],
  recorded: [],
});

export const pauseMs = (run: Run) => (run.simulated ? SIMULATED_PAUSE_MS : PAUSE_MS);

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
  if (last === LEG_COUNT - 1) return { kind: 'result' };
  const recorded = run.recorded.length > last;
  const pauseLeft = Math.max(0, Math.min(pauseMs(run), run.arrivals[last].at + pauseMs(run) - now));
  // Das nächste Ziel erscheint erst, wenn die Uhr wieder läuft. So bringt frühes Tippen keinen Vorteil.
  return recorded && pauseLeft === 0 ? { kind: 'travel', index: last + 1 } : { kind: 'guide', index: last, pauseLeft, recorded };
}

/** Reisezeiten je Abschnitt ohne Aufnahmepausen; der laufende Abschnitt zählt bis jetzt. */
export function legTimes(run: Run, now: number): number[] {
  const count = Math.min(LEG_COUNT, run.arrivals.length + 1);
  return Array.from({ length: count }, (_, i) => Math.max(0, (run.arrivals[i]?.at ?? now) - legStart(run, i)));
}
export const totalTime = (run: Run, now: number) => legTimes(run, now).reduce((a, b) => a + b, 0);
export const finished = (run: Run) => run.arrivals.length === LEG_COUNT;

/** Meldet die Ankunft an genau dieser Station. Doppeltes Tippen ändert nichts. */
export function arrive(run: Run, index: number, now: number, distance: number | null, forced: boolean): Run {
  const stage = stageOf(run, now);
  if (stage.kind !== 'travel' || stage.index !== index) return run;
  return { ...run, arrivals: [...run.arrivals, { at: now, distance, ...(forced ? { forced } : {}) }] };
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
  const end = run.arrivals[LEG_COUNT - 1]?.at ?? Infinity;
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
export function legSegments(setup: RaceSetup, run: Run, track: readonly TrackPoint[]): Segment[][] {
  const start = setup.start!;
  const stops = targetsOf(setup, run.team);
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
export function simulatedPoint(setup: RaceSetup, run: Run, now: number): TrackPoint | null {
  const index = run.arrivals.length;
  if (index >= LEG_COUNT || now < legStart(run, index)) return null;
  const stops = targetsOf(setup, run.team);
  const from = index === 0 ? setup.start! : stops[index - 1];
  const to = stops[index];
  const f = Math.min(1, (now - legStart(run, index)) / 20_000);
  if (f > 0.35 && f < 0.65) return null;
  const bend = Math.sin(f * Math.PI * 4) * 0.0006;
  return [now, from.lat + (to.lat - from.lat) * f + bend, from.lon + (to.lon - from.lon) * f - bend, 8];
}

/** 3725000 → "1:02:05", 65000 → "1:05" */
export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

export const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
