import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { castVote, restartBallot, submitWord } from './game/ballot';
import * as game from './game/game';
import type { Appearance, GameState, Language, StepResult } from './game/game';
import { completeStep, countViolation, resumeChallenge, setPlan, skipChallenge, undoStep, type Kind, type Plan, type Step } from './game/plan';

const KEY = 'mission-mailand-1';

type Store = {
  state: GameState;
  /** Speichern ist fehlgeschlagen: Stand nur im Arbeitsspeicher. */
  saveFailed: boolean;
  setName: (player: number, name: string) => void;
  addEntry: (player: number, event: string, day: number) => void;
  removeEntry: (id: string) => void;
  completeStep: (step: Step, result: StepResult) => void;
  undoStep: (id: string) => void;
  /** Das ganze Team überspringt eine Challenge oder nimmt sie doch wieder auf. */
  skipChallenge: (day: number, kind: Kind) => void;
  resumeChallenge: (day: number, kind: Kind) => void;
  setPlan: (plan: Plan) => void;
  setLanguage: (language: Language) => void;
  setAppearance: (appearance: Appearance) => void;
  submitWord: (day: number, player: number, word: string) => void;
  castVote: (day: number, player: number, choice: number) => void;
  restartBallot: (day: number) => void;
  countViolation: (day: number, player: number, by: number) => void;
  toggleQuest: (id: string) => void;
  swap: (player: number, day: number) => void;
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
    const check = () => {
      if (game.gameHasStarted(new Date())) setState((s) => (s?.phase === 'test' ? game.startGame(s) : s));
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
      addEntry: (player, event, day) =>
        update((s) => ({
          ...s,
          log: [...s.log, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, player, event, day }],
        })),
      removeEntry: (id) => update((s) => ({ ...s, log: s.log.filter((x) => x.id !== id) })),
      completeStep: (step, result) => update((s) => completeStep(s, step, result)),
      skipChallenge: (day, kind) => update((s) => skipChallenge(s, day, kind)),
      resumeChallenge: (day, kind) => update((s) => resumeChallenge(s, day, kind)),
      setPlan: (plan) => update((s) => setPlan(s, plan)),
      setLanguage: (language) => update((s) => ({ ...s, language })),
      setAppearance: (appearance) => update((s) => ({ ...s, appearance })),
      // Das Los außerhalb ziehen: `update` darf React mehrfach ausführen.
      submitWord: (day, player, word) => {
        const random = Math.random();
        update((s) => submitWord(s, day, player, word, random));
      },
      castVote: (day, player, choice) => {
        const random = Math.random();
        update((s) => castVote(s, day, player, choice, random));
      },
      restartBallot: (day) => update((s) => restartBallot(s, day)),
      countViolation: (day, player, by) => update((s) => countViolation(s, day, player, by)),
      toggleQuest: (id) =>
        update((s) => ({ ...s, side: s.side.includes(id) ? s.side.filter((x) => x !== id) : [...s.side, id] })),
      undoStep: (id) => update((s) => undoStep(s, id)),
      swap: (player, day) =>
        update((s) => (s.swaps[player] === undefined ? { ...s, swaps: { ...s.swaps, [player]: day } } : s)),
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
      reset: () => update((s) => ({ ...s, log: [], swaps: {}, done: {}, words: {}, ballots: {}, side: [] })),
    };
  }, [state, saveFailed]);

  return store && <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
