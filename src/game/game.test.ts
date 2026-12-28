import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAYS, EVENTS, LAST_DAY_MISSIONS, MISSIONS, REPLACEMENTS, TEST_MISSIONS, TEST_REPLACEMENT } from './content';
import * as game from './game';
import * as plan from './plan';

const before = new Date(2026, 11, 28);
const during = new Date(2026, 11, 31);
const missionDays = [0, 1, 2];
const real = () => game.startGame(game.emptyState());

const entry = (player: number, event: string, day = 0): game.LogEntry => ({ id: `${player}-${event}`, player, event, day });

test('Jeder Platz bekommt über die Reise je eine leichte, mittlere und schwere Mission, keine doppelt', () => {
  const state = real();
  const seen = new Set<string>();
  for (let player = 0; player < 6; player++) {
    const levels = missionDays.map((day) => {
      const { text } = game.missionFor(state, player, day);
      seen.add(text);
      return MISSIONS.findIndex((level) => level.includes(text));
    });
    assert.deepEqual(levels.sort(), [0, 1, 2]);
  }
  assert.equal(seen.size, 18);
  for (let player = 0; player < 6; player++) {
    const last = game.missionFor(state, player, 3);
    assert.equal(last.points, 1);
    seen.add(last.text);
  }
  assert.equal(seen.size, 24);
});

test('Nur schwere Missionen zählen 2 Punkte', () => {
  const state = real();
  assert.equal(game.missionFor(state, 0, 0).points, 1);
  assert.equal(game.missionFor(state, 0, 2).points, 2);
  assert.equal(game.missionFor(state, 2, 0).points, 2);
});

test('Tausch gilt nur für diesen Platz und Tag und zählt 1 Punkt', () => {
  const state = { ...real(), swaps: { 2: 0 } };
  assert.deepEqual(game.missionFor(state, 2, 0), { text: REPLACEMENTS[2], points: 1, swapped: true });
  assert.equal(game.missionFor(state, 2, 1).swapped, false);
  assert.equal(game.missionFor(state, 1, 0).swapped, false);
});

test('Missionen öffnen genau um Mitternacht', () => {
  assert.equal(game.isOpen(real(), 0, new Date(2026, 11, 29, 23, 59, 59)), false);
  assert.equal(game.isOpen(real(), 0, new Date(2026, 11, 30)), true);
  assert.equal(game.currentDay(new Date(2026, 11, 27)), 0);
  assert.equal(game.currentDay(new Date(2026, 11, 31, 12)), 1);
  assert.equal(game.currentDay(new Date(2027, 0, 1)), 2);
  assert.equal(game.currentDay(new Date(2027, 0, 5)), 3);
});

test('Maximum je Challenge, im Plus und im Minus', () => {
  const missions = [entry(0, 'mission-2'), entry(0, 'mission-2'), entry(0, 'mission-1')];
  assert.equal(game.totalScore(missions, 0), 4);
  const tour = [entry(0, 'race-win'), entry(0, 'race-win')];
  assert.equal(game.totalScore(tour, 0), 1);
  const cursed = Array(4).fill(entry(0, 'object-dinner'));
  assert.equal(game.totalScore(cursed, 0), -3);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'word-most')), 0), -3);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'expose-right')), 0), 3);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'expose-wrong')), 0), -3);
  assert.equal(game.totalScore([...missions, ...tour, ...cursed], 0), 2);
  assert.equal(game.totalScore(missions, 1), 0);
  const capped = (log: game.LogEntry[]) => game.categoryScores(log, 0).filter((c) => c.capped).map((c) => c.id);
  assert.deepEqual(capped([]), []);
  assert.deepEqual(capped([...missions, ...cursed]), ['mission', 'object']);
});

test('effectOf meldet, was an der Grenze wirklich gezählt wird', () => {
  const log = [entry(0, 'mission-2'), entry(0, 'mission-1')];
  assert.equal(game.effectOf(log, 0, 'mission-2'), 1);
  assert.equal(game.effectOf(log, 0, 'expose-right'), 1);
  assert.equal(game.effectOf([entry(0, 'race-win')], 0, 'race-win'), 0);
});

test('Punkte in Worten', () => {
  assert.deepEqual([-2, -1, 0, 1, 2].map(game.pointsLabel), ['−2 Punkte', '−1 Punkt', '0 Punkte', '1 Punkt', '2 Punkte']);
});

test('Rangliste sortiert und teilt Plätze bei Gleichstand', () => {
  const rows = game.standings([entry(3, 'mission-2'), entry(1, 'expose-right'), entry(4, 'expose-right'), entry(0, 'word-most')]);
  assert.deepEqual(rows.map((r) => [r.player, r.rank]), [[3, 1], [1, 2], [4, 2], [2, 4], [5, 4], [0, 6]]);
});

test('Gespeicherter Stand übersteht Speichern und Laden, Defektes fällt weg', () => {
  const state: game.GameState = {
    phase: 'real',
    names: ['A', '', '', '', '', 'F'],
    log: [entry(5, 'race-win')],
    swaps: { 5: 0 },
    pins: { 5: '0123' },
    pinFails: { 1: { count: 2, lockedUntil: 0 } },
    pinResets: [{ player: 2, at: 5 }],
    done: { '0/mission/draw/0': {}, '0/mission/reveal/1': { outcome: 'exposed', players: [2] }, '1/word/end': { skipped: true } },
    words: { 1: { word: 'super', counts: [0, 1, 0, 0, 0, 2], origin: { by: 'votes', count: 2, lot: true } } },
    ballots: { 3: { words: ['a', 'b', 'c', 'd', 'e', 'f'], votes: [1, 0, null, null, null, null] } },
    side: ['who-late'],
  };
  assert.deepEqual(game.parseState(JSON.stringify(state), before), state);
  assert.deepEqual(game.parseState(null, before), game.emptyState());
  assert.deepEqual(game.parseState('{kaputt', before), game.emptyState());
  const broken = {
    names: 'x',
    log: [null, entry(9, 'race-win'), entry(0, 'wisdom-1')],
    swaps: { 9: 0, 1: 7 },
    pins: { 0: '12', 1: 1234, 9: '1234' },
    pinFails: { 0: null },
    pinResets: [null, { player: 9, at: 1 }],
    done: { x: null },
    words: { 9: { word: 'x' }, 1: null },
    ballots: { 9: { words: [], votes: [] }, 1: null, 3: { words: 'x' } },
    side: [3],
  };
  assert.deepEqual(game.parseState(JSON.stringify(broken), before), game.emptyState());
});

test('Stände der ersten Version: vor der Reise Test, danach echt', () => {
  const old = JSON.stringify({ names: [], log: [entry(0, 'race-win')], swaps: {} });
  assert.equal(game.parseState(old, before).phase, 'test');
  assert.equal(game.parseState(old, during).phase, 'real');
  assert.equal(game.parseState(old, during).log.length, 1);
});

test('Testmodus: alles offen, aber keine echte Mission sichtbar', () => {
  const secret = new Set([...MISSIONS.flat(), ...REPLACEMENTS, ...LAST_DAY_MISSIONS]);
  for (let player = 0; player < 6; player++) {
    DAYS.forEach((_, day) => {
      const state = game.emptyState();
      assert.equal(game.isOpen(state, day, before), true);
      assert.equal(game.isOpen(real(), day, before), false);
      const { text } = game.missionFor(state, player, day);
      assert.ok(TEST_MISSIONS.includes(text) && !secret.has(text));
      assert.equal(game.missionFor({ ...state, swaps: { [player]: day } }, player, day).text, TEST_REPLACEMENT);
    });
  }
});

test('Spielstart behält nur die Namen', () => {
  const tested = { ...game.setPin(game.emptyState(), 0, '1111'), names: ['A', 'B', 'C', 'D', 'E', 'F'], swaps: { 0: 0 }, log: [entry(0, 'race-win')] };
  assert.deepEqual(game.startGame(tested), { ...game.emptyState(), phase: 'real', names: tested.names });
});

test('PIN: einmal festlegen, prüfen, sperren, löschen', () => {
  let state = game.setPin(real(), 0, '1234');
  assert.equal(game.setPin(state, 0, '9999').pins[0], '1234');
  assert.equal(game.setPin(state, 1, '12').pins[1], undefined);
  assert.equal(game.checkPin(state, 0, '1234', 0).ok, true);
  assert.equal(game.checkPin(state, 1, '1234', 0).ok, false);
  for (let i = 0; i < game.MAX_PIN_FAILS; i++) {
    assert.equal(game.pinLockLeft(state, 0, 1000), 0);
    state = game.checkPin(state, 0, '0000', 1000).state;
  }
  assert.equal(game.pinLockLeft(state, 0, 1000), game.PIN_LOCK_MS);
  assert.equal(game.checkPin(state, 0, '1234', 2000).ok, false);
  const later = game.checkPin(state, 0, '1234', 1000 + game.PIN_LOCK_MS);
  assert.equal(later.ok, true);
  assert.deepEqual(later.state.pinFails, {});
  const forgotten = game.forgetPin(state, 0, 7);
  assert.equal(forgotten.pins[0], undefined);
  assert.deepEqual(forgotten.pinResets, [{ player: 0, at: 7 }]);
});

test('Eintrags-Kennungen sind eindeutig', () => {
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
});

const complete = (state: game.GameState, step: plan.Step, result: game.StepResult = {}) => plan.completeStep(state, step, result);
const finishDay = (state: game.GameState, day: number) => plan.daySteps(day).reduce((s, step) => complete(s, step), state);

test('Schritt-Kennungen sind eindeutig, vier Tage sind geplant', () => {
  assert.equal(plan.PLAN.length, DAYS.length);
  const ids = DAYS.flatMap((_, day) => plan.daySteps(day)).map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('Zeitplan: zehn Challenges, über die Reise durchnummeriert', () => {
  assert.deepEqual(plan.PLAN, [
    ['mission', 'object'],
    ['mission', 'race', 'word'],
    ['mission', 'object'],
    ['mission', 'word', 'final'],
  ]);
  DAYS.forEach((_, day) => assert.deepEqual([...new Set(plan.daySteps(day).map((s) => s.kind))].sort(), [...plan.PLAN[day]].sort()));
  assert.deepEqual(plan.ALL_CHALLENGES.map((c) => c.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('Anleitung nennt Challenge und Person', () => {
  let state = real();
  const morning = new Date(2026, 11, 30, 9);
  const position = () => {
    const guide = plan.nextStep(state, morning);
    return guide.status === 'step' ? plan.stepPosition(guide.step) : guide.status;
  };
  assert.equal(position(), 'Challenge 1 von 10 · Person 1 von 6');
  const draw = plan.partSteps(0, 'mission', 'draw');
  state = complete(complete(state, draw[0]), draw[1]);
  assert.equal(position(), 'Challenge 1 von 10 · Person 3 von 6');
  assert.equal(plan.stepPosition(plan.partSteps(1, 'race', 'all')[0]), 'Challenge 4 von 10 · Alle zusammen');
  state = finishDay(state, 0);
  assert.deepEqual(plan.nextStep(state, morning), { status: 'wait', day: 1 });
});

test('Mission und Wort bleiben neben anderen Schritten erreichbar', () => {
  const [draw] = plan.partSteps(1, 'mission', 'draw');
  const [start] = plan.partSteps(1, 'word', 'start');
  const [race] = plan.partSteps(1, 'race', 'all');
  assert.deepEqual(plan.alongside(real(), draw), ['word']);
  assert.deepEqual(plan.alongside(real(), start), ['mission']);
  assert.deepEqual(plan.alongside(real(), race), ['mission', 'word']);
  assert.deepEqual(plan.alongside(finishDay(real(), 1), race), []);
});

test('Reste vom Vorabend kommen bis Mittag zuerst dran', () => {
  const kindAt = (now: Date) => {
    const guide = plan.nextStep(real(), now);
    return guide.status === 'step' ? `${guide.step.day} ${guide.step.part}` : guide.status;
  };
  assert.equal(kindAt(new Date(2026, 11, 31, 0, 5)), '0 reveal');
  assert.equal(kindAt(new Date(2026, 11, 31, 13)), '1 draw');
});

test('Verbotenes Wort zählt Verstöße', () => {
  let state = plan.setWord(real(), 1, ' super ');
  assert.deepEqual(plan.mostViolations(state, 1), []);
  state = plan.countViolation(plan.countViolation(state, 1, 2, 1), 1, 4, 1);
  assert.deepEqual(plan.mostViolations(state, 1), [2, 4]);
  state = plan.countViolation(plan.countViolation(state, 1, 2, -1), 1, 2, -1);
  assert.deepEqual(state.words[1], { word: 'super', counts: [0, 0, 0, 0, 1, 0] });
  assert.equal(plan.countViolation(state, 3, 0, 1), state);
});

test('Im Test führt die Anleitung durch alle vier Tage bis zum Ende', () => {
  let state = game.emptyState();
  const days: number[] = [];
  for (let i = 0; i < 200; i++) {
    const guide = plan.nextStep(state, before);
    if (guide.status !== 'step') {
      assert.equal(guide.status, 'end');
      break;
    }
    days.push(guide.step.day);
    state = complete(state, guide.step);
  }
  assert.deepEqual([...new Set(days)], [0, 1, 2, 3]);
});

test('Schritte tragen Punkte ein, ersetzen und nehmen sie zurück', () => {
  let state = real();
  const reveal = plan.partSteps(0, 'mission', 'reveal');
  state = complete(state, reveal[2], { outcome: 'done' }); // Platz 3 hat am ersten Tag die schwere
  state = complete(state, reveal[0], { outcome: 'done' });
  state = complete(state, reveal[1], { outcome: 'exposed', players: [4] });
  assert.deepEqual([0, 1, 2, 4].map((p) => game.totalScore(state.log, p)), [1, 0, 2, 1]);
  state = complete(state, reveal[2], { outcome: 'failed' });
  assert.equal(game.totalScore(state.log, 2), 0);
  state = plan.undoStep(state, reveal[1].id);
  assert.equal(game.totalScore(state.log, 4), 0);
  assert.equal(state.done[reveal[1].id], undefined);
  state = complete(state, plan.partSteps(1, 'race', 'all')[0], { players: [5, 3, 1] });
  assert.deepEqual([5, 3, 1].map((p) => game.totalScore(state.log, p)), [1, 1, 1]);
  state = complete(state, plan.partSteps(1, 'word', 'end')[0], { players: [3, 5] });
  assert.deepEqual([3, 5].map((p) => game.totalScore(state.log, p)), [0, 0]);
  assert.equal(new Set(state.log.map((x) => x.id)).size, state.log.length);
});

test('Tagespunkte ergeben zusammen immer den Gesamtstand, auch am Maximum', () => {
  const log = [entry(0, 'mission-2', 2), entry(0, 'mission-2', 0), entry(0, 'mission-1', 1), entry(0, 'object-dinner', 0), entry(0, 'race-win', 1), entry(0, 'race-win', 3)];
  const days = DAYS.map((_, day) => game.dayScore(log, 0, day));
  assert.deepEqual(days, [1, 2, 1, 0]);
  assert.equal(days.reduce((a, b) => a + b), game.totalScore(log, 0));
});
