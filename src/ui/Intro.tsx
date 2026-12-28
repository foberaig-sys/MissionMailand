import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { haptic } from './haptics';
import { PRINT, RIDGES, THREAD } from './print';
import { type, useTheme } from './theme';

/** So lange muss ein Finger liegen bleiben. */
const SCAN_MS = 1100;
/** Erst wenn so lange niemand tippt, erscheint ein Hinweis. */
const HINT_MS = 3000;
const WIDTH = 176;
const HEIGHT = (WIDTH * PRINT.height) / PRINT.width;
const MAX_FINGERS = 5;
const native = { useNativeDriver: Platform.OS !== 'web' };

type Finger = { id: string; x: number; y: number };

function Print({ color, thread }: { color: string; thread: string }) {
  const line = { fill: 'none', strokeWidth: PRINT.stroke, strokeLinecap: 'round' as const };
  return (
    <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${PRINT.width} ${PRINT.height}`}>
      {RIDGES.map((d) => (
        <Path key={d} d={d} stroke={color} {...line} />
      ))}
      <Path d={THREAD} stroke={thread} {...line} />
    </Svg>
  );
}

/** Abdruck, der sich mit `scan` von unten nach oben füllt, samt Scanlinie. */
function ScannedPrint({ scan, faint }: { scan: Animated.Value; faint: number }) {
  const theme = useTheme();
  const shift = scan.interpolate({ inputRange: [0, 1], outputRange: [HEIGHT, 0] });
  return (
    <View style={styles.print}>
      <View style={{ opacity: faint }}>
        <Print color={theme.text} thread={theme.thread} />
      </View>
      {/* Zwei gegenläufige Verschiebungen legen den Abdruck frei, ohne ihn zu bewegen. */}
      <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden', transform: [{ translateY: shift }] }]}>
        <Animated.View style={{ transform: [{ translateY: Animated.multiply(shift, -1) }] }}>
          <Print color={theme.text} thread={theme.thread} />
        </Animated.View>
      </Animated.View>
      <Animated.View
        style={[styles.line, { backgroundColor: theme.thread, opacity: scan.interpolate({ inputRange: [0, 0.04, 0.94, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: shift }] }]}
      />
    </View>
  );
}

/** Startbildschirm: Name und Fingerabdruck. Wer einen oder mehrere Finger auflegt, gibt seinen Abdruck ab und kommt in die App. */
export function Intro({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [scan] = useState(() => new Animated.Value(0));
  const [collect] = useState(() => new Animated.Value(0));
  const [leave] = useState(() => new Animated.Value(0));
  const [hint] = useState(() => new Animated.Value(0));
  const [fingers, setFingers] = useState<Finger[]>([]);
  const [reduce, setReduce] = useState(false);
  const phase = useRef<'idle' | 'scan' | 'done'>('idle');
  const ticks = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const timer = setTimeout(() => Animated.timing(hint, { toValue: 1, duration: 500, ...native }).start(), HINT_MS);
    return () => {
      clearTimeout(timer);
      clearInterval(ticks.current);
    };
  }, [hint]);

  const finish = useCallback(() => {
    if (phase.current === 'done') return;
    phase.current = 'done';
    clearInterval(ticks.current);
    scan.setValue(1);
    haptic.success();
    // Die Abdrücke wandern ins Symbol, danach öffnet es sich zur App.
    Animated.sequence([
      Animated.timing(collect, { toValue: 1, duration: reduce ? 1 : 420, easing: Easing.inOut(Easing.cubic), ...native }),
      Animated.timing(leave, { toValue: 1, duration: reduce ? 250 : 520, easing: Easing.in(Easing.cubic), ...native }),
    ]).start(onDone);
  }, [collect, leave, onDone, reduce, scan]);

  const touch = (event: GestureResponderEvent) => {
    if (phase.current === 'done') return;
    const { touches, identifier, pageX, pageY } = event.nativeEvent;
    const list = touches?.length ? touches : [{ identifier, pageX, pageY }];
    setFingers(list.slice(0, MAX_FINGERS).map((t) => ({ id: String(t.identifier), x: t.pageX, y: t.pageY })));
    if (phase.current === 'scan') return;
    phase.current = 'scan';
    haptic.open();
    ticks.current = setInterval(haptic.select, SCAN_MS / 5);
    scan.stopAnimation((value) =>
      Animated.timing(scan, { toValue: 1, duration: SCAN_MS * (1 - value), easing: Easing.linear, ...native }).start(({ finished }) => finished && finish()),
    );
  };

  const release = () => {
    if (phase.current !== 'scan') return;
    phase.current = 'idle';
    clearInterval(ticks.current);
    scan.stopAnimation(() => {
      if (phase.current !== 'idle') return;
      Animated.timing(scan, { toValue: 0, duration: 260, easing: Easing.out(Easing.quad), ...native }).start(({ finished }) => finished && setFingers([]));
    });
  };

  return (
    <Animated.View
      testID="intro"
      accessible
      accessibilityViewIsModal
      accessibilityRole="button"
      accessibilityLabel="Mission Mailand"
      accessibilityHint="Öffnet die App"
      onAccessibilityTap={finish}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={touch}
      onResponderStart={touch}
      onResponderRelease={release}
      onResponderTerminate={release}
      style={[StyleSheet.absoluteFill, styles.screen, { backgroundColor: theme.background, opacity: leave.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1, 0] }) }]}>
      <Animated.View
        style={[
          styles.center,
          {
            transform: [
              { scale: collect.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, reduce ? 1 : 1.12] }) },
              { scale: leave.interpolate({ inputRange: [0, 1], outputRange: [1, reduce ? 1 : 9] }) },
            ],
          },
        ]}>
        <ScannedPrint scan={scan} faint={0.22} />
      </Animated.View>
      <Animated.Text
        maxFontSizeMultiplier={1.3}
        style={[type.largeTitle, styles.name, { top: height / 2 + HEIGHT / 2 + 24, color: theme.text, opacity: leave.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        Mission Mailand
      </Animated.Text>
      <Animated.View style={[styles.hint, { opacity: Animated.multiply(hint, scan.interpolate({ inputRange: [0, 0.15], outputRange: [1, 0], extrapolate: 'clamp' })) }]}>
        <Text style={[type.subhead, { color: theme.secondary }]}>Finger auflegen und halten</Text>
      </Animated.View>
      {fingers.map(({ id, x, y }) => (
        <Animated.View
          key={id}
          pointerEvents="none"
          style={[
            styles.finger,
            {
              left: x - WIDTH / 2,
              top: y - HEIGHT / 2,
              opacity: collect.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: collect.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : width / 2 - x] }) },
                { translateY: collect.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : height / 2 - y] }) },
              ],
            },
          ]}>
          <ScannedPrint scan={scan} faint={0} />
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  center: { width: WIDTH, height: HEIGHT },
  print: { width: WIDTH, height: HEIGHT, overflow: 'hidden' },
  line: { position: 'absolute', left: 0, right: 0, top: 0, height: 3, borderRadius: 2 },
  name: { position: 'absolute', left: 0, right: 0, textAlign: 'center' },
  hint: { position: 'absolute', bottom: 64, left: 0, right: 0, alignItems: 'center' },
  finger: { position: 'absolute' },
});
