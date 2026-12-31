// Zeichen der Mini-Games, je 120 × 120: flach, in Schwarz und Weiß auf der Farbe des Spiels, mit kräftigen Formen wie das Zeichen der App.
import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import type { GameId } from './logic';

export const WHITE = '#FFFFFF';
export const BLACK = '#000000';

export const HEART = 'M12 21.3C5.4 15.9 1.6 12.4 1.6 8.1 1.6 4.9 4 2.6 7 2.6c2.1 0 4 1.1 5 3 1-1.9 2.9-3 5-3 3 0 5.4 2.3 5.4 5.5 0 4.3-3.8 7.8-10.4 13.2z';
export const SPADE = 'M12 1.6C9.6 5.6 2.2 9 2.2 14.1c0 2.8 2 4.7 4.5 4.7 1.7 0 3.2-.8 4.1-2.2-.2 2.6-1.2 4.6-3 5.800h8.400c-1.8-1.2-2.8-3.2-3-5.8.9 1.4 2.4 2.2 4.1 2.2 2.5 0 4.5-1.9 4.5-4.700C21.8 9 14.4 5.6 12 1.600z';

/** Zwei Augen. `look` verschiebt den Blick. */
const Eyes = ({ x, y, r = 2.6, gap = 6, look = [0, 0], color }: { x: number; y: number; r?: number; gap?: number; look?: readonly [number, number]; color: string }) => (
  <>
    <Circle cx={x - gap + look[0]} cy={y + look[1]} r={r} fill={color} />
    <Circle cx={x + gap + look[0]} cy={y + look[1]} r={r} fill={color} />
  </>
);

/** Kreisausschnitt für Skalen: Winkel 0 zeigt nach links, 180 nach rechts. */
export function wedge(cx: number, cy: number, inner: number, outer: number, from: number, to: number) {
  const at = (r: number, deg: number) => {
    const a = Math.PI * (1 + deg / 180);
    return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(outer, from)}A${outer} ${outer} 0 0 1 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 0 0 ${at(inner, from)}z`;
}

export const FUSE = 'M76 40C80 22 92 18 102 24';
export const FUSE_END = { x: 102, y: 24 };
/** Die Bombe ohne Glut, denn im Spiel glüht sie wirklich. */
export const BombBody = ({ color }: { color: string }) => (
  <>
    <Path d={FUSE} stroke={WHITE} strokeWidth={7} strokeLinecap="round" fill="none" />
    <Rect x={61} y={28} width={24} height={18} rx={4} fill={BLACK} transform="rotate(32 73 37)" />
    <Circle cx={52} cy={70} r={40} fill={BLACK} />
    <Path d="M26 66a27 27 0 0 1 20-21" stroke={color} strokeWidth={7} strokeLinecap="round" fill="none" />
  </>
);

const ART: Record<GameId, (color: string) => ReactNode> = {
  // Bus von vorn, im Fenster fahren die Karten mit.
  bus: (color) => (
    <>
      <Rect x={28} y={96} width={18} height={16} rx={5} fill={BLACK} />
      <Rect x={74} y={96} width={18} height={16} rx={5} fill={BLACK} />
      <Rect x={9} y={40} width={8} height={24} rx={4} fill={WHITE} />
      <Rect x={103} y={40} width={8} height={24} rx={4} fill={WHITE} />
      <Rect x={20} y={8} width={80} height={95} rx={20} fill={WHITE} />
      <Rect x={42} y={17} width={36} height={7} rx={3.5} fill={color} />
      <Rect x={28} y={32} width={64} height={40} rx={10} fill={BLACK} />
      <Path d={HEART} fill="#FF5A4F" transform="translate(35.500 41) scale(0.92)" />
      <Path d={SPADE} fill={WHITE} transform="translate(62.500 41) scale(0.92)" />
      <Circle cx={36} cy={87} r={6} fill={color} />
      <Circle cx={84} cy={87} r={6} fill={color} />
    </>
  ),
  // Fünf sehen dasselbe, einer nicht.
  imposter: () => (
    <>
      {[[22, 40], [60, 40], [98, 40], [22, 80], [98, 80]].map(([x, y]) => (
        <G key={`${x}/${y}`}>
          <Circle cx={x} cy={y} r={17} fill={WHITE} />
          <Eyes x={x} y={y} look={[Math.sign(60 - x) * 4, y < 60 ? 4 : 0]} color={BLACK} />
        </G>
      ))}
      <Circle cx={60} cy={80} r={17} fill={BLACK} />
      <Eyes x={60} y={80} look={[5, -5]} color={WHITE} />
    </>
  ),
  // Zettel an der Stirn.
  forehead: () => (
    <>
      <Circle cx={60} cy={66} r={44} fill={WHITE} />
      <Eyes x={60} y={74} r={4.5} gap={15} look={[0, -1]} color={BLACK} />
      <Path d="M46 88q14 12 28 0" stroke={BLACK} strokeWidth={6} strokeLinecap="round" fill="none" />
      <G transform="rotate(-7 60 36)">
        <Rect x={22} y={14} width={76} height={42} rx={10} fill={BLACK} />
        <Path d="M53 29q1-6 7.500-6 7 0 7 6.300 0 4.200-4.300 6-2.700 1.200-2.700 3.700" stroke={WHITE} strokeWidth={5} strokeLinecap="round" fill="none" />
        <Circle cx={60.500} cy={47.500} r={3} fill={WHITE} />
      </G>
    </>
  ),
  bomb: (color) => (
    <>
      <BombBody color={color} />
      <Circle cx={FUSE_END.x} cy={FUSE_END.y} r={9} fill={WHITE} />
    </>
  ),
  scale: (color) => (
    <>
      <Path d="M6 88a54 54 0 0 1 108 0v2q0 6-6 6H12q-6 0-6-6z" fill={WHITE} />
      <Path d={wedge(60, 88, 24, 45, 104, 142)} fill={color} />
      <Path d="M60 88L83 55" stroke={BLACK} strokeWidth={8} strokeLinecap="round" />
      <Circle cx={60} cy={88} r={11} fill={BLACK} />
    </>
  ),
  // Zwei erzählen etwas, einer schwindelt.
  bluff: (color) => (
    <>
      <Path d="M26 12h50q20 0 20 20v14q0 20-20 20H42L24 80V66Q6 64 6 46V32q0-20 20-20z" fill={WHITE} />
      <Eyes x={40} y={36} r={4.500} gap={10} color={BLACK} />
      <Path d="M58 44h36q20 0 20 20v12q0 18-16 20v14L82 96H58q-20 0-20-20V64q0-20 20-20z" fill={BLACK} stroke={color} strokeWidth={6} />
      <Eyes x={76} y={68} r={4.500} gap={10} look={[7, -3]} color={WHITE} />
    </>
  ),
  // Kopf mit Gedankenblase, darin ein Gekritzel.
  ideas: () => (
    <>
      <Circle cx={42} cy={80} r={32} fill={WHITE} />
      <Eyes x={42} y={78} r={4.500} gap={11} look={[5, -7]} color={BLACK} />
      <Circle cx={71} cy={60} r={6} fill={BLACK} />
      <Rect x={36} y={6} width={78} height={44} rx={22} fill={BLACK} />
      <Path d="M54 32c4-14 11-14 11-3s7 9 10-1 9-9 9 1 7 7 12-3" stroke={WHITE} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  // Gut getarnt: Brille, Nase und Schnurrbart.
  who: (color) => (
    <>
      <Circle cx={60} cy={60} r={50} fill={WHITE} />
      <Path d="M22 34q13-11 28-3M70 31q15-8 28 3" stroke={BLACK} strokeWidth={7} strokeLinecap="round" fill="none" />
      <Circle cx={38} cy={54} r={15} fill={WHITE} stroke={BLACK} strokeWidth={7} />
      <Circle cx={82} cy={54} r={15} fill={WHITE} stroke={BLACK} strokeWidth={7} />
      <Eyes x={60} y={54} r={5} gap={22} look={[3, 0]} color={BLACK} />
      <Path d="M53 52q7-6 14 0l4 17q1 9-11 9t-11-9z" fill={color} />
      <Path d="M60 80c-8-6-18-4-22 3-3 5-8 5-11 3 3 11 24 13 33 2 9 11 30 9 33-2-3 2-8 2-11-3-4-7-14-9-22-3z" fill={BLACK} />
    </>
  ),
  // Dieselben Wellen wie auf dem Startbildschirm.
  finger: () => (
    <>
      <Circle cx={60} cy={60} r={54} fill="none" stroke={WHITE} strokeWidth={5} opacity={0.3} />
      <Circle cx={60} cy={60} r={39} fill="none" stroke={WHITE} strokeWidth={7} opacity={0.6} />
      <Circle cx={60} cy={60} r={22} fill={WHITE} />
    </>
  ),
};

export const GameArt = ({ id, color, size }: { id: GameId; color: string; size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityElementsHidden aria-hidden>
    {ART[id](color)}
  </Svg>
);
