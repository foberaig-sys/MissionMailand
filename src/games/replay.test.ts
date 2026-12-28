import assert from 'node:assert/strict';
import { test } from 'node:test';

import { halt, replay } from './replay';

/** Verhält sich wie der Player von iOS: Zurückspulen dauert, und am Ende der Datei bleibt `play` stumm. */
function iosPlayer() {
  let atEnd = false;
  let heard = 0;
  let playing = false;
  return {
    loop: false,
    heard: () => heard,
    finish: () => {
      atEnd = true;
      playing = false;
    },
    play: () => {
      if (atEnd || playing) return;
      playing = true;
      heard++;
    },
    pause: () => void (playing = false),
    seekTo: () => new Promise<void>((done) => setTimeout(() => ((atEnd = false), done()), 5)),
  };
}

test('ein Geräusch ist jedes Mal zu hören, nicht nur jedes zweite Mal', async () => {
  const player = iosPlayer();
  for (let i = 1; i <= 5; i++) {
    await replay(player);
    assert.equal(player.heard(), i);
    player.finish();
  }
});

test('ein gestopptes Geräusch startet nicht nachträglich', async () => {
  const player = iosPlayer();
  const started = replay(player, true);
  halt(player);
  await started;
  assert.equal(player.heard(), 0);
});

test('zweimal kurz hintereinander startet nur einmal', async () => {
  const player = iosPlayer();
  await Promise.all([replay(player), replay(player)]);
  assert.equal(player.heard(), 1);
});
