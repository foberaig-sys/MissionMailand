import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as race from './race';

const T = 1_800_000_000_000;
const place = (name: string, lat: number, lon: number): race.Place => ({ name, lat, lon });
const setup: race.RaceSetup = {
  start: place('Start', 45.4642, 9.19),
  finish: place('Ziel', 45.4705, 9.21),
  teams: [
    { name: 'Rot', players: [0, 2, 4], stops: [place('A', 45.4705, 9.1795), place('B', 45.4781, 9.1727), place('C', 45.4521, 9.1763)] },
    { name: '', players: [1, 3, 5], stops: [place('D', 45.46, 9.2), null, place('F', 45.45, 9.21)] },
  ],
};
const options = { phase: 'real', team: 0, gps: true, simulated: false } as const;
const min = 60_000;

test('Vorbereitung: meldet Fehlendes und übersteht Teilen und Einfügen', () => {
  assert.deepEqual(race.missing(setup), ['Team 2: 1 Station']);
  assert.equal(race.missing(race.emptySetup()).length, 4);
  assert.deepEqual(race.parseSetup(JSON.stringify(setup)), setup);
  assert.deepEqual(race.parseSetup(`Hier: ${JSON.stringify(setup)} Bis gleich!`), setup);
  assert.equal(race.parseSetup('Quatsch'), null);
  assert.deepEqual([race.personName({ ...setup, names: ['A', 'B'] }, ['', 'Ben'], 0), race.personName(setup, [], 5)], ['A', 'Person 6']);
  assert.equal(race.parseSetup('{"teams":[1]}'), null);
  const odd = race.parseSetup('{"teams":[{"players":[0,0,9,1]},{"players":[1,2],"stops":[{"name":"x","lat":400,"lon":0}]}]}')!;
  assert.deepEqual(odd.teams.map((t) => t.players), [[0, 1], [2]]);
  assert.equal(odd.teams[1].stops[0], null);
});

test('Ganzes Spiel: Uhr pausiert genau 1:30 je Aufnahme, Endzeit steht am Zielpunkt', () => {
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
  // Auch nach der dritten Station: Pause, dann weiter zum Zielpunkt.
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
  const a = setup.teams[0].stops[0]!;
  assert.equal(race.distanceTo(a, null, T), null);
  assert.equal(race.distanceTo(a, [T - 5 * min, a.lat, a.lon, 5], T), null);
  assert.equal(race.distanceTo(a, [T, a.lat, a.lon, 5], T), 0);
  const d = race.distanceM(setup.start!, a);
  assert.ok(d > 1000 && d < 1150, `${d}`);
});

test('Simulierter Weg erzeugt je Abschnitt eine Lücke; ohne GPS bleibt die Luftlinie', () => {
  let run = race.newRun(setup, { ...options, simulated: true }, T - race.COUNTDOWN_MS);
  let track: race.TrackPoint[] = [];
  let now = T;
  for (let i = 0; i < race.LEG_COUNT; i++) {
    for (; now < race.legStart(run, i) + 21_000; now += 500) {
      const point = race.simulatedPoint(setup, run, now);
      if (point) track = race.addPoints(run, track, [point]);
    }
    assert.ok(race.distanceTo(race.targetsOf(setup, 0)[i], track[track.length - 1], now)! < 5);
    run = race.arrive(run, i, now, 0, false);
    run = race.finishRecording(run, i, now + 1000);
  }
  const legs = race.legSegments(setup, run, track);
  assert.equal(legs.length, 4);
  for (const leg of legs) assert.equal(leg.filter((s) => s.gap).length, 1);
  assert.deepEqual(race.legSegments(setup, run, []).map((l) => l.map((s) => s.gap)), [[true], [true], [true], [true]]);
});

test('Zeiten und Entfernungen lesbar', () => {
  assert.deepEqual([5000, 65_000, 3_725_000].map(race.formatTime), ['0:05', '1:05', '1:02:05']);
  assert.deepEqual([47, 1240].map(race.formatDistance), ['50 m', '1,2 km']);
});
