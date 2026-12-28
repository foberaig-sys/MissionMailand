// Startbogen und Zielflagge als einfache Formen. Karte, Video und App zeichnen dieselben, je auf ihre Weise.
export const ART_SIZE = 64;

export type Shape = { d: string; fill: string; /** Weißer Rand, damit es sich von jeder Karte abhebt. */ outline?: boolean };
export type Art = { shapes: readonly Shape[]; text?: { value: string; x: number; y: number; size: number; fill: string }; /** Fußpunkt, der auf dem Ort steht. */ foot: { x: number; y: number } };

const RED = '#C4261D';
const DARK = '#1D1608';

export const START_ARCH: Art = {
  shapes: [
    { d: 'M4 60V22Q4 5 21 5H43Q60 5 60 22V60H48V31Q48 27 44 27H20Q16 27 16 31V60Z', fill: RED, outline: true },
    { d: 'M4 46H16V52H4ZM48 46H60V52H48Z', fill: '#F7C51E' },
  ],
  text: { value: 'START', x: 32, y: 21, size: 13, fill: '#FFFFFF' },
  foot: { x: 32, y: 60 },
};

const CELL = { w: 11, h: 9 };
const checks = Array.from({ length: 12 }, (_, i) => ({ x: i % 4, y: Math.floor(i / 4) }))
  .filter(({ x, y }) => (x + y) % 2 === 0)
  .map(({ x, y }) => `M${15 + x * CELL.w} ${6 + y * CELL.h}h${CELL.w}v${CELL.h}h${-CELL.w}Z`)
  .join('');

export const FINISH_FLAG: Art = {
  shapes: [
    { d: 'M10 4H60V35H15V60H10Z', fill: DARK, outline: true },
    { d: 'M15 6H59V33H15Z', fill: '#FFFFFF' },
    { d: checks, fill: DARK },
  ],
  foot: { x: 12.5, y: 60 },
};
