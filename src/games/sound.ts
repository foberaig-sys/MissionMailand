import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AudioPlayer } from 'expo-audio';
import { useEffect, useSyncExternalStore } from 'react';

import { halt, replay } from './replay';

// Selbst erzeugt mit scripts/make-sounds.js.
const FILES = {
  tick: require('../../assets/sounds/tick.wav'),
  tack: require('../../assets/sounds/tack.wav'),
  fuse: require('../../assets/sounds/fuse.wav'),
  ignite: require('../../assets/sounds/ignite.wav'),
  boom: require('../../assets/sounds/boom.wav'),
  card: require('../../assets/sounds/card.wav'),
  right: require('../../assets/sounds/right.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  win: require('../../assets/sounds/win.wav'),
  beep: require('../../assets/sounds/beep.wav'),
  pop: require('../../assets/sounds/pop.wav'),
} as const;
export type SoundId = keyof typeof FILES;

const KEY = 'mission-mailand-sound';
let on = true;
let players: Partial<Record<SoundId, AudioPlayer>> = {};
const listeners = new Set<() => void>();
void AsyncStorage.getItem(KEY).then((value) => {
  on = value !== 'off';
  listeners.forEach((run) => run());
}, () => undefined);

/** Fehlt der Ton in einem älteren Build, läuft das Spiel lautlos weiter. */
function safely(run: () => void) {
  try {
    run();
  } catch {
    // Kein Ton ist besser als ein Absturz mitten in der Runde.
  }
}

export const sound = {
  play: (id: SoundId, loop = false) =>
    safely(() => {
      const player = players[id];
      if (!on || !player) return;
      void replay(player, loop).catch(() => undefined);
    }),
  stop: (id: SoundId) => safely(() => {
      const player = players[id];
      if (player) halt(player);
    }),
  toggle: () => {
    on = !on;
    if (!on) (Object.keys(players) as SoundId[]).forEach(sound.stop);
    listeners.forEach((run) => run());
    void AsyncStorage.setItem(KEY, on ? 'on' : 'off').catch(() => undefined);
  },
};

export const useSoundOn = () =>
  useSyncExternalStore(
    (run) => {
      listeners.add(run);
      return () => listeners.delete(run);
    },
    () => on,
    () => on,
  );

/** Lädt alle Geräusche, solange ein Spiel offen ist. */
export function useSounds() {
  useEffect(() => {
    safely(() => {
      const audio = require('expo-audio') as typeof import('expo-audio');
      // Auch im Stummmodus hörbar, dafür gibt es im Spiel eine Taste zum Ausschalten. Laufende Musik spielt weiter.
      void audio.setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => undefined);
      // Der Ton bleibt zwischen zwei Geräuschen bereit, sonst fehlt dem nächsten der Anfang.
      players = Object.fromEntries(Object.entries(FILES).map(([id, file]) => [id, audio.createAudioPlayer(file, { keepAudioSessionActive: true })]));
    });
    return () => {
      const old = Object.values(players);
      players = {};
      old.forEach((player) => safely(() => {
        halt(player);
        player.remove();
      }));
    };
  }, []);
}
