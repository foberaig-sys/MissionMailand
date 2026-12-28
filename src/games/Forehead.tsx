import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Row } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { BLACK, WHITE } from './art';
import { TERMS } from './content';
import { deckOf } from './logic';
import { sound } from './sound';
import { Again, Enter, fitWord, Pass, Players, Sheet, Stage, Title, useCountdown, usePlayerPaint, type Paint, type PlayProps } from './ui';

const ROUND_MS = 60_000;
const READY_MS = 4_000;
/** So lange bleibt „Richtig“ oder „Weiter“ stehen. */
const FLASH_MS = 700;
const RIGHT: Paint = { color: '#1F8A4C', on: WHITE };
const SKIP: Paint = { color: BLACK, on: WHITE };
const draw = deckOf(TERMS);

type Tilt = 'down' | 'up';

/** Meldet, wenn das Handy nach unten oder oben kippt, und wie herum es quer gehalten wird. */
function useTilt(active: boolean, onTilt: (tilt: Tilt) => void) {
  const [turn, setTurn] = useState(90);
  const latest = useRef(onTilt);
  useEffect(() => {
    latest.current = onTilt;
  });
  useEffect(() => {
    if (!active) return;
    // Erst wieder scharf, wenn das Handy gerade gehalten wurde.
    let armed = false;
    let sub: { remove: () => void } | undefined;
    try {
      // Erst hier laden: Fehlt der Sensor in einem älteren Build, bleibt das Antippen.
      const { Accelerometer } = require('expo-sensors') as typeof import('expo-sensors');
      Accelerometer.setUpdateInterval(80);
      sub = Accelerometer.addListener(({ x, z }) => {
        if (Math.abs(z) < 0.4) {
          armed = true;
          if (Math.abs(x) > 0.6) setTurn(x < 0 ? 90 : -90);
        } else if (armed && Math.abs(z) > 0.75) {
          armed = false;
          latest.current(z > 0 ? 'down' : 'up');
        }
      });
    } catch {
      sub = undefined;
    }
    return () => sub?.remove();
  }, [active]);
  return turn;
}

/** Stirnraten: Begriff an der Stirn, die anderen erklären. */
export function Forehead({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const { width, height } = useWindowDimensions();
  const paintOf = usePlayerPaint();
  const colors = useTheme();
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<'pass' | 'ready' | 'play' | 'result'>('pass');
  const [until, setUntil] = useState<number>();
  const [word, setWord] = useState('');
  const [list, setList] = useState<{ word: string; ok: boolean }[]>([]);
  const [flash, setFlash] = useState<boolean>();
  const [scores, setScores] = useState<Record<number, number>>({});
  const player = players[at % players.length];
  const right = list.filter((x) => x.ok).length;

  const left = useCountdown(until, () => {
    if (phase === 'ready') {
      setWord(draw(theme).item);
      setPhase('play');
      setUntil(Date.now() + ROUND_MS);
      sound.play('win');
      haptic.open();
      return;
    }
    sound.play('wrong');
    haptic.success();
    setUntil(undefined);
    setFlash(undefined);
    setScores((all) => ({ ...all, [player]: (all[player] ?? 0) + right }));
    setPhase('result');
  });

  const answer = (ok: boolean) => {
    if (phase !== 'play' || flash !== undefined) return;
    sound.play(ok ? 'right' : 'pop');
    (ok ? haptic.success : haptic.error)();
    setList((all) => [...all, { word, ok }]);
    setFlash(ok);
  };
  useEffect(() => {
    if (flash === undefined) return;
    const timer = setTimeout(() => {
      setWord(draw(theme).item);
      setFlash(undefined);
    }, FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash, theme]);
  // Die letzten Sekunden zählen hörbar herunter, ebenso der Start.
  const seconds = Math.ceil(left / 1000);
  const counting = (phase === 'ready' && seconds > 0) || (phase === 'play' && seconds > 0 && seconds <= 5);
  useEffect(() => {
    if (counting) sound.play('beep');
  }, [counting, seconds]);
  const turn = useTilt(phase === 'ready' || phase === 'play', (tilt) => answer(tilt === 'down'));

  if (phase === 'pass') {
    return (
      <Pass
        game={game}
        player={player}
        text="Halte es gleich quer an die Stirn, Bildschirm nach außen."
        onReady={() => {
          setList([]);
          setPhase('ready');
          setUntil(Date.now() + READY_MS);
        }}
      />
    );
  }
  if (phase === 'result') {
    return (
      <Stage
        scroll
        game={game}
        paint={paintOf(player)}
        hud={<Players players={players} active={player} values={scores} />}
        tray={
          <Again
            theme={theme}
            setTheme={setTheme}
            label={`Weiter mit ${playerName(state, players[(at + 1) % players.length])}`}
            onPress={() => {
              setAt(at + 1);
              setPhase('pass');
            }}
          />
        }>
        <Title size={44} sub={`${playerName(state, player)} hatte 60 Sekunden.`}>{`${right} erraten`}</Title>
        {list.length > 0 && (
          <Enter>
            <Sheet style={{ padding: 0, paddingVertical: 6, gap: 0 }}>
              {list.map((x, i) => (
                <Row key={i} title={x.word} color={x.ok ? undefined : colors.secondary} trailing={<Symbol name={x.ok ? 'checkmark.circle.fill' : 'arrow.uturn.right'} size={20} color={x.ok ? RIGHT.color : colors.secondary} />} />
              ))}
            </Sheet>
          </Enter>
        )}
      </Stage>
    );
  }
  const shown = phase === 'ready' ? `${Math.max(1, seconds)}` : flash === undefined ? word : flash ? 'Richtig!' : 'Weiter';
  const paint = flash === undefined ? paintOf(player) : flash ? RIGHT : SKIP;
  const ink = { color: paint.on };
  return (
    <Stage
      bare
      game={game}
      paint={paint}
      under={
        // Quer gedreht, damit lange Wörter groß Platz haben. Ohne Kippen geht es auch mit Antippen.
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <View style={[styles.wide, { width: height, height: width, transform: [{ rotate: `${turn}deg` }] }]}>
            {phase === 'play' && until !== undefined && flash === undefined && <Drain until={until} />}
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, { paddingHorizontal: 72, paddingBottom: phase === 'play' ? 44 : 0 }]}>
              <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={2} style={[fitWord(shown, height - 160, phase === 'ready' ? 180 : 116), ink, { textAlign: 'center' }]}>
                {shown}
              </Text>
              {phase === 'ready' && <Text allowFontScaling={false} style={[type.title2, ink]}>Handy an die Stirn</Text>}
            </View>
            {phase === 'play' && flash === undefined && (
              <>
                <Zone label="Weiter" icon="arrow.uturn.right" color={paint.on} onPress={() => answer(false)} />
                <Zone end label="Richtig" icon="checkmark" color={paint.on} onPress={() => answer(true)} />
                <View pointerEvents="none" accessible accessibilityLabel={`${seconds} Sekunden`} style={styles.clock}>
                  <Avatar player={player} size={32} ring />
                  <Text allowFontScaling={false} style={[type.title, ink, { fontVariant: ['tabular-nums'] }]}>{seconds}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      }
    />
  );
}

/** Die Zeit läuft als dunkle Fläche über den Bildschirm. So sehen alle, wie viel noch bleibt. */
function Drain({ until }: { until: number }) {
  const { height } = useWindowDimensions();
  const gone = useSharedValue(0);
  useEffect(() => {
    const rest = Math.max(0, until - Date.now());
    gone.set(1 - rest / ROUND_MS);
    // Zeigt die Zeit an und ist keine Zierde, läuft deshalb auch bei reduzierter Bewegung.
    gone.set(withTiming(1, { duration: rest, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
  }, [gone, until]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (gone.get() - 1) * height }] }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#00000029' }, style]} />;
}

/** Eine Hälfte des Bildschirms zum Antippen. */
const Zone = ({ label, icon, color, end, onPress }: { label: string; icon: 'checkmark' | 'arrow.uturn.right'; color: string; end?: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.zone, end ? { right: 0, justifyContent: 'flex-end' } : { left: 0 }, pressed && { opacity: 0.5 }]}>
    <Symbol name={icon} size={20} color={color} />
    <Text allowFontScaling={false} style={[type.title2, { color }]}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  wide: { overflow: 'hidden' },
  zone: { position: 'absolute', top: 0, bottom: 0, width: '50%', flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 64, paddingBottom: 28 },
  clock: { position: 'absolute', left: 0, right: 0, bottom: 24, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
});
