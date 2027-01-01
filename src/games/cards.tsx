import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { LOGO, LOGO_BODY, LOGO_DOT, LOGO_THREAD } from '../ui/logo';
import { BLACK, HEART, SPADE, WHITE } from './art';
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

export const RED = '#D92D20';
export const RATIO = 1.4;
const shape = (width: number): ViewStyle => ({ width, height: width * RATIO, borderRadius: width * 0.1, borderCurve: 'continuous', overflow: 'hidden' });

/** Vorderseite: großer Wert, großes Zeichen, sonst nichts. So liest man sie auch über den Tisch. */
export function CardFace({ card, width, style }: { card: PlayingCard; width: number; style?: StyleProp<ViewStyle> }) {
  const color = isRed(card) ? RED : BLACK;
  const rank = rankOf(card);
  const small = width < 100;
  const size = width * (small ? 0.5 : 0.36);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${SUITS.find((s) => s.id === card.suit)!.name} ${rank}`} style={[shape(width), { backgroundColor: WHITE }, style]}>
      <Text allowFontScaling={false} style={{ position: 'absolute', left: width * 0.09, top: width * 0.05, color, fontSize: size, lineHeight: size * 1.15, fontWeight: '800', letterSpacing: -size * 0.05 }}>
        {rank}
      </Text>
      <View style={{ position: 'absolute', right: width * (small ? 0.08 : 0.07), bottom: width * (small ? 0.09 : 0.08) }}>
        <SuitSign suit={card.suit} size={width * (small ? 0.56 : 0.64)} color={color} />
      </View>
    </View>
  );
}

/** Rückseite: Schwarz mit dem Zeichen der App und dem roten Faden. */
export function CardBack({ width, height = width * RATIO, style }: { width: number; height?: number; style?: StyleProp<ViewStyle> }) {
  const mark = Math.min(width, height) * 0.5;
  return (
    <View style={[shape(width), { height, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Svg width={mark} height={mark} viewBox={`0 0 ${LOGO.size} ${LOGO.size}`}>
        {LOGO_BODY.map((d) => <Path key={d} d={d} fill="none" stroke={WHITE} strokeWidth={LOGO.width} strokeMiterlimit={20} />)}
        <Path d={LOGO_THREAD} fill="none" stroke={LOGO.red} strokeWidth={LOGO.thread} strokeLinejoin="round" />
        <Circle cx={LOGO_DOT.x} cy={LOGO_DOT.y} r={LOGO_DOT.r} fill={LOGO.red} />
      </Svg>
    </View>
  );
}
