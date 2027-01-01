import { memo, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { WHITE } from './art';

export type Stroke = { d: string; color: string };
const AnimatedPath = Animated.createAnimatedComponent(Path);
const LINE = { fill: 'none', strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
/** Zeichnet nichts. */
const NONE = 'M0 0';

const Strokes = memo(function Strokes({ strokes }: { strokes: readonly Stroke[] }) {
  return strokes.map(({ d, color }, i) => <Path key={i} {...LINE} d={d} stroke={color} />);
});

/** Weißes Blatt zum Zeichnen mit dem Finger. Der aktuelle Strich läuft an React vorbei, damit er am Finger klebt. */
export const Sketch = memo(function Sketch({ width, height, color, strokes, setStrokes }: { width: number; height: number; color: string; strokes: readonly Stroke[]; setStrokes: Dispatch<SetStateAction<readonly Stroke[]>> }) {
  const live = useSharedValue(NONE);
  const line = useRef<{ d: string; x: number; y: number }>(undefined);
  // Erst wenn der fertige Strich gezeichnet ist, verschwindet der laufende. So flackert nichts.
  useEffect(() => {
    live.set(NONE);
  }, [live, strokes]);
  const drawing = useAnimatedProps(() => ({ d: live.get() }));
  const start = ({ nativeEvent: { locationX: x, locationY: y } }: GestureResponderEvent) => {
    line.current = { d: `M${x.toFixed(1)} ${y.toFixed(1)}l0.1 0`, x, y };
    live.set(line.current.d);
  };
  const move = ({ nativeEvent: { locationX: x, locationY: y, touches } }: GestureResponderEvent) => {
    const last = line.current;
    // Ein zweiter Finger, etwa der Handballen, zieht keinen Strich quer übers Blatt.
    if (!last || touches.length > 1 || Math.hypot(x - last.x, y - last.y) < 2) return;
    // Kurven bis zur Mitte zwischen zwei Punkten ergeben eine runde Linie.
    last.d += `Q${last.x.toFixed(1)} ${last.y.toFixed(1)} ${((last.x + x) / 2).toFixed(1)} ${((last.y + y) / 2).toFixed(1)}`;
    last.x = x;
    last.y = y;
    live.set(last.d);
  };
  const end = () => {
    const done = line.current;
    if (!done) return;
    line.current = undefined;
    setStrokes((all) => [...all, { d: `${done.d}L${done.x.toFixed(1)} ${done.y.toFixed(1)}`, color }]);
  };
  return (
    <View
      testID="sketch"
      accessible
      accessibilityLabel="Zeichenfläche"
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={start}
      onResponderMove={move}
      onResponderRelease={end}
      onResponderTerminate={end}
      style={[styles.sheet, { width, height }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          <Strokes strokes={strokes} />
          <AnimatedPath {...LINE} animatedProps={drawing} stroke={color} />
        </Svg>
      </View>
    </View>
  );
});

/** Fertige Zeichnung, passend verkleinert. */
export const Drawing = ({ strokes, from, width, height }: { strokes: readonly Stroke[]; from: { width: number; height: number }; width: number; height: number }) => {
  const scale = Math.min(width / from.width, height / from.height);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Die Zeichnung" style={[styles.sheet, { width: from.width * scale, height: from.height * scale }]}>
      <Svg width={from.width * scale} height={from.height * scale} viewBox={`0 0 ${from.width} ${from.height}`}>
        <Strokes strokes={strokes} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  sheet: { backgroundColor: WHITE, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden' },
});
