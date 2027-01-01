import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Button } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';
import { BLACK, BombBody, FUSE_END, WHITE } from './art';
import { PROMPTS } from './content';
import { deckOf } from './logic';
import { sound } from './sound';
import { ButtonRow, display, Fit, fitWord, Label, Players, POP, Stage, Title, usePaint, type PlayProps } from './ui';

const MIN_MS = 15_000;
const MAX_MS = 55_000;
/** Tickt gleichmäßig, damit das Tempo nichts verrät. */
const TICK_MS = 500;
/** So lange gehört der Bildschirm der Explosion, erst dann kommt die Frage. */
const BLAST_MS = 1_500;
const draw = deckOf(PROMPTS);

/** ...BOOM: etwas Passendes sagen und das Handy loswerden, bevor es kracht. */
export function Bomb({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [prompt, setPrompt] = useState(() => draw(theme).item);
  const [first, setFirst] = useState(() => players[Math.floor(Math.random() * players.length)]);
  const [phase, setPhase] = useState<'ready' | 'tick' | 'blast' | 'boom'>('ready');
  const [loser, setLoser] = useState<number>();
  const [lost, setLost] = useState<Record<number, number>>({});
  const beat = useSharedValue(1);
  const shake = useSharedValue(0);

  useEffect(() => {
    if (phase !== 'tick') return;
    sound.play('fuse', true);
    let n = 0;
    const tick = () => {
      sound.play(n++ % 2 ? 'tack' : 'tick');
      if (n % 2) haptic.open();
      beat.set(0);
      beat.set(withTiming(1, { duration: TICK_MS * 0.9, easing: Easing.out(Easing.quad) }));
    };
    tick();
    const timer = setInterval(tick, TICK_MS);
    const end = setTimeout(() => setPhase('blast'), MIN_MS + Math.random() * (MAX_MS - MIN_MS));
    return () => {
      clearInterval(timer);
      clearTimeout(end);
      sound.stop('fuse');
    };
  }, [phase, beat]);

  useEffect(() => {
    if (phase !== 'blast') return;
    sound.play('boom');
    haptic.error();
    const thuds = [90, 190, 320, 480].map((ms) => setTimeout(haptic.open, ms));
    shake.set(1);
    shake.set(withTiming(0, { duration: 800, easing: Easing.out(Easing.quad) }));
    const end = setTimeout(() => setPhase('boom'), BLAST_MS);
    return () => {
      thuds.forEach(clearTimeout);
      clearTimeout(end);
    };
  }, [phase, shake]);

  // Klingt aus: schnelle, immer kleinere Ausschläge.
  const quake = useAnimatedStyle(() => {
    const s = reduced ? 0 : shake.get();
    return { transform: [{ translateX: Math.sin(s * 42) * 22 * s }, { translateY: Math.cos(s * 37) * 16 * s }] };
  });
  const blown = phase === 'blast' || phase === 'boom';

  return (
    // Schwarz, damit beim Beben am Rand nichts Helles aufblitzt.
    <View style={{ flex: 1, backgroundColor: BLACK }}>
      <Animated.View style={[{ flex: 1 }, quake]}>
        <Stage
          game={game}
          bare={phase === 'tick' || phase === 'blast'}
          paint={blown ? { color: BLACK, on: WHITE } : undefined}
          under={blown && <Blast color={game.color} />}
          hud={phase === 'ready' && <Players players={players} active={first} values={lost} />}
          tray={
            phase === 'ready' ? (
              <>
                <ThemeStrip
                  value={theme}
                  onChange={(next) => {
                    setTheme(next);
                    setPrompt(draw(next).item);
                  }}
                />
                <ButtonRow>
                  <Button style={{ flex: 1 }} kind="secondary" label="Anderes Wort" onPress={() => setPrompt(draw(theme).item)} />
                  <Button
                    style={{ flex: 1 }}
                    label="Zünden"
                    onPress={() => {
                      sound.play('ignite');
                      setPhase('tick');
                    }}
                  />
                </ButtonRow>
              </>
            ) : phase === 'boom' ? (
              <>
                <Label detail="Wer das Handy in der Hand hat, verliert die Runde.">Bei wem ist sie hochgegangen?</Label>
                <Players players={players} selected={loser === undefined ? [] : [loser]} onPress={setLoser} />
                <Button
                  label="Weiter"
                  disabled={loser === undefined}
                  onPress={() => {
                    setLost((all) => ({ ...all, [loser!]: (all[loser!] ?? 0) + 1 }));
                    setFirst(loser!);
                    setLoser(undefined);
                    setPrompt(draw(theme).item);
                    setPhase('ready');
                  }}
                />
              </>
            ) : undefined
          }>
          {!blown && (
            <>
              <View accessible style={{ gap: 4 }}>
                <Text style={[type.headline, { color: WHITE }]}>Nennt reihum</Text>
                <Text adjustsFontSizeToFit numberOfLines={3} maxFontSizeMultiplier={1.1} style={[fitWord(prompt, width - 40, 46), { color: WHITE }]}>{prompt}</Text>
              </View>
              <Fit>{(w, h) => <Shell size={Math.min(w * 0.86, h * 0.92, 340)} beat={beat} lit={phase === 'tick'} />}</Fit>
              <Text style={[type.headline, { color: WHITE, textAlign: 'center' }]}>{phase === 'tick' ? 'Antworten und weitergeben!' : `${playerName(state, first)} hält das Handy und beginnt.`}</Text>
            </>
          )}
        </Stage>
      </Animated.View>
    </View>
  );
}

/** Die Bombe. Bei jedem Ticken schlägt sie eine Welle, am Ende der Schnur sitzt die Glut. */
function Shell({ size, beat, lit }: { size: number; beat: SharedValue<number>; lit: boolean }) {
  const { color } = usePaint();
  const unit = size / 120;
  const body = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.06 * (1 - beat.get()) }] }));
  const wave = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - beat.get()), transform: [{ scale: 1 + 0.45 * beat.get() }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[{ position: 'absolute', left: 12 * unit, top: 30 * unit, width: 80 * unit, height: 80 * unit, borderRadius: 40 * unit, borderWidth: 4, borderColor: WHITE }, wave]} />
      <Animated.View style={[StyleSheet.absoluteFill, body]}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <BombBody color={color} />
        </Svg>
        <View style={{ position: 'absolute', left: FUSE_END.x * unit, top: FUSE_END.y * unit }}>
          {lit && SPARKS.map((i) => <Spark key={i} index={i} size={size} />)}
          <Glow size={18 * unit} lit={lit} />
        </View>
      </Animated.View>
    </View>
  );
}

function Glow({ size, lit }: { size: number; lit: boolean }) {
  const flicker = useSharedValue(0);
  useEffect(() => {
    flicker.set(lit ? withRepeat(withSequence(...[0.8, 0.2, 1, 0.4, 0].map((to, i) => withTiming(to, { duration: 60 + i * 17 }))), -1) : 0);
  }, [lit, flicker]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.4 * flicker.get() }] }));
  return <Animated.View style={[{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: lit ? '#F7C51E' : WHITE }, style]} />;
}

const SPARKS = Array.from({ length: 9 }, (_, i) => i);
/** Funke, der von der Glut wegfliegt. */
function Spark({ index, size }: { index: number; size: number }) {
  const fly = useSharedValue(0);
  useEffect(() => {
    fly.set(withDelay((index * 137) % 600, withRepeat(withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) }), -1)));
  }, [fly, index]);
  const angle = index * 2.4;
  const far = size * (0.13 + ((index * 7) % 5) * 0.03);
  const style = useAnimatedStyle(() => {
    const t = fly.get();
    return { opacity: interpolate(t, [0, 0.05, 0.7, 1], [0, 1, 0.9, 0]), transform: [{ translateX: Math.cos(angle) * far * t }, { translateY: Math.sin(angle) * far * t + size * 0.04 * t * t }, { scale: 1.2 - t * 0.8 }] };
  });
  return <Animated.View style={[styles.spark, { backgroundColor: index % 2 ? WHITE : '#F7C51E' }, style]} />;
}

const SHARDS = Array.from({ length: 18 }, (_, i) => i);

/** Explosion: Farbkreise jagen über den Bildschirm, bis nur noch Schwarz und das Wort bleiben. */
function Blast({ color }: { color: string }) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const word = useSharedValue(0);
  useEffect(() => {
    word.set(withDelay(180, withSpring(1, POP)));
  }, [word]);
  const pop = useAnimatedStyle(() => ({ opacity: Math.min(1, word.get() * 4), transform: [{ scale: reduced ? 1 : 0.6 + 0.4 * word.get() }, { rotate: '-6deg' }] }));
  const center = { left: width / 2, top: height * 0.38 };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {!reduced && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: color }]}>
          {[WHITE, '#F7C51E', '#F28C28', color, BLACK].map((fill, i) => <Wave key={i} fill={fill} delay={i * 75} reach={Math.hypot(width, height) * 1.3} at={center} />)}
          {SHARDS.map((i) => <Shard key={i} index={i} reach={height * 0.75} at={center} />)}
        </View>
      )}
      <Animated.View style={[{ position: 'absolute', left: 12, right: 12, top: center.top - width * 0.17 }, pop]}>
        <Text accessibilityRole="header" allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[display(width * 0.29), { color: WHITE, textAlign: 'center', fontWeight: '900' }]}>BOOM</Text>
      </Animated.View>
    </View>
  );
}

type At = { left: number; top: number };
function Wave({ fill, delay, reach, at }: { fill: string; delay: number; reach: number; at: At }) {
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(withDelay(delay, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) })));
  }, [grow, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: grow.get() }] }));
  return <Animated.View style={[{ position: 'absolute', left: at.left - reach, top: at.top - reach, width: reach * 2, height: reach * 2, borderRadius: reach, backgroundColor: fill }, style]} />;
}

function Shard({ index, reach, at }: { index: number; reach: number; at: At }) {
  const fly = useSharedValue(0);
  useEffect(() => {
    fly.set(withDelay(60, withTiming(1, { duration: BLAST_MS - 200, easing: Easing.out(Easing.cubic) })));
  }, [fly]);
  const angle = index * 2.4;
  const far = reach * (0.45 + ((index * 7) % 6) * 0.12);
  const size = 12 + ((index * 5) % 4) * 8;
  const style = useAnimatedStyle(() => {
    const t = fly.get();
    return { opacity: interpolate(t, [0, 0.05, 0.75, 1], [0, 1, 1, 0]), transform: [{ translateX: Math.cos(angle) * far * t }, { translateY: Math.sin(angle) * far * t + reach * 0.2 * t * t }, { rotate: `${(index % 2 ? 1 : -1) * 320 * t}deg` }] };
  });
  return <Animated.View style={[{ position: 'absolute', ...at, width: size, height: size, borderRadius: index % 3 ? 4 : size / 2, backgroundColor: [WHITE, '#F7C51E', '#F28C28', '#D92D20'][index % 4] }, style]} />;
}

const styles = StyleSheet.create({
  spark: { position: 'absolute', left: -4, top: -4, width: 8, height: 8, borderRadius: 4 },
});
