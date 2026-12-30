// Eigene Farben: Umrechnung für die Farbpalette und passende Schrift.

/** Farbton 0 bis 360, Sättigung und Helligkeit 0 bis 1. */
export type Hsv = { h: number; s: number; v: number };

const DARK = '#1D1608';
const LIGHT = '#FFFFFF';

/** Eine eigene Farbe steht als „#RRGGBB“ im Spielstand. */
export const isHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9A-F]{6}$/.test(value);

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export function toHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase();
}

export function toHsv(hex: string): Hsv {
  const [r, g, b] = channels(hex);
  const v = Math.max(r, g, b);
  const c = v - Math.min(r, g, b);
  const h = c === 0 ? 0 : v === r ? ((g - b) / c + 6) % 6 : v === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return { h: h * 60, s: v === 0 ? 0 : c / v, v };
}

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Kontrast nach WCAG, 1 bis 21. */
export function contrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Helle oder dunkle Schrift, je nachdem, was auf der Farbe besser lesbar ist. */
export const inkOn = (hex: string) => (contrast(hex, LIGHT) >= contrast(hex, DARK) ? LIGHT : DARK);

/** Ob zwei Farben auf dem Handy kaum zu unterscheiden sind. */
export function alike(a: string, b: string): boolean {
  const [p, q] = [channels(a), channels(b)];
  return Math.hypot(...p.map((c, i) => c - q[i])) < 0.16;
}
