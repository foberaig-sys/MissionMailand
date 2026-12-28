import { createContext, use } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';

import { useGame } from '../store';

// Flächen und Schrift folgen den iOS-Systemfarben. Akzent ist immer das Gegenteil des Hintergrunds: Schwarz auf Hell, Weiß auf Dunkel.
// Rot sind nur der rote Faden selbst, die Löschknöpfe in „Quest bearbeiten“ und „Spiel zurücksetzen“, bunt sind nur die Farben der Spieler.
const light = {
  background: '#F2F2F7',
  card: '#FFFFFF',
  text: '#000000',
  secondary: '#6C6C70',
  separator: 'rgba(60, 60, 67, 0.2)',
  fill: 'rgba(120, 120, 128, 0.16)',
  thread: '#C4261D',
  track: '#EFC4C0',
  accent: '#000000',
  onAccent: '#FFFFFF',
  /** Umrandung offener Haltestellen. */
  outline: '#C7C7CC',
};

const dark: typeof light = {
  background: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  secondary: '#98989F',
  separator: 'rgba(84, 84, 88, 0.65)',
  fill: 'rgba(118, 118, 128, 0.28)',
  thread: '#FF6B5E',
  track: '#5E2A26',
  accent: '#FFFFFF',
  onAccent: '#000000',
  outline: '#48484A',
};

export type Theme = typeof light;

/** Bereiche, die immer dunkel sind, etwa die Mini-Games. */
export const AlwaysDark = createContext(false);

/** Dunkel laut Einstellung in der App, sonst laut System. */
export function useDark(): boolean {
  const always = use(AlwaysDark);
  const { appearance } = useGame().state;
  const system = useColorScheme();
  return always || (appearance === 'auto' ? system : appearance) === 'dark';
}

export const useTheme = (): Theme => (useDark() ? dark : light);

/** iOS-Textstile (San Francisco). Größen wachsen mit der Schriftgröße aus den Einstellungen. */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.4 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.36 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.26 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.43 },
  body: { fontSize: 17, lineHeight: 22, letterSpacing: -0.43 },
  subhead: { fontSize: 15, lineHeight: 20, letterSpacing: -0.23 },
  footnote: { fontSize: 13, lineHeight: 18, letterSpacing: -0.08 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  number: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

export const GUTTER = 16;
