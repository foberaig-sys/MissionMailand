import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { castVote, restartBallot, submitWord } from './game/ballot';
import * as game from './game/game';
import type { Appearance, GameState, Language, StepResult } from './game/game';
import { parseThemes, type IdeaTopic, type ThemeId, type ThemeSetting } from './game/themes';
import { completeStep, countViolation, resumeChallenge, setPlan, skipChallenge, undoStep, type Plan, type Slot, type Step } from './game/plan';
import { newSeed } from './game/seed';

const KEY = 'mission-mailand-1';

type Store = {
  state: GameState;
  /** Speichern ist fehlgeschlagen: Stand nur im Arbeitsspeicher. */
  saveFailed: boolean;
  setName: (player: number, name: string) => void;
  /** Wählt eine Farbe, die noch niemand hat: eine feste oder eine eigene als „#RRGGBB“. */
  setColor: (player: number, id: string) => void;
  /** Übernimmt alle Farben vom anderen Handy. */
  setColors: (colors: string[]) => void;
  addEntry: (player: number, event: string, day: number) => void;
  removeEntry: (id: string) => void;
  completeStep: (step: Step, result: StepResult) => void;
  undoStep: (id: string) => void;
  /** Das ganze Team überspringt eine Challenge oder nimmt sie doch wieder auf. */
  skipChallenge: (day: number, slot: Slot) => void;
  resumeChallenge: (day: number, slot: Slot) => void;
  setPlan: (plan: Plan) => void;
  setLanguage: (language: Language) => void;
  setAppearance: (appearance: Appearance) => void;
  setThemes: (themes: Partial<ThemeSetting>) => void;
  /** Legt das Thema einer Mission beim ersten Ansehen fest. */
  pickTheme: (player: number, day: number, slot: Slot, theme: ThemeId) => void;
  /** Wählt einen Vorschlag. Ohne `id` wird die Auswahl aufgehoben. */
  setIdea: (topic: IdeaTopic, id?: string) => void;
  submitWord: (day: number, slot: Slot, player: number, word: string) => void;
  castVote: (day: number, slot: Slot, player: number, choice: number) => void;
  restartBallot: (day: number, slot: Slot) => void;
  /** `key` wie in `slotKey`. */
  countViolation: (key: string, player: number, by: number) => void;
  toggleQuest: (id: string) => void;
  swap: (player: number, key: string) => void;
  setPin: (player: number, pin: string) => void;
  /** Prüft die PIN und zählt Fehlversuche mit. */
  checkPin: (player: number, pin: string) => boolean;
  forgetPin: (player: number) => void;
  reset: () => void;
};

const StoreContext = createContext<Store | null>(null);

export function useGame(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useGame außerhalb von GameProvider');
  return store;
}

/** Zeigt die App erst, wenn der gespeicherte Stand geladen ist, damit nichts überschrieben wird. */
export function GameProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<GameState | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const loaded = useRef<GameState | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => game.parseState(raw, new Date()), () => {
        setSaveFailed(true);
        return game.emptyState();
      })
      .then((initial) => {
        loaded.current = initial;
        setState(initial);
      });
  }, []);

  useEffect(() => {
    if (!state || state === loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(state)).then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    );
  }, [state]);

  // Zum Reisebeginn endet der Testmodus von selbst, auch wenn die App gerade offen ist.
  const testing = state?.phase === 'test';
  useEffect(() => {
    if (!testing) return;
    const seed = newSeed();
    const check = () => {
      if (game.gameHasStarted(new Date())) setState((s) => (s?.phase === 'test' ? game.startGame(s, seed) : s));
    };
    check();
    const timer = setInterval(check, 5_000);
    const sub = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [testing]);

  const store = useMemo<Store | null>(() => {
    if (!state) return null;
    const update = (change: (s: GameState) => GameState) => setState((s) => s && change(s));
    return {
      state,
      saveFailed,
      setName: (player, name) =>
        update((s) => ({ ...s, names: s.names.map((n, i) => (i === player ? name : n)) })),
      setColor: (player, id) => update((s) => game.setColor(s, player, id)),
      setColors: (colors) => update((s) => ({ ...s, colors: game.parseColors(colors) })),
      addEntry: (player, event, day) =>
        update((s) => ({
          ...s,
          log: [...s.log, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, player, event, day }],
        })),
      removeEntry: (id) => update((s) => ({ ...s, log: s.log.filter((x) => x.id !== id) })),
      completeStep: (step, result) => update((s) => completeStep(s, step, result)),
      skipChallenge: (day, slot) => update((s) => skipChallenge(s, day, slot)),
      resumeChallenge: (day, slot) => update((s) => resumeChallenge(s, day, slot)),
      setPlan: (plan) => update((s) => setPlan(s, plan)),
      setLanguage: (language) => update((s) => ({ ...s, language })),
      setAppearance: (appearance) => update((s) => ({ ...s, appearance })),
      setThemes: (themes) => update((s) => ({ ...s, themes: parseThemes({ ...s.themes, ...themes }) })),
      pickTheme: (player, day, slot, theme) => update((s) => game.pickTheme(s, player, day, slot, theme)),
      setIdea: (topic, id) => update((s) => ({ ...s, ideas: { ...s.ideas, [topic]: id } })),
      // Das Los außerhalb ziehen: `update` darf React mehrfach ausführen.
      submitWord: (day, slot, player, word) => {
        const random = Math.random();
        update((s) => submitWord(s, day, player, word, random, slot));
      },
      castVote: (day, slot, player, choice) => {
        const random = Math.random();
        update((s) => castVote(s, day, player, choice, random, slot));
      },
      restartBallot: (day, slot) => update((s) => restartBallot(s, day, slot)),
      countViolation: (key, player, by) => update((s) => countViolation(s, key, player, by)),
      toggleQuest: (id) =>
        update((s) => ({ ...s, side: s.side.includes(id) ? s.side.filter((x) => x !== id) : [...s.side, id] })),
      undoStep: (id) => update((s) => undoStep(s, id)),
      swap: (player, key) =>
        update((s) => (s.swaps[player] === undefined ? { ...s, swaps: { ...s.swaps, [player]: key } } : s)),
      setPin: (player, pin) => update((s) => game.setPin(s, player, pin)),
      checkPin: (player, pin) => {
        const now = Date.now();
        update((s) => game.checkPin(s, player, pin, now).state);
        return game.checkPin(state, player, pin, now).ok;
      },
      forgetPin: (player) => {
        const now = Date.now();
        update((s) => game.forgetPin(s, player, now));
      },
      // Ein neues Los, damit das nächste Spiel andere Missionen bringt.
      reset: () => {
        const seed = newSeed();
        update((s) => ({ ...s, seed, log: [], swaps: {}, done: {}, words: {}, ballots: {}, side: [], picked: {} }));
      },
    };
  }, [state, saveFailed]);

  return store && <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
