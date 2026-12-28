import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs } from 'react-native-svg';

import { haptic } from '../ui/haptics';
import { type } from '../ui/theme';
import { DARES } from './content';
import { FONT } from './fonts';
import { GameIcon, Glow } from './icons';
import { deckOf, shuffle } from './logic';
import { sound } from './sound';
import { Again, Enter, native, Stage, Title, type PlayProps } from './ui';

/** So lange müssen alle Finger ruhig liegen, bevor es losgeht. */
const HOLD_MS = 2_000;
const STEP_MS = 700;
const SIZE = 150;
const COLORS = ['#FFD60A', '#FF6B5E', '#5EE08A', '#FFFFFF', '#FFA94D'];
const draw = deckOf(DARES);

type Finger = { id: string; x: number; y: number; color: string };

/** Letzter Finger: Einer nach dem anderen scheidet aus. */
export function Finger({ game, theme, setTheme }: PlayProps) {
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
        sound.play('pop');
        const id = order[i++];
        setOut((all) => [...all, id]);
        return;
      }
      clearInterval(timer);
      sound.play('win');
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
    if (now.length > latest.current.length) {
      haptic.select();
      sound.play('beep');
    }
  };
  // Das Ergebnis erscheint auf der anderen Hälfte, damit es den letzten Finger nicht verdeckt.
  const winner = fingers.find((f) => !out.includes(f.id));
  const onTop = !!winner && winner.y > height / 2;
  const clear = () => phase === 'wait' && setFingers([]);

  return (
    <Stage
      game={game}
      // Sobald Finger liegen, gehört ihnen der ganze Bildschirm.
      bare={phase !== 'wait' || fingers.length > 0}
      overlay={
        <View
          testID="fingers"
          pointerEvents={phase === 'done' ? 'box-none' : 'auto'}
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
              {fingers.length === 0 && <GameIcon id="finger" size={Math.min(height * 0.3, 250)} />}
              <Title game={game} size={34} sub={fingers.length ? undefined : 'Zwei bis fünf Personen, je ein Finger. Dann stillhalten.'}>
                {phase === 'pick' ? 'Wer bleibt übrig?' : fingers.length > 1 ? 'Stillhalten …' : fingers.length ? 'Noch mindestens ein Finger' : 'Alle legen einen Finger auf'}
              </Title>
            </View>
          )}
          {fingers.map((f) => (
            <Dot key={f.id} finger={f} out={out.includes(f.id)} winner={phase === 'done' && !out.includes(f.id)} charging={phase === 'wait' && fingers.length > 1} />
          ))}
          {phase === 'done' && (
            <View style={[styles.result, onTop ? { top: insets.top + 60 } : { bottom: insets.bottom + 16 }]}>
              <Enter delay={250} style={styles.card}>
                <Task dare={dare} setDare={setDare} next={() => draw(theme).item} />
              </Enter>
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
        </View>
      }
    />
  );
}

/** Zieht die Aufgabe genau einmal, wenn das Ergebnis erscheint. */
function Task({ dare, setDare, next }: { dare: string; setDare: (dare: string) => void; next: () => string }) {
  const drawn = useRef(false);
  useEffect(() => {
    if (drawn.current) return;
    drawn.current = true;
    setDare(next());
  });
  return (
    <>
      <Text style={[type.subhead, { color: '#32507F', textAlign: 'center', fontWeight: '600' }]}>Der letzte Finger bekommt die Aufgabe</Text>
      <Text accessibilityLiveRegion="polite" style={styles.dare}>{dare}</Text>
    </>
  );
}

/** Leuchtender Ring unter einem Finger. Beim Stillhalten schließt er sich. */
function Dot({ finger, out, winner, charging }: { finger: Finger; out: boolean; winner: boolean; charging: boolean }) {
  const [scale] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));
  const [wave] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(scale, { toValue: out ? 0 : winner ? 1.35 : 1, stiffness: 180, damping: 14, mass: 1, ...native }).start();
  }, [scale, out, winner]);
  useEffect(() => {
    const loops = Animated.parallel([
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: charging ? 1_400 : 5_000, easing: Easing.linear, ...native })),
      Animated.loop(Animated.timing(wave, { toValue: 1, duration: winner ? 900 : 1_500, easing: Easing.out(Easing.quad), ...native })),
    ]);
    loops.start();
    return () => loops.stop();
  }, [spin, wave, charging, winner]);
  const id = `dot${finger.color.slice(1)}`;
  return (
    <Animated.View pointerEvents="none" style={[styles.dot, { left: finger.x - SIZE / 2, top: finger.y - SIZE / 2, transform: [{ scale }] }]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wave, { borderColor: finger.color, opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }), transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [0.8, winner ? 2.1 : 1.45] }) }] }]} />
      <Svg width={SIZE} height={SIZE} viewBox="0 0 150 150">
        <Defs>
          <Glow id={id} list={[[0, '#FFFFFF', 0.95], [0.3, finger.color, 0.85], [0.72, finger.color, 0.28], [1, finger.color, 0]]} />
        </Defs>
        <Circle cx={75} cy={75} r={75} fill={`url(#${id})`} />
        <Circle cx={75} cy={75} r={56} fill="none" stroke={finger.color} strokeWidth={5} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 150 150">
          <Circle cx={75} cy={75} r={67} fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" strokeDasharray="70 35.2" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 22, padding: 32 },
  dot: { position: 'absolute', width: SIZE, height: SIZE },
  wave: { borderRadius: SIZE / 2, borderWidth: 3 },
  result: { position: 'absolute', left: 16, right: 16, gap: 12 },
  card: { backgroundColor: '#F3FAFF', borderRadius: 22, borderCurve: 'continuous', paddingHorizontal: 20, paddingVertical: 18, gap: 6, boxShadow: '0 10px 26px rgba(0,0,0,0.45)' },
  dare: { fontFamily: FONT.round, fontWeight: '700', fontSize: 24, lineHeight: 31, color: '#06264F', textAlign: 'center' },
});
