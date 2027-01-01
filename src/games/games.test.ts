import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as content from './content';
import { ideaDeck, ideaPoints, IDEAS, TWISTS } from './wordCards';
import * as logic from './logic';

const card = (value: number, suit: logic.Suit = 'hearts') => ({ value, suit });

test('Busfahren: Tipps, Gleichstand und Kartenspiel', () => {
  const right = (guess: logic.Guess, c: logic.PlayingCard, hand: logic.PlayingCard[] = [], tie = false) => logic.guessRight(guess, c, hand, tie);
  assert.deepEqual([right('red', card(2)), right('black', card(2)), right('black', card(2, 'clubs'))], [true, false, true]);
  assert.deepEqual([right('higher', card(9), [card(8)]), right('lower', card(9), [card(8)]), right('lower', card(3), [card(14)])], [true, false, true]);
  assert.deepEqual([right('higher', card(8), [card(8)]), right('lower', card(8), [card(8)]), right('higher', card(8), [card(8)], true)], [false, false, true]);
  const hand = [card(10), card(4)];
  assert.deepEqual([right('inside', card(7), hand), right('outside', card(7), hand), right('outside', card(12), hand), right('inside', card(2), hand)], [true, false, true, false]);
  assert.deepEqual([right('inside', card(4), hand), right('outside', card(10), hand), right('outside', card(10), hand, true)], [false, false, true]);
  assert.deepEqual([right('spades', card(5, 'spades')), right('hearts', card(5, 'spades'))], [true, false]);
  const deck = logic.shuffle(logic.fullDeck());
  assert.equal(new Set(deck.map((c) => `${c.suit}${c.value}`)).size, 52);
  assert.deepEqual([card(11), card(14), card(10)].map(logic.rankOf), ['B', 'A', '10']);
});

test('Vorräte: vollständig, ohne Doppelte, keine Wiederholung vor dem Ende', () => {
  for (const pool of [content.TERMS, content.PROMPTS, content.WHO]) {
    const all = Object.values(pool).flat();
    assert.equal(new Set(all).size, all.length);
  }
  for (const list of Object.values(content.TERMS)) assert.equal(list.length, 36);
  for (const list of Object.values(content.WHO)) assert.equal(list.length, 24);
  for (const list of Object.values(content.FACTS)) assert.equal(list.length, 8);
  const draw = logic.deckOf(content.FACTS);
  assert.equal(new Set(Array.from({ length: 8 }, () => draw('food').item.question)).size, 8);
  assert.equal(draw('food').theme, 'food');
  assert.equal(new Set(Array.from({ length: 32 }, () => draw('mix').item.question)).size, 32);
});

test('Skala und Bluff: Punkte und Vergleich der Antworten', () => {
  assert.deepEqual([0, 4, 8, 15, 25, 40].map(logic.scalePoints), [4, 4, 3, 2, 1, 0]);
  assert.equal(logic.answerKey('Ein Mensch!'), logic.answerKey('mensch'));
  assert.equal(logic.answerKey('Die 17'), '17');
  assert.deepEqual(logic.bluffPoints([0, 2, 5], { 0: null, 2: 0, 5: 0 }), { 0: 4, 2: 0, 5: 0 });
});

test('Karten: weiße Schrift ist auf jeder Farbe lesbar', () => {
  for (const { id, color } of logic.GAMES) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    assert.ok(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5, id);
  }
  assert.equal(new Set(logic.GAMES.map((g) => g.color)).size, logic.GAMES.length);
});

test('Kopfkino: Vorrat ohne Doppelte, keine Wiederholung, Punkte', () => {
  for (const levels of Object.values(IDEAS)) {
    assert.deepEqual(levels.map((l) => l.length), [30, 30, 30]);
    assert.equal(new Set(levels.flat()).size, 90);
    const draw = ideaDeck(levels);
    assert.equal(new Set(Array.from({ length: 30 }, draw).flatMap((x) => x.words)).size, 90);
    assert.ok(levels[0].includes(draw().words[0]));
  }
  assert.deepEqual(ideaDeck(IDEAS.normal, () => 0)().twists, { mime: TWISTS.mime[0], talk: TWISTS.talk[0], draw: TWISTS.draw[0] });
  assert.deepEqual(ideaDeck(IDEAS.normal, () => 0.9)().twists, {});
  assert.deepEqual([ideaPoints(1), ideaPoints(3, 'Nur im Sitzen')], [1, 4]);
});

test('Wer bin ich?: Reihenfolge überspringt alle, die sich schon erraten haben', () => {
  const next = (current: number, found: number[]) => logic.nextAsker([0, 2, 3, 5], current, found);
  assert.deepEqual([next(0, []), next(5, []), next(0, [2, 3]), next(3, [3, 5]), next(2, [0, 3, 5]), next(2, [0, 2, 3, 5])], [2, 0, 5, 0, 2, 2]);
});
