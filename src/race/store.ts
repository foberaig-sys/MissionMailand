// Zustand von „The Race“. Liegt außerhalb von React, weil die Standort-Aufgabe auch im Hintergrund schreibt.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import * as race from './race';
import { onPoints, startTracking, stopTracking } from './tracker';
import { deleteVideo } from './videoFile';

// Frühere Läufe hatten selbst eingetragene Orte und lassen sich nicht fortsetzen.
const OLD_KEYS = ['mission-mailand-race-run', 'mission-mailand-race-track', 'mission-mailand-race-run-2', 'mission-mailand-race-track-2'];
const KEYS = { setup: 'mission-mailand-race-setup', setups: 'mission-mailand-race-setups', run: 'mission-mailand-race-run-3', track: 'mission-mailand-race-track-3' };

type RaceState = {
  loaded: boolean;
  /** Teams, mit denen ein neues Rennen beginnt. */
  setup: race.RaceSetup;
  /** Teams, Route und Zeiten je Rennen. Schlüssel ist die Kennung im roten Faden, zum Beispiel „1/race“. */
  setups: Record<string, race.RaceSetup>;
  run: race.Run | null;
  track: race.TrackPoint[];
  /** Letzter Standort, auch wenn er für den Weg nicht zählt. */
  last: race.TrackPoint | null;
  trackingFailed: boolean;
  saveFailed: boolean;
};

let state: RaceState = {
  loaded: false,
  setup: race.emptySetup(),
  setups: {},
  run: null,
  track: [],
  last: null,
  trackingFailed: false,
  saveFailed: false,
};
const listeners = new Set<() => void>();
const set = (change: Partial<RaceState>) => {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
};

// Schreibt je Schlüssel nacheinander und überspringt Zwischenstände, damit nie ein alter Stand gewinnt.
const pending = new Map<string, string | null>();
let writing: Promise<void> | null = null;
function save(key: string, value: unknown) {
  pending.set(key, value === null ? null : JSON.stringify(value));
  writing ??= (async () => {
    while (pending.size) {
      const [next, text] = pending.entries().next().value!;
      pending.delete(next);
      try {
        await (text === null ? AsyncStorage.removeItem(next) : AsyncStorage.setItem(next, text));
        if (state.saveFailed) set({ saveFailed: false });
      } catch {
        set({ saveFailed: true });
      }
    }
    writing = null;
  })();
}

const setRun = (run: race.Run) => {
  if (run === state.run) return;
  set({ run });
  save(KEYS.run, run);
  if (race.finished(run)) void stopTracking().catch(() => undefined);
};

function receive(points: race.TrackPoint[]) {
  const { run, track } = state;
  if (!points.length) return;
  const next = run ? race.addPoints(run, track, points) : track;
  set({ last: points[points.length - 1], track: next });
  if (next !== track) save(KEYS.track, next);
}

function removeVideo() {
  try {
    deleteVideo();
  } catch {
    // Kein Video da.
  }
}

async function resume() {
  const { run } = state;
  if (!run || race.finished(run) || !run.gps || run.simulated) {
    // Auch eine übrig gebliebene Aufzeichnung beenden.
    await stopTracking().catch(() => undefined);
    return;
  }
  try {
    await startTracking();
    // Wurde inzwischen gelöscht oder beendet, sofort wieder aufhören.
    if (!state.run || race.finished(state.run)) await stopTracking();
    set({ trackingFailed: false });
  } catch {
    set({ trackingFailed: true });
  }
}

function parseTrack(raw: string | null): race.TrackPoint[] {
  try {
    const data = JSON.parse(raw ?? '[]');
    return Array.isArray(data) ? data.filter((p) => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite)) : [];
  } catch {
    return [];
  }
}

function parseSetups(raw: string | null): Record<string, race.RaceSetup> {
  try {
    const entries = Object.entries(JSON.parse(raw ?? '{}') as Record<string, unknown>).map(([id, setup]) => [id, race.parseSetup(JSON.stringify(setup))] as const);
    return Object.fromEntries(entries.filter((e): e is [string, race.RaceSetup] => e[1] !== null));
  } catch {
    return {};
  }
}

const setSetups = (setups: RaceState['setups']) => {
  set({ setups });
  save(KEYS.setups, setups);
};

const ready = (async () => {
  OLD_KEYS.forEach((key) => void AsyncStorage.removeItem(key).catch(() => undefined));
  onPoints((points) => void ready.then(() => receive(points)));
  const [setup, setups, run, track] = await Promise.all(Object.values(KEYS).map((key) => AsyncStorage.getItem(key).catch(() => null)));
  set({
    loaded: true,
    setup: race.parseSetup(setup) ?? state.setup,
    setups: parseSetups(setups),
    run: race.parseRun(run),
    track: parseTrack(track),
  });
  // Nach Absturz oder Neustart geht die Aufzeichnung von selbst weiter.
  await resume();
})();

/** Läufe aus früheren Versionen gehören zum einzigen Rennen, das es damals gab. */
export const raceIdOf = (run: race.Run) => run.race ?? '1/race';
export const setupOf = ({ setups, setup }: Pick<RaceState, 'setups' | 'setup'>, id: string): race.RaceSetup => setups[id] ?? setup;

export const raceActions = {
  setSetup(id: string, setup: race.RaceSetup) {
    setSetups({ ...state.setups, [id]: setup });
    // Das nächste Rennen beginnt mit denselben Teams, aber auf der Standardroute.
    const { course: _course, ...teams } = setup;
    set({ setup: teams });
    save(KEYS.setup, teams);
  },
  /** Das Rennen ist im roten Faden an einen anderen Tag gewandert. */
  moveSetup(from: string, to: string) {
    const { [from]: setup, ...rest } = state.setups;
    if (setup) setSetups({ ...rest, [to]: setup });
    if (state.run && raceIdOf(state.run) === from) setRun({ ...state.run, race: to });
  },
  /** Vergisst Einstellungen von Rennen, die es nicht mehr gibt. */
  keepSetups(ids: string[]) {
    const entries = Object.entries(state.setups).filter(([id]) => ids.includes(id));
    if (entries.length < Object.keys(state.setups).length) setSetups(Object.fromEntries(entries));
  },
  async start(options: Pick<race.Run, 'phase' | 'team' | 'gps' | 'simulated'> & { race: string }) {
    if (state.run) return;
    set({ track: [], last: null });
    save(KEYS.track, null);
    removeVideo();
    setRun(race.newRun(setupOf(state, options.race), options, Date.now()));
    await resume();
  },
  arrive(index: number, distance: number | null, forced: boolean) {
    if (state.run) setRun(race.arrive(state.run, index, Date.now(), distance, forced));
  },
  undoArrival(index: number) {
    if (!state.run) return;
    const ended = race.finished(state.run);
    setRun(race.undoArrival(state.run, index));
    // Am Zielort hat die Aufzeichnung schon aufgehört.
    if (ended) void resume();
  },
  finishRecording(index: number) {
    if (state.run) setRun(race.finishRecording(state.run, index, Date.now()));
  },
  /** Löscht Lauf, Weg und Video auf diesem Handy. Die Teams bleiben. */
  clearRun() {
    void stopTracking().catch(() => undefined);
    set({ run: null, track: [], last: null, trackingFailed: false });
    save(KEYS.run, null);
    save(KEYS.track, null);
    removeVideo();
  },
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useRace = () => useSyncExternalStore(subscribe, () => state, () => state);

/** Erzeugt beim Ausprobieren den erfundenen Weg. */
export function useSimulation() {
  const { run } = useRace();
  useEffect(() => {
    if (!run?.simulated || race.finished(run)) return;
    const timer = setInterval(() => {
      const point = race.simulatedPoint(run, Date.now());
      if (point) receive([point]);
    }, 500);
    return () => clearInterval(timer);
  }, [run]);
}
