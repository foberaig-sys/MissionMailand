import Svg, { Path, Text as SvgText } from 'react-native-svg';

import { ART_SIZE, FINISH_FLAG, START_ARCH } from '../race/art';

/** Startbogen oder Zielflagge, wie auf der Karte und im Video. */
export function RaceArt({ kind, size = 28 }: { kind: 'start' | 'finish'; size?: number }) {
  const { shapes, text } = kind === 'start' ? START_ARCH : FINISH_FLAG;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${ART_SIZE} ${ART_SIZE}`} style={{ flexShrink: 0 }} accessibilityLabel={kind === 'start' ? 'Start' : 'Ziel'}>
      {shapes.map(({ d, fill, outline }) => (
        <Path key={d} d={d} fill={fill} {...(outline ? { stroke: '#FFFFFF', strokeWidth: 3 } : {})} />
      ))}
      {text && (
        <SvgText x={text.x} y={text.y} fontSize={text.size} fontWeight="800" fill={text.fill} textAnchor="middle">
          {text.value}
        </SvgText>
      )}
    </Svg>
  );
}
