import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_THEMES } from '../game/themes';
import * as race from './race';
import { ROUTES, TEST_ROUTE } from './routes';

const T = 1_800_000_000_000;
const setup: race.RaceSetup = {
  teams: [
    { name: 'Rot', players: [0, 2, 4] },
    { name: '', players: [1, 3, 5] },
  ],
};
const [routeA, routeB] = ROUTES;
const options = { phase: 'real', team: 0, gps: true, simulated: false } as const;
const min = 60_000;

test('Teams überstehen Teilen und Einfügen, alte Orte darin zählen nicht', () => {
  assert.deepEqual(race.parseSetup(`Hier: ${JSON.stringify(setup)} Bis gleich!`), setup);
  const old = { ...setup, start: { name: 'x', lat: 1, lon: 1 }, teams: setup.teams.map((t) => ({ ...t, stops: [null, null, null] })) };
  assert.deepEqual(race.parseSetup(JSON.stringify(old)), setup);
  assert.equal(race.parseSetup('Quatsch'), null);
  assert.equal(race.parseSetup('{"teams":[1]}'), null);
  const odd = race.parseSetup('{"teams":[{"players":[0,0,9,1]},{"players":[1,2]}]}')!;
  assert.deepEqual(odd.teams.map((t) => t.players), [[0, 1], [2]]);
  assert.deepEqual([setup, race.emptySetup(), odd].map(race.teamsComplete), [true, true, false]);
  assert.deepEqual([0, 1].map((i) => race.teamName(setup, i)), ['Rot', 'Team B']);
  assert.deepEqual([race.personName({ ...setup, names: ['A', 'B'] }, ['', 'Ben'], 0), race.personName(setup, [], 5)], ['A', 'Person 6']);
});

test('Routen: je drei Stationen, gemeinsamer Start und Zielort, Probelauf verrät nichts', () => {
  assert.deepEqual(routeA.targets.map((p) => p.name), ['Teatro alla Scala', 'Castello Sforzesco', 'Ago, Filo e Nodo', 'Santa Maria delle Grazie']);
  assert.deepEqual(routeB.targets.map((p) => p.name), ['Colonne di San Lorenzo', 'Basilica di Sant’Ambrogio', 'Museo Leonardo da Vinci', 'Santa Maria delle Grazie']);
  assert.equal(routeA.start, routeB.start);
  assert.equal(routeA.targets[3], routeB.targets[3]);
  const names = ROUTES.flatMap((r) => [r.start, ...r.targets]).map((p) => p.name);
  assert.ok([TEST_ROUTE.start, ...TEST_ROUTE.targets].every((p) => !names.includes(p.name)));
  assert.equal(race.routeOf(race.newRun(setup, { ...options, team: 1, simulated: true }, T)), TEST_ROUTE);
});

test('Team B startet bei −2:00', () => {
  const run = race.newRun(setup, { ...options, team: 1 }, T - race.COUNTDOWN_MS);
  assert.deepEqual([T - 1000, T, T + 90_500, T + 3 * min].map((t) => race.formatTime(race.totalTime(run, t))), ['−2:00', '−2:00', '−0:30', '1:00']);
  assert.deepEqual(race.legTimes(run, T + min), [min]);
});

test('Ganzes Spiel: Uhr pausiert genau 1:30 je Aufnahme, Endzeit steht am Zielort', () => {
  let run = race.newRun(setup, options, T - race.COUNTDOWN_MS);
  assert.deepEqual([...run.guides].sort(), [0, 2, 4]);
  assert.deepEqual(race.stageOf(run, T - 1000), { kind: 'countdown', left: 1000 });
  assert.equal(race.totalTime(run, T - 1000), 0);
  assert.equal(race.arrive(run, 0, T - 1000, null, false), run);

  run = race.arrive(run, 0, T + 10 * min, 20, false);
  assert.equal(race.arrive(run, 0, T + 10 * min + 50, 20, false), run, 'doppeltes Tippen');
  assert.equal(race.arrive(run, 1, T + 10 * min + 50, 20, false), run, 'keine Station überspringen');
  assert.equal(race.totalTime(run, T + 11 * min), 10 * min);

  // Früh fertig: Ziel bleibt bis zum Ende der Pause verdeckt.
  run = race.finishRecording(run, 0, T + 11 * min);
  assert.equal(race.finishRecording(run, 0, T + 11 * min + 1), run);
  assert.deepEqual(race.stageOf(run, T + 11 * min), { kind: 'guide', index: 0, pauseLeft: 30_000, recorded: true });
  assert.deepEqual(race.stageOf(run, T + 11.5 * min), { kind: 'travel', index: 1 });
  assert.equal(race.totalTime(run, T + 12.5 * min), 11 * min);

  // Neu laden mitten im Spiel ändert nichts.
  run = race.parseRun(JSON.stringify(run))!;
  run = race.arrive(run, 1, T + 21.5 * min, 500, true);
  // Zu lange aufgenommen: Die Uhr läuft trotzdem weiter.
  assert.equal(race.stageOf(run, T + 25 * min).kind, 'guide');
  assert.equal(race.totalTime(run, T + 25 * min), 22 * min);
  run = race.finishRecording(run, 1, T + 25 * min);
  run = race.arrive(run, 2, T + 33 * min, null, false);
  // Auch nach der dritten Station: Pause, dann weiter zum Zielort.
  assert.equal(race.finished(run), false);
  run = race.finishRecording(run, 2, T + 34 * min);
  assert.deepEqual(race.stageOf(run, T + 34 * min), { kind: 'guide', index: 2, pauseLeft: 30_000, recorded: true });
  assert.deepEqual(race.stageOf(run, T + 34.5 * min), { kind: 'travel', index: 3 });
  run = race.arrive(run, 3, T + 39.5 * min, 10, false);
  assert.equal(race.finished(run), true);
  assert.equal(race.stageOf(run, T + 39.5 * min).kind, 'result');
  assert.equal(race.arrive(run, 3, T + 40 * min, 10, false), run);
  assert.deepEqual(race.legTimes(run, T + 99 * min), [10 * min, 10 * min, 10 * min, 5 * min]);
  assert.equal(race.totalTime(run, T + 99 * min), 35 * min);
  assert.deepEqual(run.arrivals.map((a) => !!a.forced), [false, true, false, false]);
});

test('Weg: ungenaue Punkte fallen weg, der Sprung nach der U-Bahn bleibt als Lücke', () => {
  const run = race.newRun(setup, options, T - race.COUNTDOWN_MS);
  const track = race.addPoints(run, [], [
    [T - 500, 45, 9, 5], // vor dem Start
    [T + 1000, 45.4642, 9.19, 8],
    [T + 6000, 45.4645, 9.1895, 8],
    [T + 9000, 45.5, 9.3, 900], // unterirdisch, nur Funkzelle
    [T + 8000, 45.4646, 9.1894, 8], // jünger als der letzte gute, älter als der ungenaue
    [T + 5000, 45.4644, 9.1896, 8], // verspätet
    [T + 6 * min, 45.4781, 9.1727, 30], // wieder an der Oberfläche
    [T + 6 * min + 5000, 45.4782, 9.1726, 10],
  ]);
  assert.equal(track.length, 5);
  assert.deepEqual(race.segments(track).map((s) => [s.gap, s.coords.length]), [[false, 3], [true, 2], [false, 2]]);
  assert.equal(race.addPoints(run, track, []), track);
  // Lange stehen bleiben ist keine Lücke.
  assert.equal(race.segments([[T, 45, 9, 5], [T + 10 * min, 45.0001, 9, 5]]).length, 1);
});

test('Entfernung nur mit aktuellem, genauem Standort', () => {
  const a = routeA.targets[0];
  assert.equal(race.distanceTo(a, null, T), null);
  assert.equal(race.distanceTo(a, [T - 5 * min, a.lat, a.lon, 5], T), null);
  assert.equal(race.distanceTo(a, [T, a.lat, a.lon, 5], T), 0);
  const d = race.distanceM(routeA.start, a);
  assert.ok(d > 400 && d < 440, `${d}`);
});

test('Simulierter Weg erzeugt je Abschnitt eine Lücke; ohne GPS bleibt die Luftlinie', () => {
  let run = race.newRun(setup, { ...options, simulated: true }, T - race.COUNTDOWN_MS);
  let track: race.TrackPoint[] = [];
  let now = T;
  for (let i = 0; i < race.legCount(run); i++) {
    for (; now < race.legStart(run, i) + 21_000; now += 500) {
      const point = race.simulatedPoint(run, now);
      if (point) track = race.addPoints(run, track, [point]);
    }
    assert.ok(race.distanceTo(TEST_ROUTE.targets[i], track[track.length - 1], now)! < 5);
    run = race.arrive(run, i, now, 0, false);
    run = race.finishRecording(run, i, now + 1000);
  }
  const legs = race.legSegments(run, track);
  assert.equal(legs.length, 4);
  for (const leg of legs) assert.equal(leg.filter((s) => s.gap).length, 1);
  assert.deepEqual(race.legSegments(run, []).map((l) => l.map((s) => s.gap)), [[true], [true], [true], [true]]);
});

const place = (name: string, i: number): race.Place => ({ name, lat: 45.46 + i / 1000, lon: 9.19 });
const own: race.Course = { own: true, start: place('Bar', 0), finish: place('', 9), stops: [[place('A1', 1), place('', 2)], [place('B1', 3), place('B2', 4)]], offsets: [60_000, 0], pause: 60_000 };

test('Eigene Route mit eigenen Zeiten; ein laufendes Rennen behält sie', () => {
  const custom = { ...setup, course: own };
  assert.deepEqual(race.routeFor(custom, 0)!.targets.map((p) => p.name), ['A1', 'Station 2', 'Ziel']);
  let run = race.newRun(custom, { ...options, race: '1/race~2' }, T - race.COUNTDOWN_MS);
  assert.deepEqual([race.legCount(run), race.stopCount(run), run.guides.length, race.totalTime(run, T)], [3, 2, 2, min]);
  run = race.finishRecording(race.arrive(run, 0, T + min, 5, false), 0, T + 2 * min);
  assert.deepEqual(race.stageOf(run, T + 2 * min), { kind: 'travel', index: 1 });
  assert.deepEqual(race.parseRun(JSON.stringify(run)), run);
  run = race.finishRecording(race.arrive(run, 1, T + 3 * min, 5, false), 1, T + 4 * min);
  run = race.arrive(run, 2, T + 5 * min, 5, false);
  assert.equal(race.finished(run), true);
  assert.equal(race.totalTime(run, T + 9 * min), 4 * min);
  assert.equal(race.legSegments(run, []).length, 3);
  // Der Probelauf bleibt bei den erfundenen Orten.
  assert.equal(race.routeOf(race.newRun(custom, { ...options, simulated: true }, T)), TEST_ROUTE);
  const old = race.newRun(setup, options, T);
  const { offset: _o, pause: _p, ...before } = old;
  assert.equal(race.totalTime(race.parseRun(JSON.stringify({ ...before, team: 1 }))!, T), -2 * min, 'Lauf aus der vorigen Version');
});

test('Anzahl der Stationen: Personen führen gleich oft, Fehlendes verhindert den Start', () => {
  const more = race.withStopCount(own, 7);
  assert.deepEqual([more.stops.map((l) => l.length), race.missingPlaces(more)], [[7, 7], 10]);
  assert.equal(race.routeFor({ ...setup, course: more }, 0), null);
  assert.equal(race.withStopCount(own, 99).stops[0].length, race.MAX_STOPS);
  assert.deepEqual(race.withoutStop(own, 0).stops.map((l) => l[0]!.name), ['', 'B2']);
  assert.equal(race.withStopCount(own, 0).stops[0].length, 1);
  const full = { ...own, stops: [0, 1].map(() => Array.from({ length: 6 }, (_, i) => place(`${i}`, i))) as race.Course['stops'] };
  const { guides } = race.newRun({ ...setup, course: full }, options, T);
  assert.deepEqual([0, 2, 4].map((p) => guides.filter((g) => g === p).length), [2, 2, 2]);
  assert.equal(race.missingPlaces(race.standardCourse()), 0);
});

test('Geteilt wird die eigene Route unleserlich, die Standardroute gar nicht', () => {
  const names = ['Älex', 'B', '', '', '', ''];
  const text = race.shareText({ ...setup, course: own }, names, ['red'], DEFAULT_THEMES);
  assert.ok(!text.includes('A1') && !text.includes('Bar'));
  assert.deepEqual(race.parseSetup(text), { ...setup, names, colors: ['red'], themes: DEFAULT_THEMES, course: own });
  assert.equal(JSON.parse(race.shareText({ ...setup, course: race.standardCourse() }, names, [], DEFAULT_THEMES)).course, undefined);
  assert.equal(race.parseSetup(JSON.stringify({ ...setup, course: { own: true, stops: 'x' } }))!.course, undefined);
  const odd = race.parseSetup(JSON.stringify({ ...setup, course: { own: true, stops: [[{ lat: 'x' }], []], pause: 5, offsets: [9e9] } }))!.course!;
  assert.deepEqual([odd.stops, odd.pause, odd.offsets], [[[null], [null]], race.MIN_PAUSE_MS, [race.MAX_OFFSET_MS, -2 * min]]);
});

test('Zeiten und Entfernungen lesbar', () => {
  assert.deepEqual([5000, 65_000, 3_725_000, -5000].map(race.formatTime), ['0:05', '1:05', '1:02:05', '−0:05']);
  assert.deepEqual([47, 1240].map(race.formatDistance), ['50 m', '1,2 km']);
});

test('Ankunft zurücknehmen: Die Uhr läuft weiter, als hätte niemand getippt', () => {
  const fresh = race.newRun(race.emptySetup(), { phase: 'real', team: 0, gps: false, simulated: false }, 0);
  const t = fresh.startAt;
  const min = 60_000;
  let run = race.arrive(fresh, 0, t + 5 * min, null, false);
  assert.equal(race.undoArrival(run, 1), run);
  assert.deepEqual(race.undoArrival(run, 0), fresh);
  assert.equal(race.totalTime(race.undoArrival(run, 0), t + 8 * min), race.totalTime(fresh, t + 8 * min));
  // Auch nach gemeldeter Aufnahme und aus dem Ergebnis heraus.
  for (let i = 0; i < race.stopCount(run); i++) {
    run = race.finishRecording(run, i, t + (i * 10 + 7) * min);
    const back = race.undoArrival(run, i);
    assert.deepEqual([back.arrivals.length, back.recorded.length, race.stageOf(back, t + (i * 10 + 9) * min).kind], [i, i, 'travel']);
    run = race.arrive(run, i + 1, t + (i * 10 + 15) * min, null, false);
  }
  assert.equal(race.finished(run), true);
  const last = run.arrivals.length - 1;
  assert.deepEqual(race.stageOf(race.undoArrival(run, last), t + 90 * min), { kind: 'travel', index: last });
});
