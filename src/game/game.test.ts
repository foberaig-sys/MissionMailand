import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAYS, EVENTS, MISSIONS, REPLACEMENTS } from './content';
import * as game from './game';

const entry = (player: number, event: string): game.LogEntry => ({ id: `${player}-${event}`, player, event });

test('Jeder Platz bekommt über die Reise je eine leichte, mittlere und schwere Mission, keine doppelt', () => {
  const state = game.emptyState();
  const seen = new Set<string>();
  for (let player = 0; player < 6; player++) {
    const levels = DAYS.map((_, day) => {
      const { text } = game.missionFor(state, player, day);
      seen.add(text);
      return MISSIONS.findIndex((level) => level.includes(text));
    });
    assert.deepEqual(levels.sort(), [0, 1, 2]);
  }
  assert.equal(seen.size, 18);
});

test('Nur schwere Missionen zählen 2 Punkte', () => {
  const state = game.emptyState();
  assert.equal(game.missionFor(state, 0, 0).points, 1);
  assert.equal(game.missionFor(state, 0, 2).points, 2);
  assert.equal(game.missionFor(state, 2, 0).points, 2);
});

test('Tausch gilt nur für diesen Platz und Tag und zählt 1 Punkt', () => {
  const state = { ...game.emptyState(), swaps: { 2: 0 } };
  assert.deepEqual(game.missionFor(state, 2, 0), { text: REPLACEMENTS[2], points: 1, swapped: true });
  assert.equal(game.missionFor(state, 2, 1).swapped, false);
  assert.equal(game.missionFor(state, 1, 0).swapped, false);
});

test('Missionen öffnen genau um Mitternacht', () => {
  assert.equal(game.isOpen(0, new Date(2026, 11, 29, 23, 59, 59)), false);
  assert.equal(game.isOpen(0, new Date(2026, 11, 30)), true);
  assert.equal(game.currentDay(new Date(2026, 11, 27)), 0);
  assert.equal(game.currentDay(new Date(2026, 11, 31, 12)), 1);
  assert.equal(game.currentDay(new Date(2027, 0, 1)), 2);
  assert.equal(game.currentDay(new Date(2027, 0, 5)), 2);
});

test('Obergrenze: 3 je Challenge, 4 bei Missionen, auch im Minus', () => {
  const missions = [entry(0, 'mission-2'), entry(0, 'mission-2'), entry(0, 'mission-1')];
  assert.equal(game.totalScore(missions, 0), 4);
  const tour = [entry(0, 'tour-1'), entry(0, 'tour-2')];
  assert.equal(game.totalScore(tour, 0), 3);
  const cursed = [entry(0, 'object-midnight'), entry(0, 'object-midnight')];
  assert.equal(game.totalScore(cursed, 0), -3);
  assert.equal(game.totalScore([...missions, ...tour, ...cursed], 0), 4);
  assert.equal(game.totalScore(missions, 1), 0);
});

test('effectOf meldet, was an der Grenze wirklich gezählt wird', () => {
  const log = [entry(0, 'mission-2'), entry(0, 'mission-1')];
  assert.equal(game.effectOf(log, 0, 'mission-2'), 1);
  assert.equal(game.effectOf(log, 0, 'expose-right'), 1);
  assert.equal(game.effectOf([entry(0, 'tour-1')], 0, 'tour-3'), 0);
});

test('Rangliste sortiert und teilt Plätze bei Gleichstand', () => {
  const rows = game.standings([entry(3, 'tour-1'), entry(1, 'expose-right'), entry(4, 'expose-right'), entry(0, 'word-most')]);
  assert.deepEqual(rows.map((r) => [r.player, r.rank]), [[3, 1], [1, 2], [4, 2], [2, 4], [5, 4], [0, 6]]);
});

test('Gespeicherter Stand übersteht Speichern und Laden, Defektes fällt weg', () => {
  const state: game.GameState = { names: ['A', '', '', '', '', 'F'], log: [entry(5, 'who-1')], swaps: { 5: 0 } };
  assert.deepEqual(game.parseState(JSON.stringify(state)), state);
  assert.deepEqual(game.parseState(null), game.emptyState());
  assert.deepEqual(game.parseState('{kaputt'), game.emptyState());
  assert.deepEqual(
    game.parseState(JSON.stringify({ names: 'x', log: [null, entry(9, 'who-1'), entry(0, 'gibtsnicht')], swaps: { 9: 0, 1: 7 } })),
    game.emptyState(),
  );
});

test('Eintrags-Kennungen sind eindeutig', () => {
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
});
