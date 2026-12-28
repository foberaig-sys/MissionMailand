import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Path, Pattern, Rect, Text as SvgText } from 'react-native-svg';

import { LOGO_BODY, LOGO_DOT } from '../ui/logo';
import { FONT } from './fonts';
import { Fade, HEART, SPADE } from './icons';
import { isRed, rankOf, SUITS, type PlayingCard, type Suit } from './logic';

/** Zeichen in einem Feld von 24 × 24. */
const SUIT_PATHS: Record<Suit, string> = {
  hearts: HEART,
  diamonds: 'M12 1.2C14.2 5.6 17.2 9.2 20.6 12 17.2 14.8 14.2 18.4 12 22.8 9.8 18.4 6.8 14.8 3.4 12 6.8 9.2 9.8 5.6 12 1.200z',
  spades: SPADE,
  clubs: 'M12 1.500a4.9 4.9 0 0 1 3.9 7.9 4.9 4.9 0 1 1-2.7 8.700c.3 2 1.2 3.5 2.8 4.400H8c1.6-.9 2.5-2.4 2.8-4.400a4.9 4.9 0 1 1-2.7-8.700A4.9 4.9 0 0 1 12 1.500z',
};
export const SuitSign = ({ suit, size, color }: { suit: Suit; size: number; color: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={SUIT_PATHS[suit]} fill={color} />
  </Svg>
);

const RED = '#C8171E';
const BLACK = '#16181C';
const W = 200;
const H = 280;
/** Zeichen auf Zahlenkarten: Spalte 0–2, Höhe 0–1. Untere Hälfte steht auf dem Kopf. */
const [L, M, R] = [0, 1, 2];
const four = [[L, 0], [R, 0], [L, 1], [R, 1]] as const;
const eight = [...four, [L, 1 / 3], [R, 1 / 3], [L, 2 / 3], [R, 2 / 3]] as const;
const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  2: [[M, 0], [M, 1]],
  3: [[M, 0], [M, 0.5], [M, 1]],
  4: four,
  5: [...four, [M, 0.5]],
  6: [...four, [L, 0.5], [R, 0.5]],
  7: [...four, [L, 0.5], [R, 0.5], [M, 0.25]],
  8: [...four, [L, 0.5], [R, 0.5], [M, 0.25], [M, 0.75]],
  9: [...eight, [M, 0.5]],
  10: [...eight, [M, 1 / 6], [M, 5 / 6]],
};

const Pip = ({ suit, x, y, size, color, flip }: { suit: Suit; x: number; y: number; size: number; color: string; flip?: boolean }) => (
  <G transform={`translate(${x} ${y}) rotate(${flip ? 180 : 0}) scale(${size / 24}) translate(-12 -12)`}>
    <Path d={SUIT_PATHS[suit]} fill={color} />
  </G>
);

/** Obere Hälfte einer Bildkarte, Mittelpunkt bei 0/0. */
function Court({ value, color }: { value: number; color: string }) {
  const gold = '#E3A81C';
  const line = { stroke: '#1B1B1F', strokeWidth: 1.6, strokeLinejoin: 'round' as const };
  const hair = value === 12 ? '#C98B2B' : value === 13 ? '#8C8F96' : '#7A3F1C';
  return (
    <G>
      <Path d="M-58 0q2-34 32-42h52q30 8 32 42z" fill={color} {...line} />
      <Path d="M-22-42L0 0l22-42z" fill="#FFF7E3" {...line} />
      <Path d="M-30-41L-8 0h-13l-20-35zM30-41L8 0h13l20-35z" fill={gold} {...line} />
      {[-46, 46].map((x) => <Path key={x} d={`M${x}-22l5 7-5 7-5-7z`} fill={gold} />)}
      <Circle cy={-14} r={3.5} fill={gold} {...line} />
      {value === 12 && <Path d="M-23-88q-13 26-7 50h60q6-24-7-50z" fill={hair} {...line} />}
      {value !== 12 && <Path d="M-22-84q-8 14-3 28h50q5-14-3-28z" fill={hair} {...line} />}
      <Path d="M-17-86h34v22q0 18-17 21-17-3-17-21z" fill="#FBD9B5" {...line} />
      {value === 13 && <Path d="M-17-66q8-5 17 0 9-5 17 0 1 24-17 31-18-7-17-31z" fill={hair} {...line} />}
      <Path d="M-12-74q4-3 8 0M4-74q4-3 8 0" stroke="#1B1B1F" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d={value === 13 ? 'M-4-56q4 3 8 0' : 'M-5-55q5 4 10 0'} stroke={RED} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Path d="M0-73v8l-3 1" stroke="#B97C4C" strokeWidth={1.5} strokeLinecap="round" fill="none" />
      {value === 11 ? (
        <>
          <Path d="M-25-84q2-22 25-22 24 0 25 22-25-7-50 0z" fill={color} {...line} />
          <Path d="M-27-83q27-9 54 0v6q-27-8-54 0z" fill={gold} {...line} />
          <Path d="M20-98q15-18 26-9-3 16-24 17z" fill="#FFF7E3" {...line} />
        </>
      ) : (
        <>
          <Path d="M-25-84l-5-25 14 11L0-115l16 17 14-11-5 25z" fill={gold} {...line} />
          <Path d="M-25-84q25-6 50 0v6q-25-6-50 0z" fill={color} {...line} />
          {[-30, 0, 30].map((x) => <Circle key={x} cx={x} cy={x ? -110 : -116} r={3.5} fill={color} {...line} />)}
        </>
      )}
    </G>
  );
}

const paper = (width: number): ViewStyle => ({ width, height: (width * H) / W, borderRadius: width * 0.07, borderCurve: 'continuous', overflow: 'hidden' });

/** Vorderseite wie bei einem echten Kartenspiel. Kleine Karten zeigen nur Wert und Zeichen, damit man sie erkennt. */
export function CardFace({ card, width, style }: { card: PlayingCard; width: number; style?: StyleProp<ViewStyle> }) {
  const { suit, value } = card;
  const color = isRed(card) ? RED : BLACK;
  const rank = rankOf(card);
  const small = width < 100;
  const corner = (
    <>
      <SvgText x={22} y={38} fontSize={value === 10 ? 32 : 36} letterSpacing={value === 10 ? -4 : 0} fontWeight="700" fontFamily={FONT.serif} textAnchor="middle" fill={color}>
        {rank}
      </SvgText>
      <Pip suit={suit} x={22} y={56} size={24} color={color} />
    </>
  );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${SUITS.find((s) => s.id === suit)!.name} ${rank}`} style={[paper(width), style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <Fade id="card-paper" list={[[0, '#FFFFFF'], [1, '#F1EDE4']]} />
        </Defs>
        <Rect width={W} height={H} fill="url(#card-paper)" />
        {small ? (
          <>
            <SvgText x={100} y={128} fontSize={132} letterSpacing={value === 10 ? -14 : 0} fontWeight="700" fontFamily={FONT.serif} textAnchor="middle" fill={color}>
              {rank}
            </SvgText>
            <Pip suit={suit} x={100} y={200} size={112} color={color} />
          </>
        ) : (
          <>
            {corner}
            <G transform={`rotate(180 ${W / 2} ${H / 2})`}>{corner}</G>
            {value === 14 && <Pip suit={suit} x={100} y={140} size={108} color={color} />}
            {value > 10 && value < 14 && (
              <>
                <Rect x={42} y={20} width={116} height={240} rx={5} fill="#FFFDF6" stroke={color} strokeWidth={1.8} />
                {[0, 180].map((turn) => (
                  <G key={turn} transform={`translate(100 140) rotate(${turn})`}>
                    <Court value={value} color={isRed(card) ? RED : '#22408F'} />
                    <Pip suit={suit} x={-43} y={-102} size={22} color={color} />
                  </G>
                ))}
                <Rect x={42} y={137.5} width={116} height={5} fill="#E3A81C" stroke="#1B1B1F" strokeWidth={1.2} />
              </>
            )}
            {PIPS[value]?.map(([column, y]) => <Pip key={`${column}/${y}`} suit={suit} x={62 + column * 38} y={48 + y * 184} size={40} color={color} flip={y > 0.5} />)}
          </>
        )}
        <Rect x={0.6} y={0.6} width={W - 1.2} height={H - 1.2} rx={13} fill="none" stroke="#000000" strokeOpacity={0.14} strokeWidth={1.2} />
      </Svg>
    </View>
  );
}

/** Rückseite mit dem Zeichen der App. */
export function CardBack({ width, style }: { width: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[paper(width), style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <Fade id="card-back" list={[[0, '#C9262C'], [1, '#861017']]} />
          <Pattern id="card-weave" width={16} height={16} patternUnits="userSpaceOnUse">
            <Path d="M0 8L8 0l8 8-8 8z" fill="none" stroke="#FFD9A0" strokeOpacity={0.42} strokeWidth={1.3} />
            <Circle cx={8} cy={8} r={1.5} fill="#FFD9A0" fillOpacity={0.5} />
          </Pattern>
        </Defs>
        <Rect width={W} height={H} fill="#FBF8F1" />
        <Rect x={11} y={11} width={W - 22} height={H - 22} rx={8} fill="url(#card-back)" />
        <Rect x={11} y={11} width={W - 22} height={H - 22} rx={8} fill="url(#card-weave)" />
        <Rect x={18} y={18} width={W - 36} height={H - 36} rx={5} fill="none" stroke="#FFD9A0" strokeWidth={1.6} />
        <Circle cx={100} cy={140} r={47} fill="#861017" stroke="#FFD9A0" strokeWidth={2.5} />
        <Circle cx={100} cy={140} r={41} fill="none" stroke="#FFD9A0" strokeWidth={1} />
        <G transform="translate(100 140) scale(0.6) translate(-60 -62)">
          {LOGO_BODY.map((d) => <Path key={d} d={d} fill="none" stroke="#FFE9C6" strokeWidth={11} strokeLinejoin="miter" />)}
          <Circle cx={LOGO_DOT.x} cy={LOGO_DOT.y} r={LOGO_DOT.r} fill="#FFE9C6" />
        </G>
      </Svg>
    </View>
  );
}
