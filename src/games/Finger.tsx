import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { haptic } from '../ui/haptics';
import { Button } from '../ui/components';
import { type } from '../ui/theme';
import { BLACK, GameArt, WHITE } from './art';
import { shuffle } from './logic';
import { sound } from './sound';
import { display, Enter, Fit, gamePaint, POP, Stage, Title, type PlayProps } from './ui';

/** So lange müssen alle Finger ruhig liegen, bevor es losgeht. */
const HOLD_MS = 2_000;
const STEP_MS = 700;
const SIZE = 150;
/** Helle Spielerfarben, auf denen schwarze Schrift lesbar ist. */
const COLORS = ['#F7C51E', '#F487B6', '#A9CF3F', WHITE, '#F28C28', '#7FD8F2', '#C7A8F7', '#CFA678'];
/** So nah am Mittelpunkt gilt ein Tippen dem Punkt, der schon daliegt. */
const HIT = 55;

type Finger = { id: string; x: number; y: number; color: string };

/**
 * Letzter Finger: Einer nach dem anderen scheidet aus. Das iPhone erkennt höchstens fünf Finger gleichzeitig und bricht
 * beim sechsten alle ab. Mit `taps` tippen deshalb alle nacheinander, und ihr Punkt bleibt liegen.
 */
export function Finger({ game, taps }: PlayProps & { taps: boolean }) {
  const { width, height } = useWindowDimensions();
  const [fingers, setFingers] = useState<Finger[]>([]);
  const [out, setOut] = useState<string[]>([]);
  const [phase, setPhase] = useState<'wait' | 'pick' | 'done'>('wait');
  const latest = useRef(fingers);
  const count = useRef(0);
  useEffect(() => {
    latest.current = fingers;
  });

  // Jeder neue oder gehobene Finger beginnt das Warten von vorn. Bewegen ist egal.
  const ids = fingers.map((f) => f.id).join();
  useEffect(() => {
    if (taps || phase !== 'wait' || !ids.includes(',')) return;
    const timer = setTimeout(() => setPhase('pick'), HOLD_MS);
    return () => clearTimeout(timer);
  }, [ids, phase, taps]);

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
    if (taps || phase !== 'wait') return;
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
  /** Setzt einen Punkt, oder nimmt den angetippten wieder weg. */
  const tap = (e: GestureResponderEvent) => {
    if (!taps || phase !== 'wait') return;
    let next = fingers;
    for (const { pageX: x, pageY: y } of e.nativeEvent.changedTouches) {
      const hit = next.find((f) => Math.hypot(f.x - x, f.y - y) < HIT);
      const color = COLORS.find((c) => !next.some((f) => f.color === c));
      if (hit) next = next.filter((f) => f !== hit);
      else if (color) next = [...next, { id: `t${count.current++}`, x, y, color }];
    }
    if (next === fingers) return;
    if (next.length > fingers.length) sound.play('beep');
    haptic.select();
    setFingers(next);
  };
  const winner = fingers.find((f) => !out.includes(f.id));
  const done = phase === 'done' && winner;
  // Das Ergebnis steht auf der anderen Hälfte, damit der letzte Finger es nicht verdeckt.
  const onTop = !!winner && winner.y > height * 0.42;
  const clear = () => !taps && phase === 'wait' && setFingers([]);

  return (
    <Stage
      game={game}
      paint={done ? { color: winner.color, on: BLACK } : gamePaint(game)}
      // Sobald Finger liegen, gehört ihnen der ganze Bildschirm.
      bare={phase !== 'wait' || fingers.length > 0}
      under={
        <View
          testID="fingers"
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => phase === 'wait'}
          onResponderTerminationRequest={() => false}
          onResponderGrant={(e) => track(e)}
          onResponderStart={(e) => (taps ? tap(e) : track(e))}
          onResponderMove={(e) => track(e)}
          onResponderEnd={(e) => track(e, true)}
          onResponderRelease={clear}
          onResponderTerminate={clear}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {done && <Flood finger={winner} from={game.color} reach={Math.hypot(width, height)} />}
            {fingers.map((f) => (
              <Dot key={f.id} finger={f} out={out.includes(f.id)} winner={!!done && !out.includes(f.id)} charge={!taps && phase === 'wait' && fingers.length > 1 ? ids : undefined} />
            ))}
          </View>
        </View>
      }
      tray={
        done ? (
          <Button
            label="Noch einmal"
            onPress={() => {
              setFingers([]);
              setOut([]);
              setPhase('wait');
            }}
          />
        ) : (
          taps && phase === 'wait' && <Button label={fingers.length > 1 ? 'Auslosen' : 'Mindestens 2 Personen'} disabled={fingers.length < 2} onPress={() => setPhase('pick')} />
        )
      }>
      {done ? (
        <View pointerEvents="none" style={{ flex: 1, justifyContent: onTop ? 'flex-start' : 'flex-end' }}>
          <Enter delay={200}>
            <Text style={[type.headline, { color: BLACK }]}>Der letzte Finger</Text>
            <Text accessibilityLiveRegion="polite" adjustsFontSizeToFit numberOfLines={2} maxFontSizeMultiplier={1.1} style={[display(56), { color: BLACK }]}>Du bist es!</Text>
          </Enter>
        </View>
      ) : (
        <View pointerEvents="none" style={{ flex: 1, gap: 16 }}>
          <Title size={40} sub={fingers.length ? undefined : taps ? 'Nacheinander, jeder an eine freie Stelle.' : 'Zwei bis fünf Personen, je ein Finger. Dann stillhalten.'}>
            {phase === 'pick' ? 'Wer bleibt übrig?' : taps ? (fingers.length ? `${fingers.length} von ${COLORS.length} dabei` : 'Tippt alle einmal auf den Bildschirm') : fingers.length > 1 ? 'Stillhalten' : fingers.length ? 'Noch mindestens ein Finger' : 'Alle legen einen Finger auf'}
          </Title>
          <Fit>{(w, h) => fingers.length === 0 && <Breathe><GameArt id="finger" color={game.color} size={Math.min(w * 0.75, h * 0.8, 280)} /></Breathe>}</Fit>
        </View>
      )}
    </Stage>
  );
}

/** Lädt zum Berühren ein. */
function Breathe({ children }: { children: React.ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: 1_100, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 - 0.06 * t.get() }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Die Farbe des letzten Fingers läuft über den ganzen Bildschirm. */
function Flood({ finger, from, reach }: { finger: Finger; from: string; reach: number }) {
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [grow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: grow.get() }] }));
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: from, overflow: 'hidden' }]}>
      <Animated.View style={[{ position: 'absolute', left: finger.x - reach, top: finger.y - reach, width: reach * 2, height: reach * 2, borderRadius: reach, backgroundColor: finger.color }, style]} />
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING = 66;
const AROUND = 2 * Math.PI * RING;

/** Scheibe unter einem Finger. Beim Stillhalten schließt sich der Ring, dann geht es los. */
function Dot({ finger, out, winner, charge }: { finger: Finger; out: boolean; winner: boolean; charge?: string }) {
  const scale = useSharedValue(0);
  const ring = useSharedValue(0);
  useEffect(() => {
    scale.set(out ? withTiming(0, { duration: 180 }) : withSpring(winner ? 1.15 : 1, POP));
  }, [scale, out, winner]);
  useEffect(() => {
    // Kommt ein Finger dazu, beginnt der Ring von vorn. Er zeigt die Wartezeit und läuft deshalb auch bei reduzierter Bewegung.
    if (charge === undefined) return;
    ring.set(0);
    ring.set(withTiming(1, { duration: HOLD_MS, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
  }, [ring, charge]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const dash = useAnimatedProps(() => ({ strokeDashoffset: AROUND * (1 - ring.get()) }));
  const color = winner ? BLACK : finger.color;
  return (
    <Animated.View style={[styles.dot, { left: finger.x - SIZE / 2, top: finger.y - SIZE / 2 }, pop]}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 150 150">
        <Circle cx={75} cy={75} r={50} fill={color} />
        <Circle cx={75} cy={75} r={RING} fill="none" stroke={color} strokeWidth={8} opacity={0.3} />
        <AnimatedCircle animatedProps={dash} cx={75} cy={75} r={RING} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${AROUND}`} transform="rotate(-90 75 75)" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', width: SIZE, height: SIZE },
});
