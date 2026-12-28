import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { haptic } from './haptics';
import { LOGO, LOGO_BODY, LOGO_DOT, LOGO_THREAD } from './logo';
import { type, useTheme } from './theme';

/** So lange läuft eine Welle, bis sie ausklingt. */
const WAVE_MS = 3200;
/** Jeder Finger löst mehrere Wellen aus, jede etwas schwächer. */
const WAVES = [
  { delay: 0, strength: 1 },
  { delay: 230, strength: 0.75 },
  { delay: 480, strength: 0.5 },
  { delay: 780, strength: 0.3 },
];
/** Erst wenn so lange niemand tippt, erscheint ein Hinweis. */
const HINT_MS = 3000;
const MARK = 190;
const RING = 240;
const MAX_FINGERS = 10;
const NAME = ['MISSION', 'MAILAND'];
const LETTER = 34;
const native = { useNativeDriver: Platform.OS !== 'web' };

type Wave = { key: number; x: number; y: number; turn: number };

/** Verlauf vom Rand nach innen: ein weicher Kamm, dem zwei flachere folgen, wie bei einem Tropfen im Wasser. */
const STOPS = Array.from({ length: 49 }, (_, i) => {
  const r = i / 48;
  const swell = (at: number, width: number, height: number) => height * Math.exp(-(((r - at) / width) ** 2));
  const fade = Math.min(1, (1 - r) / 0.08);
  return { offset: r, opacity: fade * (swell(0.84, 0.05, 0.2) + swell(0.68, 0.055, 0.09) + swell(0.52, 0.06, 0.04)) };
});

/** Eine Welle, die sich in alle Richtungen ausbreitet. Leicht gestaucht und gedreht, denn kein Wellenkamm ist ein perfekter Kreis. */
function Ripple({ x, y, turn, delay, strength, reach, color }: { x: number; y: number; turn: number; delay: number; strength: number; reach: number; color: string }) {
  const [run] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(run, { toValue: 1, duration: WAVE_MS, delay, easing: Easing.out(Easing.sin), ...native });
    animation.start();
    return () => animation.stop();
  }, [run, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x - RING / 2,
        top: y - RING / 2,
        opacity: run.interpolate({ inputRange: [0, 0.05, 0.5, 1], outputRange: [0, strength, strength * 0.55, 0] }),
        transform: [{ rotate: `${turn}deg` }, { scale: run.interpolate({ inputRange: [0, 1], outputRange: [0.06, (2 * reach) / RING] }) }, { scaleX: 1.05 }],
      }}>
      <Svg width={RING} height={RING}>
        <Defs>
          <RadialGradient id="wave" cx="50%" cy="50%" r="50%">
            {STOPS.map(({ offset, opacity }) => (
              <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
            ))}
          </RadialGradient>
        </Defs>
        <Circle cx={RING / 2} cy={RING / 2} r={RING / 2} fill="url(#wave)" />
      </Svg>
    </Animated.View>
  );
}

/** Das Zeichen der App. Mit `on` läuft der rote Faden von links nach rechts hindurch. */
function Mark({ on, color }: { on: Animated.Value; color: string }) {
  const thread = on.interpolate({ inputRange: [0, 0.75, 1], outputRange: [-MARK, 0, 0] });
  const lit = on.interpolate({ inputRange: [0, 0.35, 0.5, 1], outputRange: [0, 0, 1, 1] });
  const svg = { width: MARK, height: MARK, viewBox: `0 0 ${LOGO.size} ${LOGO.size}` };
  return (
    <View style={{ width: MARK, height: MARK }}>
      <Svg {...svg}>
        {LOGO_BODY.map((d) => (
          <Path key={d} d={d} fill="none" stroke={color} strokeWidth={LOGO.width} strokeMiterlimit={20} />
        ))}
        <Circle cx={LOGO_DOT.x} cy={LOGO_DOT.y} r={LOGO_DOT.r} fill={color} />
      </Svg>
      {/* Zwei gegenläufige Verschiebungen legen den Faden frei, ohne ihn zu bewegen. */}
      <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden', transform: [{ translateX: thread }] }]}>
        <Animated.View style={{ transform: [{ translateX: Animated.multiply(thread, -1) }] }}>
          <Svg {...svg}>
            <Path d={LOGO_THREAD} fill="none" stroke={LOGO.red} strokeWidth={LOGO.thread} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: lit }]}>
        <Svg {...svg}>
          <Circle cx={LOGO_DOT.x} cy={LOGO_DOT.y} r={LOGO_DOT.r + 0.3} fill={LOGO.red} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Startbildschirm: Zeichen und Name. Berührungen schlagen Wellen, die das Zeichen in der Mitte wecken und die App öffnen. */
export function Intro({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [on] = useState(() => new Animated.Value(0));
  const [leave] = useState(() => new Animated.Value(0));
  const [hint] = useState(() => new Animated.Value(0));
  const [waves, setWaves] = useState<Wave[]>([]);
  const [from, setFrom] = useState(0);
  const [reduce, setReduce] = useState(false);
  const started = useRef(false);
  const seen = useRef(new Set<string>());
  const count = useRef(0);
  const reach = Math.hypot(width, height);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const timer = setTimeout(() => Animated.timing(hint, { toValue: 1, duration: 500, ...native }).start(), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);

  /** Weckt das Zeichen nach `delay`, dann öffnet sich die App. */
  const wake = useCallback(
    (delay: number) => {
      if (started.current) return;
      started.current = true;
      Animated.timing(hint, { toValue: 0, duration: 200, ...native }).start();
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(on, { toValue: 1, duration: reduce ? 300 : 1000, easing: Easing.inOut(Easing.sin), ...native }),
      ]).start(({ finished }) => {
        if (!finished) return;
        haptic.success();
        Animated.timing(leave, { toValue: 1, duration: reduce ? 250 : 650, easing: Easing.inOut(Easing.sin), ...native }).start(onDone);
      });
    },
    [hint, leave, on, onDone, reduce],
  );

  const touch = (event: GestureResponderEvent) => {
    const { touches, identifier, pageX, pageY } = event.nativeEvent;
    const list = (touches?.length ? touches : [{ identifier, pageX, pageY }]).slice(0, MAX_FINGERS);
    const fresh = list.filter((t) => !seen.current.has(String(t.identifier)));
    seen.current = new Set(list.map((t) => String(t.identifier)));
    if (!fresh.length) return;
    haptic.open();
    if (!reduce) setWaves((all) => [...all, ...fresh.map((t) => ({ key: count.current++, x: t.pageX, y: t.pageY, turn: (count.current * 77) % 360 }))].slice(-MAX_FINGERS));
    if (started.current) return;
    const { pageX: x, pageY: y } = fresh[0];
    setFrom(x);
    // Zeitpunkt, zu dem der erste Wellenkamm die Mitte erreicht: Umkehrung von Easing.out(Easing.sin).
    const share = Math.min(1, Math.hypot(x - width / 2, y - height / 2) / (reach * 0.84));
    wake(reduce ? 0 : Math.max(250, (Math.asin(share) / (Math.PI / 2)) * WAVE_MS));
  };

  /** Hebt ein Stück kurz an, wenn die Welle darunter durchläuft. `place` von 0 (nah am Finger) bis 1. */
  const bob = (place: number, lift: number) => {
    const start = place * 0.45;
    return on.interpolate({ inputRange: [0, start + 0.001, start + 0.2, start + 0.42, start + 0.55], outputRange: [0, 0, reduce ? 0 : -lift, reduce ? 0 : lift * 0.3, 0], extrapolate: 'clamp' });
  };
  const block = LETTER * 7;

  return (
    <Animated.View
      testID="intro"
      accessible
      accessibilityViewIsModal
      accessibilityRole="button"
      accessibilityLabel="Mission Mailand"
      accessibilityHint="Öffnet die App"
      onAccessibilityTap={() => wake(0)}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={touch}
      onResponderStart={touch}
      onResponderRelease={() => seen.current.clear()}
      onResponderTerminate={() => seen.current.clear()}
      style={[StyleSheet.absoluteFill, styles.screen, { backgroundColor: theme.background, opacity: leave.interpolate({ inputRange: [0, 0.25, 1], outputRange: [1, 1, 0] }) }]}>
      {waves.map((wave) => WAVES.map(({ delay, strength }, i) => <Ripple key={`${wave.key}/${i}`} x={wave.x} y={wave.y} turn={wave.turn + i * 50} delay={delay} strength={strength} reach={reach} color={theme.text} />))}

      <Animated.View style={{ transform: [{ translateY: bob(0.1, 9) }, { scale: leave.interpolate({ inputRange: [0, 1], outputRange: [1, reduce ? 1 : 1.5] }) }] }}>
        <Mark on={on} color={theme.text} />
      </Animated.View>

      {/* Beide Wörter haben sieben Buchstaben und stehen deshalb genau übereinander. */}
      <Animated.View style={[styles.name, { top: height / 2 + MARK / 2 + 14, opacity: leave.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        {NAME.map((word, row) => (
          <View key={word} style={styles.word}>
            {[...word].map((letter, i) => {
              const x = width / 2 - block / 2 + (i + 0.5) * LETTER;
              return (
                <Animated.View key={i} style={{ width: LETTER, transform: [{ translateY: bob(Math.min(1, Math.abs(x - from) / width + row * 0.08), 7) }] }}>
                  <Text allowFontScaling={false} style={[styles.letter, { color: theme.text }]}>
                    {letter}
                  </Text>
                </Animated.View>
              );
            })}
          </View>
        ))}
      </Animated.View>

      <Animated.View style={[styles.hint, { opacity: hint }]}>
        <Text style={[type.subhead, { color: theme.secondary }]}>Finger auflegen</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  word: { flexDirection: 'row' },
  letter: { fontSize: 34, lineHeight: 38, fontWeight: '900', textAlign: 'center' },
  hint: { position: 'absolute', bottom: 64, left: 0, right: 0, alignItems: 'center' },
});
