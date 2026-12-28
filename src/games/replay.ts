/** Was zum Abspielen nötig ist, passend zum `AudioPlayer` von expo-audio. */
export type Playable = { loop: boolean; play: () => void; pause: () => void; seekTo: (seconds: number, before?: number, after?: number) => Promise<void> };

const latest = new WeakMap<Playable, symbol>();

/**
 * Spielt ein Geräusch von vorn. iOS spult im Hintergrund zurück: Wer nicht darauf wartet, startet am Ende
 * der Datei und hört nur jedes zweite Mal etwas.
 */
export async function replay(player: Playable, loop = false) {
  const turn = Symbol();
  latest.set(player, turn);
  player.loop = loop;
  await player.seekTo(0, 0, 0).catch(() => undefined);
  // Inzwischen gestoppt oder neu gestartet?
  if (latest.get(player) === turn) player.play();
}

export function halt(player: Playable) {
  latest.delete(player);
  player.pause();
}
