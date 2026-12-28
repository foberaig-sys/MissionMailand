import assert from 'node:assert/strict';
import { test } from 'node:test';

import { castVote, choicesFor, restartBallot, sameWordKey, submitWord, turnOf } from './ballot';
import { emptyState, type GameState } from './game';
import { undoStep } from './plan';

const DAY = 1;
const write = (words: string[], random = 0) => words.reduce<GameState>((s, w, i) => submitWord(s, DAY, i, w, random), emptyState());
const vote = (state: GameState, votes: number[], random = 0) => votes.reduce((s, v, i) => castVote(s, DAY, i, v, random), state);
const SIX = ['zebra', 'Oida', 'super', 'Pizza', 'Handy', 'geil'];

test('Ein doppeltes Wort gilt sofort, egal wie es geschrieben ist', () => {
  assert.equal(sameWordKey(' „Super!“ '), sameWordKey('SUPER'));
  const s = write(['super', 'Oida', 'x', 'y', 'z', 'Super!']);
  assert.deepEqual(s.words[DAY], { word: 'super', counts: [0, 0, 0, 0, 0, 0], origin: { by: 'double', count: 2, lot: false } });
  assert.deepEqual(s.done[`${DAY}/word/start`], {});
  assert.deepEqual(s.ballots, {}, 'Zettel sind gelöscht');
});

test('Das häufigste Wort gewinnt, bei gleich vielen das Los', () => {
  assert.equal(write(['a', 'a', 'b', 'b', 'b', 'c']).words[DAY].word, 'b');
  assert.deepEqual([0, 0.99].map((r) => write(['a', 'a', 'b', 'b', 'c', 'd'], r).words[DAY].word), ['a', 'b']);
});

test('Ohne doppeltes Wort beginnt die Abstimmung wieder bei der ersten Person', () => {
  const s = write(SIX);
  assert.equal(s.words[DAY], undefined);
  assert.deepEqual(turnOf(s, DAY), { round: 'vote', player: 0 });
  assert.deepEqual(choicesFor(s, DAY, 1).map((c) => c.word), ['geil', 'Handy', 'Oida', 'Pizza', 'super', 'zebra']);
  assert.deepEqual(choicesFor(s, DAY, 1).filter((c) => c.own).map((c) => c.word), ['Oida']);
  assert.equal(castVote(s, DAY, 0, 0, 0), s, 'eigenes Wort ist nicht wählbar');
  assert.equal(castVote(s, DAY, 3, 0, 0), s, 'nur wer dran ist');
});

test('Die meisten Stimmen entscheiden, bei Gleichstand das Los', () => {
  const s = write(SIX);
  const clear = vote(s, [2, 2, 1, 2, 1, 0]);
  assert.deepEqual([clear.words[DAY].word, clear.words[DAY].origin], ['super', { by: 'votes', count: 3, lot: false }]);
  assert.deepEqual(clear.ballots, {});
  const tie = [0, 0.99].map((r) => vote(s, [1, 2, 1, 2, 0, 3], r).words[DAY]);
  assert.deepEqual(tie.map((w) => w.word), ['Oida', 'super']);
  assert.deepEqual(tie[0].origin, { by: 'votes', count: 2, lot: true });
});

test('Leere Wörter zählen nicht, neu beginnen löscht alles', () => {
  assert.equal(turnOf(submitWord(emptyState(), DAY, 0, ' ! ', 0), DAY).player, 0);
  const s = write(SIX);
  assert.deepEqual(turnOf(restartBallot(s, DAY), DAY), { round: 'write', player: 0 });
  assert.deepEqual(turnOf(undoStep(write(['a', 'a', 'b', 'c', 'd', 'e']), `${DAY}/word/start`), DAY), { round: 'write', player: 0 });
});
