import { useColorScheme, type TextStyle } from 'react-native';

// Farben der Website: Mailänder Straßenbahngelb, warmes Schwarz, Fahrscheinrot.
const light = {
  sun: '#F7C51E',
  onSun: '#1D1608',
  background: '#FFFFFF',
  card: '#F7F3E8',
  text: '#1D1608',
  secondary: '#6B604A',
  line: '#D9D2C0',
  red: '#B8201A',
};

const dark: typeof light = {
  sun: '#E0AE0C',
  onSun: '#1D1608',
  background: '#1B1710',
  card: '#2A241A',
  text: '#F8EFD9',
  secondary: '#B8AC92',
  line: '#4A4231',
  red: '#FF8A78',
};

export type Theme = typeof light;

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

/** Der Fahrschein ist Papier und bleibt auch im Dunkelmodus hell. */
export const PAPER = { background: '#FFFAF0', text: '#1D1608', red: '#B8201A' };

const bold = 'Archivo_700Bold';
const heavy = 'Archivo_800ExtraBold';

export const type = {
  title: { fontFamily: heavy, fontSize: 36, lineHeight: 40, letterSpacing: -0.6 },
  heading: { fontFamily: heavy, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  mission: { fontFamily: bold, fontSize: 24, lineHeight: 31 },
  strong: { fontFamily: bold, fontSize: 17, lineHeight: 23 },
  score: { fontFamily: heavy, fontSize: 30, lineHeight: 34, fontVariant: ['tabular-nums'] },
  body: { fontSize: 17, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;
