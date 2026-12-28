import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { DARES } from './content';
import { deckOf, shuffle } from './logic';
import { Again, Stage, type PlayProps } from './ui';

/** So lange müssen alle Finger ruhig liegen, bevor es losgeht. */
const HOLD_MS = 2_000;
const STEP_MS = 700;
const SIZE = 124;
const COLORS = ['#FFD60A', '#FF6B5E', '#5EE08A', '#FFFFFF', '#FFA94D'];
const draw = deckOf(DARES);

type Finger = { id: string; x: number; y: number; color: string };

/** Letzter Finger: Einer nach dem anderen scheidet aus. */
export function Finger({ game, theme, setTheme }: PlayProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [fingers, setFingers] = useState<Finger[]>([]);
  const [out, setOut] = useState<string[]>([]);
  const [phase, setPhase] = useState<'wait' | 'pick' | 'done'>('wait');
  const [dare, setDare] = useState('');
  const latest = useRef(fingers);
  useEffect(() => {
    latest.current = fingers;
  });

  // Jeder neue oder gehobene Finger beginnt das Warten von vorn. Bewegen ist egal.
  const ids = fingers.map((f) => f.id).join();
  useEffect(() => {
    if (phase !== 'wait' || !ids.includes(',')) return;
    const timer = setTimeout(() => setPhase('pick'), HOLD_MS);
    return () => clearTimeout(timer);
  }, [ids, phase]);

  useEffect(() => {
    if (phase !== 'pick') return;
    const order = shuffle(latest.current.map((f) => f.id)).slice(1);
    let i = 0;
    const timer = setInterval(() => {
      if (i < order.length) {
        haptic.open();
        const id = order[i++];
        setOut((all) => [...all, id]);
        return;
      }
      clearInterval(timer);
      haptic.success();
      setPhase('done');
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [phase]);

  const track = (e: GestureResponderEvent, ended = false) => {
    if (phase !== 'wait') return;
    const { touches, changedTouches } = e.nativeEvent;
    const gone = new Set(ended ? changedTouches.map((t) => String(t.identifier)) : []);
    const now = touches.filter((t) => !gone.has(String(t.identifier))).slice(0, COLORS.length);
    setFingers((all) => {
      const kept = new Map(all.map((f) => [f.id, f.color]));
      const free = COLORS.filter((c) => !now.some((t) => kept.get(String(t.identifier)) === c));
      return now.map((t) => ({ id: String(t.identifier), x: t.pageX, y: t.pageY, color: kept.get(String(t.identifier)) ?? free.shift()! }));
    });
    if (now.length > latest.current.length) haptic.select();
  };
  // Das Ergebnis erscheint auf der anderen Hälfte, damit es den letzten Finger nicht verdeckt.
  const winner = fingers.find((f) => !out.includes(f.id));
  const onTop = !!winner && winner.y > height / 2;
  const clear = () => phase === 'wait' && setFingers([]);

  return (
    <Stage color={game.color}>
      <View
        testID="fingers"
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => phase === 'wait'}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => track(e)}
        onResponderStart={(e) => track(e)}
        onResponderMove={(e) => track(e)}
        onResponderEnd={(e) => track(e, true)}
        onResponderRelease={clear}
        onResponderTerminate={clear}>
        {phase !== 'done' && (
          <View pointerEvents="none" style={styles.center}>
            <Symbol name={game.symbol} size={64} color="#FFFFFF" />
            <Text accessibilityLiveRegion="polite" style={[type.title, styles.text]}>
              {phase === 'pick' ? 'Wer bleibt übrig?' : fingers.length > 1 ? 'Stillhalten …' : fingers.length ? 'Noch mindestens ein Finger' : 'Alle legen einen Finger auf'}
            </Text>
          </View>
        )}
        {fingers.map((f) => (
          <Dot key={f.id} finger={f} out={out.includes(f.id)} winner={phase === 'done' && !out.includes(f.id)} />
        ))}
      </View>
      {phase === 'done' && (
        <View style={[styles.result, onTop ? { top: insets.top + 60 } : { bottom: insets.bottom + 16 }, { backgroundColor: colors.card }]}>
          <ResultText dare={dare} setDare={setDare} next={() => draw(theme).item} />
          <Again
            game={game}
            theme={theme}
            setTheme={setTheme}
            label="Noch einmal"
            onPress={() => {
              setFingers([]);
              setOut([]);
              setDare('');
              setPhase('wait');
            }}
          />
        </View>
      )}
    </Stage>
  );
}

/** Zieht die Aufgabe genau einmal, wenn das Ergebnis erscheint. */
function ResultText({ dare, setDare, next }: { dare: string; setDare: (dare: string) => void; next: () => string }) {
  const colors = useTheme();
  const drawn = useRef(false);
  useEffect(() => {
    if (drawn.current) return;
    drawn.current = true;
    setDare(next());
  });
  return (
    <>
      <Text style={[type.subhead, { color: colors.secondary, textAlign: 'center' }]}>Der letzte Finger bekommt die Aufgabe</Text>
      <Text accessibilityLiveRegion="polite" style={[type.title2, { color: colors.text, textAlign: 'center' }]}>{dare}</Text>
    </>
  );
}

function Dot({ finger, out, winner }: { finger: Finger; out: boolean; winner: boolean }) {
  const [scale] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(scale, { toValue: out ? 0 : winner ? 1.5 : 1, stiffness: 180, damping: 14, mass: 1, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [scale, out, winner]);
  return <Animated.View pointerEvents="none" style={[styles.dot, { left: finger.x - SIZE / 2, top: finger.y - SIZE / 2, borderColor: finger.color, backgroundColor: `${finger.color}55`, transform: [{ scale }] }]} />;
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 32 },
  text: { color: '#FFFFFF', textAlign: 'center' },
  dot: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 6 },
  result: { position: 'absolute', left: 16, right: 16, gap: 14, padding: 20, borderRadius: 28, borderCurve: 'continuous' },
});
