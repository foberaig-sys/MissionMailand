import assert from 'node:assert/strict';
import { test } from 'node:test';

import { alike, contrast, inkOn, isHex, toHex, toHsv } from './color';
import { COLORS, DAYS, EVENTS, EXTRA_MISSIONS, LAST_DAY_MISSIONS, MISSIONS, REPLACEMENTS, TEST_MISSIONS, TEST_REPLACEMENT, DEFAULT_PLAN } from './content';
import { bestTour, castVote, playerOf, submitWord } from './ballot';
import { questsFor, SIDEQUESTS } from './sidequests';
import * as themes from './themes';
import * as game from './game';
import * as plan from './plan';
import { newSeed } from './seed';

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
  const state = { ...real(), swaps: { 2: '0' } };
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
  assert.equal(game.totalScore(tour, 0), 2);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'race-win')), 0), 3);
  const cursed = Array(4).fill(entry(0, 'object-dinner'));
  assert.equal(game.totalScore(cursed, 0), -3);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'word-most')), 0), -3);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'expose-right')), 0), 3);
  assert.equal(game.totalScore(Array(5).fill(entry(0, 'expose-wrong')), 0), -3);
  assert.equal(game.totalScore([...missions, ...tour, ...cursed], 0), 3);
  assert.equal(game.totalScore(missions, 1), 0);
  const capped = (log: game.LogEntry[]) => game.categoryScores(log, 0).filter((c) => c.capped).map((c) => c.id);
  assert.deepEqual(capped([]), []);
  assert.deepEqual(capped([...missions, ...cursed]), ['mission', 'object']);
});

test('effectOf meldet, was an der Grenze wirklich gezählt wird', () => {
  const log = [entry(0, 'mission-2'), entry(0, 'mission-1')];
  assert.equal(game.effectOf(log, 0, 'mission-2'), 1);
  assert.equal(game.effectOf(log, 0, 'expose-right'), 1);
  assert.equal(game.effectOf(Array(3).fill(entry(0, 'race-win')), 0, 'race-win'), 0);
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
    seed: 77,
    phase: 'real',
    names: ['A', '', '', '', '', 'F'],
    colors: ['red', 'green', 'violet', 'orange', 'teal', 'blue'],
    plan: [['race', 'race~2'], [], ['object', 'mission'], ['word', 'final']],
    language: 'en',
    appearance: 'dark',
    log: [entry(5, 'race-win')],
    swaps: { 5: '0', 2: '1~2' },
    pins: { 5: '0123' },
    pinFails: { 1: { count: 2, lockedUntil: 0 } },
    pinResets: [{ player: 2, at: 5 }],
    done: { '0/mission/draw/0': {}, '0/mission/reveal/1': { outcome: 'exposed', players: [2] }, '1/word/end': { skipped: true } },
    words: { 1: { word: 'super', counts: [0, 1, 0, 0, 0, 2], origin: { by: 'votes', count: 2, lot: true } }, '1~2': { word: 'x', counts: [0, 0, 0, 0, 0, 0] } },
    ballots: { 3: { words: ['a', 'b', 'c', 'd', 'e', 'f'], votes: [1, 0, null, null, null, null] } },
    side: ['who-late'],
    themes: { mode: 'challenge', trip: 'food', each: { word: 'party', who: 'show' } },
    picked: { '0/3': 'italy', '1~2/0': 'mix' },
    ideas: { object: 'food/2' },
  };
  assert.deepEqual(game.parseState(JSON.stringify(state), before), state);
  assert.deepEqual(game.parseState(null, before), game.emptyState());
  assert.deepEqual(game.parseState('{kaputt', before), game.emptyState());
  const broken = {
    names: 'x',
    colors: ['red', 'red', 'violet', 'orange', 'teal', 'blue'],
    plan: [['race'], 'x'],
    language: 'fr',
    appearance: 'rosa',
    log: [null, entry(9, 'race-win'), entry(0, 'wisdom-1')],
    swaps: { 9: 0, 1: 7, 2: 'x' },
    pins: { 0: '12', 1: 1234, 9: '1234' },
    pinFails: { 0: null },
    pinResets: [null, { player: 9, at: 1 }],
    done: { x: null },
    words: { 9: { word: 'x' }, 1: null },
    ballots: { 9: { words: [], votes: [] }, 1: null, 3: { words: 'x' } },
    side: [3],
    themes: { mode: 'x', trip: 'y', each: { word: 'z', foo: 'food' } },
    picked: { '9/0': 'food', '1/9': 'food', '1/1': 'x', '1': 'food' },
    ideas: { object: 'food/99', final: 3 },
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
      assert.equal(game.missionFor({ ...state, swaps: { [player]: `${day}` } }, player, day).text, TEST_REPLACEMENT);
    });
  }
});

test('Spielstart behält nur die Namen', () => {
  const tested = { ...game.setPin(game.emptyState(), 0, '1111'), names: ['A', 'B', 'C', 'D', 'E', 'F'], swaps: { 0: '0' }, log: [entry(0, 'race-win')] };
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
const finishDay = (state: game.GameState, day: number) => plan.daySteps(state.plan, day).reduce((s, step) => complete(s, step), state);

test('Schritt-Kennungen sind eindeutig, vier Tage sind geplant', () => {
  assert.equal(DEFAULT_PLAN.length, DAYS.length);
  const ids = DAYS.flatMap((_, day) => plan.daySteps(DEFAULT_PLAN, day)).map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('Zeitplan: zehn Challenges, über die Reise durchnummeriert', () => {
  assert.deepEqual(DEFAULT_PLAN, [
    ['mission', 'object'],
    ['mission', 'word', 'race'],
    ['mission', 'object'],
    ['mission', 'word', 'final'],
  ]);
  const flow = (day: number) => [...new Set(plan.daySteps(DEFAULT_PLAN, day).map((s) => `${s.kind} ${s.part}`))];
  assert.deepEqual(DAYS.map((_, day) => flow(day)), [
    ['mission draw', 'mission reveal', 'object all'],
    ['mission draw', 'word start', 'race all', 'race tour', 'mission reveal', 'word end'],
    ['mission draw', 'mission reveal', 'object all'],
    ['mission draw', 'word start', 'mission reveal', 'word end', 'final all'],
  ]);
  assert.deepEqual(plan.allChallenges(DEFAULT_PLAN).map((c) => c.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('Anleitung nennt Challenge und Person', () => {
  let state = real();
  const morning = new Date(2026, 11, 30, 9);
  const position = () => {
    const guide = plan.nextStep(state, morning);
    return guide.status === 'step' ? plan.stepPosition(state.plan, guide.step) : guide.status;
  };
  assert.equal(position(), 'Challenge 1 von 10 · Person 1 von 6');
  const draw = plan.partSteps(0, 'mission', 'draw');
  state = complete(complete(state, draw[0]), draw[1]);
  assert.equal(position(), 'Challenge 1 von 10 · Person 3 von 6');
  assert.equal(plan.stepPosition(DEFAULT_PLAN, plan.partSteps(1, 'race', 'all')[0]), 'Challenge 5 von 10 · Alle zusammen');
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

test('Tabu zählt Verstöße', () => {
  let state = plan.setWord(real(), '1', ' super ');
  assert.deepEqual(plan.mostViolations(state, '1'), []);
  state = plan.countViolation(plan.countViolation(state, '1', 2, 1), '1', 4, 1);
  assert.deepEqual(plan.mostViolations(state, '1'), [2, 4]);
  state = plan.countViolation(plan.countViolation(state, '1', 2, -1), '1', 2, -1);
  assert.deepEqual(state.words[1], { word: 'super', counts: [0, 0, 0, 0, 1, 0] });
  assert.equal(plan.countViolation(state, '3', 0, 1), state);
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
  const log = [entry(0, 'mission-2', 2), entry(0, 'mission-2', 0), entry(0, 'mission-1', 1), entry(0, 'object-dinner', 0), entry(0, 'race-win', 1), entry(0, 'mission-1', 3)];
  const days = DAYS.map((_, day) => game.dayScore(log, 0, day));
  assert.deepEqual(days, [1, 2, 1, 0]);
  assert.equal(days.reduce((a, b) => a + b), game.totalScore(log, 0));
});

test('Das Team überspringt eine ganze Challenge und nimmt sie wieder auf', () => {
  const [first] = plan.partSteps(0, 'mission', 'draw');
  let state = plan.skipChallenge(complete(real(), first), 0, 'mission');
  assert.equal(plan.challengeProgress(state, 0, 'mission').complete, true);
  assert.equal(plan.challengeSkipped(state, 0, 'mission'), true);
  assert.deepEqual(state.done[first.id], {}, 'Gespieltes bleibt');
  assert.equal(state.log.length, 0);
  state = plan.resumeChallenge(state, 0, 'mission');
  assert.deepEqual(state.done, { [first.id]: {} });
  assert.equal(plan.challengeSkipped(finishDay(real(), 0), 0, 'mission'), false);
});

test('Roter Faden: beliebig oft hinzufügen, verschieben, entfernen', () => {
  assert.deepEqual(plan.addable(DEFAULT_PLAN), ['mission', 'object', 'race', 'word'], 'nur das Finale gibt es einmal');
  assert.ok(plan.addable(plan.withoutChallenge(DEFAULT_PLAN, 3, 'final')).includes('final'));
  const twice = plan.withChallenge(plan.withChallenge(DEFAULT_PLAN, 1, 'race'), 1, 'race');
  assert.deepEqual(twice[1], ['mission', 'word', 'race', 'race~2', 'race~3']);
  assert.deepEqual(plan.withChallenge(plan.withoutChallenge(twice, 1, 'race'), 1, 'race')[1], ['mission', 'word', 'race~2', 'race~3', 'race'], 'freie Nummer');
  assert.deepEqual(plan.moveChallenge(twice, 1, 'race~3', 1, 0), { plan: [twice[0], ['race~3', 'mission', 'word', 'race', 'race~2'], twice[2], twice[3]], slot: 'race~3' });
  const other = plan.moveChallenge(twice, 1, 'race~3', 0, 1);
  assert.deepEqual([other.slot, other.plan[0], other.plan[1].length], ['race', ['mission', 'race', 'object'], 4]);
  assert.equal(plan.moveChallenge(DEFAULT_PLAN, 0, 'mission', 1, 0).slot, 'mission~2', 'neben die vorhandene');
  assert.deepEqual(plan.nudgeChallenge(DEFAULT_PLAN, 1, 'mission', -1), { ...plan.moveChallenge(DEFAULT_PLAN, 1, 'mission', 0, 2), day: 0 });
  assert.equal(plan.nudgeChallenge(DEFAULT_PLAN, 0, 'mission', -1), null);
  assert.equal(plan.nudgeChallenge(DEFAULT_PLAN, 3, 'final', 1), null);
  assert.deepEqual(['race', 'race~2'].map((slot) => plan.challengeTitle(twice, 1, slot as plan.Slot)), ['The Race 1', 'The Race 2']);
  assert.equal(plan.challengeTitle(DEFAULT_PLAN, 1, 'race'), 'The Race');
  assert.deepEqual(game.parsePlan([['race', 'race', 'x', 'race~2'], ['race~0'], ['final'], ['final']]), [['race', 'race~2'], [], ['final'], []]);
  assert.equal(game.parsePlan([['mission', 'object'], ['mission', 'race', 'word'], ['mission', 'object'], ['mission', 'word', 'final']]), DEFAULT_PLAN, 'früherer Standard');
});

test('Reihenfolge im Faden bestimmt den Ablauf, Runden derselben Art folgen aufeinander', () => {
  const flow = (...slots: plan.Slot[]) => [...new Set(plan.daySteps([slots], 0).map((s) => `${s.slot} ${s.part}`))];
  assert.deepEqual(flow('mission', 'object', 'race'), ['mission draw', 'object all', 'race all', 'race tour', 'mission reveal']);
  assert.deepEqual(flow('mission', 'race', 'mission~2', 'object'), ['mission draw', 'race all', 'race tour', 'mission reveal', 'mission~2 draw', 'mission~2 reveal', 'object all']);
  assert.deepEqual(flow('race', 'word', 'race~2', 'word~2'), ['race all', 'race tour', 'word start', 'race~2 all', 'race~2 tour', 'word end', 'word~2 start', 'word~2 end']);
  const state = { ...real(), plan: [['race', 'mission', 'mission~2'], [], [], []] } as game.GameState;
  const [first] = plan.partSteps(0, 'mission', 'draw');
  const [second] = plan.partSteps(0, 'mission~2', 'draw');
  assert.deepEqual([first, second].map((s) => plan.stepWhen(state.plan, s)), ['Danach', 'Danach']);
  assert.equal(plan.stepWhen(DEFAULT_PLAN, plan.partSteps(1, 'word', 'start')[0]), 'Am Morgen');
  assert.deepEqual(plan.alongside(state, plan.partSteps(0, 'race', 'all')[0]), ['mission'], 'die zweite Runde wartet');
  assert.notEqual(first.id, second.id);
});

test('Zusätzliche Missionen am selben Tag: neu, für jeden eine andere, 1 Punkt', () => {
  const texts = DAYS.flatMap((_, day) => Array.from({ length: 6 }, (_, p) => game.missionFor(real(), p, day, 'mission~2')));
  assert.equal(new Set(texts.map((m) => m.text)).size, EXTRA_MISSIONS.length);
  assert.ok(texts.every((m) => m.points === 1 && !MISSIONS.flat().includes(m.text) && !LAST_DAY_MISSIONS.includes(m.text) && !REPLACEMENTS.includes(m.text)));
  assert.notEqual(game.missionFor(real(), 0, 0, 'mission~3').text, game.missionFor(real(), 0, 0, 'mission~2').text);
  assert.ok(TEST_MISSIONS.includes(game.missionFor(game.emptyState(), 0, 0, 'mission~2').text));
  const swapped = { ...real(), swaps: { 0: '0~2' } };
  assert.deepEqual([game.missionFor(swapped, 0, 0).swapped, game.missionFor(swapped, 0, 0, 'mission~2').swapped], [false, true]);
});

test('Farben: 15 zur Auswahl, keine doppelt', () => {
  assert.equal(new Set(COLORS.map((c) => c.id)).size, 15);
  const state = game.setColor(real(), 0, 'pink');
  assert.equal(game.colorOf(state, 0).name, 'Rosa');
  assert.equal(game.setColor(state, 1, 'pink'), state);
  assert.equal(game.setColor(state, 1, 'gibtsnicht'), state);
  assert.equal(game.setColor(state, 1, 'blue').colors[1], 'blue', 'die alte Farbe ist wieder frei');
  assert.deepEqual(game.startGame(state).colors, state.colors);
});

test('Tagespunkte: Die Einträge ergeben zusammen den Tag, auch am Maximum', () => {
  const events = [...EVENTS, ...EVENTS, ...EVENTS];
  const log = events.map((e, i) => ({ id: `${i}`, player: i % 2, event: e.id, day: (i * 7) % DAYS.length }));
  for (const day of DAYS.keys()) {
    const effects = game.dayEffects(log, day);
    assert.equal(Object.keys(effects).length, log.filter((x) => x.day === day).length);
    for (const player of [0, 1, 2]) {
      const sum = log.filter((x) => x.day === day && x.player === player).reduce((n, x) => n + effects[x.id], 0);
      assert.equal(sum, game.dayScore(log, player, day));
    }
  }
});

test('Eigene Farben: jede mischbar, gespeichert, lesbar und nicht doppelt', () => {
  const state = game.setColor(real(), 0, '#12AB9F');
  assert.equal(state.colors[0], '#12AB9F');
  assert.equal(game.parseState(JSON.stringify(state), new Date()).colors[0], '#12AB9F');
  assert.equal(game.setColor(state, 1, '#12AB9F'), state);
  for (const bad of ['#12ab9f', '#FFF', 'red;', '#12AB9G']) assert.equal(game.setColor(state, 1, bad), state);
  assert.equal(game.setColor(state, 1, '#F487B6').colors[1], 'pink', 'genau eine feste Farbe');
  for (const { color, on } of COLORS) {
    assert.equal(toHex(toHsv(color)), color);
    assert.ok(contrast(color, inkOn(color)) >= contrast(color, on));
  }
  assert.ok(alike('#F28C28', '#F0902E') && !alike('#F28C28', '#F7C51E'));
  for (let h = 0; h < 360; h += 7) for (const s of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) {
    const hex = toHex({ h, s, v });
    assert.ok(isHex(hex) && contrast(hex, inkOn(hex)) >= 4);
    assert.equal(toHex(toHsv(hex)), hex);
  }
});

test('Geänderter Faden löscht nur Ergebnisse, die keinen Platz mehr haben', () => {
  let state = complete(real(), plan.partSteps(0, 'object', 'all')[0], { players: [1] });
  state = complete(state, plan.partSteps(1, 'race', 'all')[0], { players: [0, 2, 3] });
  state = { ...plan.setWord(state, '1', 'super'), swaps: { 4: '0' } };
  const next = [['object'], ['mission'], [], []] as const;
  assert.deepEqual(plan.lostChallenges(state, next).map((c) => `${c.day} ${c.slot}`), ['1 word', '1 race']);
  const changed = plan.setPlan(state, next);
  assert.deepEqual(changed.log.map((x) => x.event), ['object-dinner']);
  assert.deepEqual([changed.words, changed.plan], [{}, next]);
  assert.deepEqual(plan.nextStep(changed, new Date(2026, 11, 30, 9)), { status: 'wait', day: 1 });
  assert.deepEqual(plan.nextStep(finishDay(changed, 1), new Date(2026, 11, 31, 13)), { status: 'end' }, 'leere Tage zählen nicht');
  assert.deepEqual(game.startGame({ ...game.emptyState(), plan: next }).plan, next);
});

test('Die Farbe der Quest folgt dem, der das Handy braucht, auch beim Tabu', () => {
  const [start] = plan.partSteps(1, 'word', 'start');
  let state = real();
  assert.equal(playerOf(state, plan.partSteps(1, 'race', 'all')[0]), undefined);
  assert.equal(playerOf(state, plan.partSteps(1, 'mission', 'draw')[4]), 4);
  for (let p = 0; p < 6; p++) {
    assert.equal(playerOf(state, start), p);
    state = submitWord(state, 1, p, `wort${p}`, 0);
  }
  assert.equal(playerOf(state, start), 0, 'die Abstimmung beginnt wieder vorn');
  assert.equal(playerOf(castVote(state, 1, 0, 3, 0), start), 1);
});

const withThemes = (setting: Partial<themes.ThemeSetting>): game.GameState => ({ ...real(), themes: { ...themes.DEFAULT_THEMES, ...setting } });

test('Themen: jedes hat genug Missionen, keine kommt doppelt vor', () => {
  const all = [...MISSIONS.flat(), ...REPLACEMENTS, ...LAST_DAY_MISSIONS, ...EXTRA_MISSIONS];
  for (const { id } of themes.THEMES) {
    const state = withThemes({ trip: id });
    const texts = DAYS.flatMap((_, day) => Array.from({ length: 6 }, (_, p) => game.missionFor(state, p, day).text));
    assert.ok(texts.every(Boolean));
    assert.equal(new Set(texts).size, 24, id);
    const extra = Array.from({ length: 6 }, (_, p) => game.missionFor(state, p, 1, 'mission~2').text);
    assert.equal(new Set([...texts, ...extra]).size, 30, id);
    if (id === 'mix') continue;
    const { easy, medium, hard } = themes.THEME_MISSIONS[id];
    assert.deepEqual([easy.length, medium.length, hard.length], [18, 6, 6]);
    all.push(...easy, ...medium, ...hard);
  }
  assert.equal(new Set(all).size, all.length);
});

test('Themen: Vorschläge, Führungen und Fragen sind vollständig und eindeutig', () => {
  for (const { id } of themes.THEMES) {
    assert.equal(new Set(themes.WORDS[id]).size, 18, id);
    const day = Array.from({ length: 6 }, (_, p) => themes.wordsFor(id, p, 3)).flat();
    assert.equal(new Set(day).size, 18);
    assert.equal(themes.IDEAS.object[id].length, 6);
    assert.equal(themes.IDEAS.final[id].length, 3);
    assert.equal(themes.TOURS[id].length, 6);
  }
  const quests = SIDEQUESTS.flatMap((g) => themes.THEMES.flatMap((t) => questsFor(g.id, t.id)));
  assert.equal(new Set(quests.map((q) => q.id)).size, quests.length);
  assert.equal(new Set(quests.map((q) => q.text)).size, quests.length);
  assert.ok(quests.every((q) => q.text && q.it && q.en));
});

test('Themen: ganze Quest, je Challenge oder frei; gezogene Missionen behalten ihres', () => {
  assert.equal(themes.themeFor({ mode: 'trip', trip: 'food', each: { word: 'show' } }, 'word'), 'food');
  assert.equal(themes.themeFor({ mode: 'challenge', trip: 'food', each: { word: 'show' } }, 'word'), 'show');
  assert.equal(themes.themeFor({ mode: 'challenge', trip: 'food', each: {} }, 'race'), 'mix');
  assert.equal(themes.themeFor({ mode: 'player', trip: 'food', each: {} }, 'race'), undefined);
  let state = withThemes({ mode: 'player' });
  assert.equal(game.missionTheme(state, 0, 0), undefined);
  state = game.pickTheme(state, 0, 0, 'mission', 'party');
  state = game.pickTheme(state, 0, 0, 'mission', 'food');
  assert.equal(game.missionTheme(state, 0, 0), 'party');
  assert.equal(game.missionFor({ ...state, themes: { ...state.themes, mode: 'trip', trip: 'food' } }, 0, 0).text, themes.THEME_MISSIONS.party.easy[0]);
  assert.equal(game.startGame(state).themes.mode, 'player');
  assert.deepEqual(game.startGame(state).picked, {});
});

test('Los: jedes Spiel verteilt anders, nichts kommt doppelt vor, und ohne Los bleibt alles beim Alten', () => {
  const people = Array.from({ length: 6 }, (_, p) => p);
  const texts = (state: game.GameState) => DAYS.flatMap((_, day) => people.map((p) => game.missionFor(state, p, day).text));
  for (const { id } of themes.THEMES) {
    for (let seed = 1; seed <= 60; seed++) {
      const state = { ...withThemes({ trip: id }), seed };
      const all = [...texts(state), ...people.map((p) => game.missionFor(state, p, 1, 'mission~2').text)];
      assert.ok(all.every(Boolean));
      assert.equal(new Set(all).size, 30, `${id} ${seed}`);
      assert.deepEqual(texts(state), texts(state));
      // Fair: über die ersten drei Tage hat jede Person genau eine schwere Mission.
      for (const p of people) assert.equal([0, 1, 2].filter((d) => game.missionFor(state, p, d).points === 2).length, 1);
      const swapped = people.map((p) => game.missionFor({ ...state, swaps: { [p]: '0' } }, p, 0).text);
      assert.deepEqual([...swapped].sort(), [...REPLACEMENTS].sort());
      assert.equal(new Set(people.flatMap((p) => themes.wordsFor(id, p, 1, seed))).size, 18);
    }
  }
  // Wählt jede Person ihr Thema selbst, trifft der bunte Mix nie die Mission einer anderen.
  for (let seed = 1; seed <= 200; seed++) {
    const own = { ...withThemes({ mode: 'player' }), seed };
    const picked = Object.fromEntries(DAYS.flatMap((_, d) => people.map((p) => [game.pickKey(p, d, 'mission'), themes.THEMES[(p + d + seed) % 6].id])));
    assert.equal(new Set(texts({ ...own, picked })).size, 24);
  }
  const mixes = Array.from({ length: 40 }, (_, i) => texts({ ...real(), seed: i + 1 }));
  assert.ok(new Set(mixes.flat()).size > 120);
  assert.equal(game.missionFor(real(), 3, 0).text, MISSIONS[0][3]);
  assert.deepEqual([newSeed(() => 0) > 0, Number.isSafeInteger(newSeed(() => 0.9999999))], [true, true]);
  assert.equal(game.parseState(JSON.stringify({ ...real(), seed: 77 }), new Date()).seed, 77);
  assert.equal(game.parseState(JSON.stringify({ ...real(), seed: 'x' }), new Date()).seed, 0);
  assert.equal(game.startGame(game.emptyState(), 5).seed, 5);
});

test('Gezogene Missionen lassen sich wieder öffnen, bis sie aufgelöst sind', () => {
  let state = real();
  assert.deepEqual(plan.openMissions(state), []);
  const draw = plan.partSteps(0, 'mission', 'draw');
  state = plan.completeStep(plan.completeStep(plan.completeStep(state, draw[1], {}), draw[4], {}), draw[2], { skipped: true });
  assert.deepEqual(plan.openMissions(state), [{ day: 0, slot: 'mission', players: [1, 4] }]);
  state = plan.completeStep(state, plan.partSteps(0, 'mission', 'reveal')[1], { outcome: 'done' });
  assert.deepEqual(plan.openMissions(state)[0].players, [4]);
});

test('Beste Stadtführung: Abstimmung nach dem Rennen bringt 1 Punkt, Gleichstand entscheidet das Los', () => {
  assert.deepEqual(bestTour([1, 2, 1, 1, 2, 0], 0.9), { winner: 1, count: 3, lot: false });
  assert.deepEqual([0, 0.49, 0.5, 1].map((x) => bestTour([5, 2, 5, 2, 0, 1], x).winner), [2, 2, 5, 5]);
  assert.equal(bestTour([1, 0], 0).lot, true);
  const [race, tour] = plan.stepsOf(1, 'race');
  let state = complete(complete(real(), race, { players: [0, 1, 2] }), tour, { players: [1] });
  assert.deepEqual([0, 1, 3].map((p) => game.totalScore(state.log, p)), [1, 2, 0]);
  assert.equal(plan.challengeProgress(state, 1, 'race').complete, true);
  state = plan.undoStep(state, tour.id);
  assert.equal(game.totalScore(state.log, 1), 1);
  // Nur die Abstimmung ausgelassen: Das Rennen gilt weiter als gespielt.
  state = plan.skipChallenge(state, 1, 'race');
  assert.deepEqual([plan.challengeProgress(state, 1, 'race').complete, plan.challengeSkipped(state, 1, 'race')], [true, false]);
  const load = (done: object) => game.parseState(JSON.stringify({ ...real(), done }), during);
  assert.equal(plan.challengeSkipped(load({ '1/race/all': { skipped: true } }), 1, 'race'), true);
  assert.equal(load({ '1/race/all': { players: [1, 2, 3] } }).done['1/race/tour'], undefined, 'gespielte Rennen dürfen noch abstimmen');
});
