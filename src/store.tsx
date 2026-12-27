import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

import { emptyState, parseState, type GameState } from './game/game';

const KEY = 'mission-mailand-1';

type Store = {
  state: GameState;
  /** Speichern ist fehlgeschlagen: Stand nur im Arbeitsspeicher. */
  saveFailed: boolean;
  setName: (player: number, name: string) => void;
  addEntry: (player: number, event: string) => void;
  removeEntry: (id: string) => void;
  swap: (player: number, day: number) => void;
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
      .then(parseState, () => {
        setSaveFailed(true);
        return emptyState();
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

  const store = useMemo<Store | null>(() => {
    if (!state) return null;
    const update = (change: (s: GameState) => GameState) => setState((s) => s && change(s));
    return {
      state,
      saveFailed,
      setName: (player, name) =>
        update((s) => ({ ...s, names: s.names.map((n, i) => (i === player ? name : n)) })),
      addEntry: (player, event) =>
        update((s) => ({
          ...s,
          log: [...s.log, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, player, event }],
        })),
      removeEntry: (id) => update((s) => ({ ...s, log: s.log.filter((x) => x.id !== id) })),
      swap: (player, day) =>
        update((s) => (s.swaps[player] === undefined ? { ...s, swaps: { ...s.swaps, [player]: day } } : s)),
      reset: () => update((s) => ({ ...s, log: [], swaps: {} })),
    };
  }, [state, saveFailed]);

  return store && <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
