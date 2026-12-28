import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';
import { PROMPTS } from './content';
import { FONT } from './fonts';
import { BombBody, Glow, Spark } from './icons';
import { deckOf } from './logic';
import { sound } from './sound';
import { ButtonRow, Enter, fitWord, GameButton, INK, native, Players, Stage, Title, useReduced, useRoom, type PlayProps } from './ui';

const MIN_MS = 15_000;
const MAX_MS = 55_000;
/** Tickt gleichmäßig, damit das Tempo nichts verrät. */
const TICK_MS = 500;
/** So lange gehört der Bildschirm der Explosion, erst dann kommt die Frage. */
const BLAST_MS = 1_700;
const draw = deckOf(PROMPTS);

/** ...BOOM: etwas Passendes sagen und das Handy loswerden, bevor es kracht. */
export function Bomb({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const { width } = useWindowDimensions();
  const room = useRoom(535);
  const [prompt, setPrompt] = useState(() => draw(theme).item);
  const [first, setFirst] = useState(() => players[Math.floor(Math.random() * players.length)]);
  const [phase, setPhase] = useState<'ready' | 'tick' | 'blast' | 'boom'>('ready');
  const [loser, setLoser] = useState<number>();
  const [lost, setLost] = useState<Record<number, number>>({});
  const [pulse] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const size = Math.min(width * 0.8, room, 360);

  useEffect(() => {
    if (phase !== 'tick') return;
    sound.play('fuse', true);
    let n = 0;
    const beat = () => {
      sound.play(n++ % 2 ? 'tack' : 'tick');
      if (n % 2) haptic.open();
      pulse.setValue(1);
      Animated.timing(pulse, { toValue: 0, duration: TICK_MS * 0.85, easing: Easing.out(Easing.quad), ...native }).start();
    };
    beat();
    const timer = setInterval(beat, TICK_MS);
    const end = setTimeout(() => setPhase('blast'), MIN_MS + Math.random() * (MAX_MS - MIN_MS));
    return () => {
      clearInterval(timer);
      clearTimeout(end);
      sound.stop('fuse');
    };
  }, [phase, pulse]);

  useEffect(() => {
    if (phase !== 'blast') return;
    sound.play('boom');
    haptic.error();
    const thuds = [90, 190, 320, 480].map((ms) => setTimeout(haptic.open, ms));
    shake.setValue(1);
    Animated.timing(shake, { toValue: 0, duration: 900, easing: Easing.out(Easing.quad), ...native }).start();
    const end = setTimeout(() => setPhase('boom'), BLAST_MS);
    return () => {
      thuds.forEach(clearTimeout);
      clearTimeout(end);
    };
  }, [phase, shake]);

  // Klingt aus: schnelle, immer kleinere Ausschläge.
  const jolt = (reach: number, flip: number) =>
    shake.interpolate({ inputRange: Array.from({ length: 13 }, (_, i) => i / 12), outputRange: Array.from({ length: 13 }, (_, i) => (i / 12) * reach * (i % 2 ? flip : -flip)) });
  const blown = phase === 'blast' || phase === 'boom';
  const name = playerName(state, first);

  return (
    <Animated.View style={{ flex: 1, backgroundColor: '#000000', transform: [{ translateX: jolt(26, 1) }, { translateY: jolt(18, -1) }] }}>
      <Stage
        game={game}
        bare={phase === 'tick' || phase === 'blast'}
        overlay={blown && <Blast />}
        hud={phase === 'ready' && <Players players={players} active={first} values={lost} />}
        footer={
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
                <GameButton game={game} tone="dark" label="Neues Stichwort" onPress={() => setPrompt(draw(theme).item)} />
                <GameButton
                  game={game}
                  label="Zünden"
                  icon={<Symbol name="flame.fill" size={19} color="#2B0C00" />}
                  onPress={() => {
                    sound.play('ignite');
                    setPhase('tick');
                  }}
                />
              </ButtonRow>
            </>
          ) : undefined
        }>
        {!blown && (
          <>
            <Sign prompt={prompt} />
            <View style={{ width: size, height: size }}>
              <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }, { rotate: pulse.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-2.5deg'] }) }] }}>
                <Shell size={size} />
                {phase === 'tick' && <Fuse size={size} />}
              </Animated.View>
            </View>
            <Text style={[type.headline, styles.hint]}>{phase === 'tick' ? 'Antworten und weitergeben!' : `${name} beginnt und hält das Handy.`}</Text>
          </>
        )}
      </Stage>
      {phase === 'boom' && (
        <View style={styles.after}>
          <Enter style={{ gap: 14 }}>
            <Title game={game} size={30}>Bei wem ist sie hochgegangen?</Title>
            <Players players={players} selected={loser === undefined ? [] : [loser]} onPress={setLoser} />
            <ButtonRow>
              <GameButton
                game={game}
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
            </ButtonRow>
          </Enter>
        </View>
      )}
    </Animated.View>
  );
}

/** Warnschild mit dem Stichwort. */
function Sign({ prompt }: { prompt: string }) {
  const { width } = useWindowDimensions();
  return (
    <View accessible style={styles.sign}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id="hazard" width={28} height={28} patternUnits="userSpaceOnUse">
            <Rect width={28} height={28} fill="#FFC21A" />
            <Path d="M-7 21L21-7H35L-7 35zM21 35L35 21V35z" fill="#17120A" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#hazard)" />
      </Svg>
      <View style={styles.signFace}>
        <Text style={styles.signSmall}>NENNT REIHUM</Text>
        <Text adjustsFontSizeToFit numberOfLines={3} style={[styles.signText, fitWord(prompt, Math.min(width, 480) - 96, 40)]}>{prompt}</Text>
      </View>
    </View>
  );
}

const Shell = memo(function Shell({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <BombBody />
    </Svg>
  );
});

/** Brennendes Ende der Zündschnur: flackernde Flamme und sprühende Funken. */
function Fuse({ size }: { size: number }) {
  const [flicker] = useState(() => new Animated.Value(0));
  const star = size * 0.42;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([0.8, 0.25, 1, 0.45, 0].map((toValue, i) => Animated.timing(flicker, { toValue, duration: 70 + i * 17, ...native }))),
    );
    loop.start();
    return () => loop.stop();
  }, [flicker]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: (97 / 120) * size, top: (20 / 120) * size }}>
      {SPARKS.map((spark, i) => <Ember key={i} {...spark} size={size} />)}
      <Animated.View style={{ position: 'absolute', left: -star / 2, top: -star / 2, transform: [{ scale: flicker.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.25] }) }, { rotate: flicker.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '16deg'] }) }] }}>
        <Svg width={star} height={star} viewBox="-22 -22 44 44">
          <Spark />
        </Svg>
      </Animated.View>
    </View>
  );
}

const SPARKS = Array.from({ length: 12 }, (_, i) => ({ angle: i * 2.4, reach: 0.22 + ((i * 7) % 5) * 0.05, delay: (i * 137) % 600, color: ['#FFF3B0', '#FFC23C', '#FF7A1A'][i % 3] }));
function Ember({ angle, reach, delay, color, size }: (typeof SPARKS)[number] & { size: number }) {
  const [fly] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(Animated.timing(fly, { toValue: 1, duration: 620, easing: Easing.out(Easing.quad), ...native })),
    ]);
    loop.start();
    return () => loop.stop();
  }, [fly, delay]);
  const far = reach * size;
  return (
    <Animated.View
      style={[
        styles.ember,
        {
          backgroundColor: color,
          opacity: fly.interpolate({ inputRange: [0, 0.05, 0.7, 1], outputRange: [0, 1, 0.9, 0] }),
          transform: [
            { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * far] }) },
            // Fällt gegen Ende leicht nach unten.
            { translateY: fly.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, Math.sin(angle) * far * 0.8, Math.sin(angle) * far + size * 0.07] }) },
            { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [1.3, 0.3] }) },
          ],
        },
      ]}
    />
  );
}

/** Zackiger Stern um 0/0. */
const burst = (points: number, outer: number, inner: number) =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points;
    const r = (i % 2 ? inner : outer) * (1 + 0.13 * Math.sin(i * 5.1));
    return `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  }).join('L')}z`;
const SMOKE = Array.from({ length: 11 }, (_, i) => ({ angle: i * 2.1, far: 0.24 + ((i * 5) % 4) * 0.11, size: 0.5 + ((i * 3) % 4) * 0.13, color: ['#2A2422', '#453A35', '#5C4A40', '#7A3A1C'][i % 4] }));
const DEBRIS = Array.from({ length: 22 }, (_, i) => ({ angle: i * 2.4, far: 0.6 + ((i * 7) % 6) * 0.13, size: 8 + ((i * 5) % 4) * 6, spin: (i % 2 ? 1 : -1) * (240 + i * 25), color: ['#16181C', '#FFB02E', '#3A3F48', '#FF5A1F', '#FFE27A'][i % 5] }));

/** Explosion: Blitz, Druckwelle, Feuerball, Splitter, Rauch und der Schriftzug. */
function Blast() {
  const { width, height } = useWindowDimensions();
  const reduced = useReduced();
  const [t] = useState(() => new Animated.Value(0));
  const [word] = useState(() => new Animated.Value(0));
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    Animated.parallel([
      Animated.timing(t, { toValue: 1, duration: BLAST_MS, easing: Easing.out(Easing.cubic), ...native }),
      Animated.sequence([Animated.delay(140), Animated.spring(word, { toValue: 1, stiffness: 260, damping: 11, mass: 1, ...native })]),
    ]).start();
  }, [t, word]);
  const base = Math.max(width, height);
  const at = (inputRange: number[], outputRange: number[]) => t.interpolate({ inputRange, outputRange });
  const center = { position: 'absolute' as const, left: width / 2, top: height * 0.4 };
  const badge = Math.min(width * 1.02, height * 0.56);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#1A0A05', opacity: at([0, 0.4], [0, 0.72]) }]} />
      <View style={center}>
        {SMOKE.map((s, i) => {
          const d = base * s.size;
          return (
            <Animated.View key={i} style={{ position: 'absolute', left: -d / 2, top: -d / 2, width: d, height: d, opacity: at([0, 0.12, 0.7, 1], [0, 0.85, 0.7, 0.5]), transform: [{ translateX: at([0, 1], [0, Math.cos(s.angle) * base * s.far]) }, { translateY: at([0, 1], [0, Math.sin(s.angle) * base * s.far - 40]) }, { scale: at([0, 1], [0.1, 1]) }] }}>
              <Puff color={s.color} size={d} />
            </Animated.View>
          );
        })}
        {!reduced &&
          [['#FFFFFF', 0.9], ['#FFC23C', 1.25]].map(([color, far]) => (
            <Animated.View key={color} style={{ position: 'absolute', left: -base / 2, top: -base / 2, width: base, height: base, borderRadius: base / 2, borderWidth: 14, borderColor: `${color}`, opacity: at([0, 0.05, 0.5], [0, 0.85, 0]), transform: [{ scale: at([0, 0.6, 1], [0.05, Number(far), Number(far)]) }] }} />
          ))}
        <Animated.View style={{ position: 'absolute', left: -base / 2, top: -base / 2, opacity: at([0, 0.05, 0.45, 0.85], [0, 1, 1, 0]), transform: [{ scale: at([0, 0.35, 1], [0.05, 1.05, 1.3]) }] }}>
          <Fireball size={base} />
        </Animated.View>
        {DEBRIS.map((s, i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              width: s.size,
              height: s.size * 0.7,
              borderRadius: 3,
              backgroundColor: s.color,
              opacity: at([0, 0.04, 0.8, 1], [0, 1, 1, 0]),
              transform: [
                { translateX: at([0, 1], [0, Math.cos(s.angle) * base * s.far]) },
                { translateY: at([0, 0.6, 1], [0, Math.sin(s.angle) * base * s.far * 0.8, Math.sin(s.angle) * base * s.far + base * 0.12]) },
                { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${s.spin}deg`] }) },
              ],
            }}
          />
        ))}
        <Animated.View style={{ position: 'absolute', left: -badge / 2, top: -badge / 2, width: badge, height: badge, alignItems: 'center', justifyContent: 'center', opacity: word.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ scale: word }, { rotate: '-7deg' }] }}>
          <Svg style={StyleSheet.absoluteFill} viewBox="-100 -100 200 200">
            <Path d={burst(15, 88, 62)} fill="#17120A" transform="translate(3 5)" opacity={0.6} />
            <Path d={burst(15, 88, 62)} fill="#D8230F" stroke="#17120A" strokeWidth={2.5} />
            <Path d={burst(15, 74, 53)} fill="#FF8A1A" />
            <Path d={burst(15, 62, 46)} fill="#FFE04A" />
          </Svg>
          <Text accessibilityRole="header" allowFontScaling={false} adjustsFontSizeToFit numberOfLines={1} style={[styles.boom, { width: badge * 0.62, fontSize: badge * 0.18, lineHeight: badge * 0.25 }]}>BOOM!</Text>
        </Animated.View>
      </View>
      {/* Ein einziger Blitz. Bei reduzierter Bewegung bleibt er weg. */}
      {!reduced && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: at([0, 0.08, 0.3], [1, 0.9, 0]) }]} />}
    </View>
  );
}

const Puff = memo(function Puff({ color, size }: { color: string; size: number }) {
  const id = `puff${color.slice(1)}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <Glow id={id} list={[[0, color, 0.95], [0.55, color, 0.7], [1, color, 0]]} />
      </Defs>
      <Circle cx={50} cy={50} r={50} fill={`url(#${id})`} />
    </Svg>
  );
});
const Fireball = memo(function Fireball({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <Glow id="fireball" list={[[0, '#FFFFFF'], [0.2, '#FFF2A0'], [0.45, '#FFB02E'], [0.7, '#F0480F', 0.9], [1, '#8A1405', 0]]} />
      </Defs>
      <Circle cx={50} cy={50} r={50} fill="url(#fireball)" />
    </Svg>
  );
});

const styles = StyleSheet.create({
  hint: { color: INK, textAlign: 'center', textShadowColor: '#000000', textShadowRadius: 8 },
  sign: { alignSelf: 'stretch', borderRadius: 18, borderCurve: 'continuous', overflow: 'hidden', padding: 11, boxShadow: '0 10px 24px rgba(0,0,0,0.6)' },
  signFace: { backgroundColor: '#17120A', borderRadius: 10, borderCurve: 'continuous', paddingHorizontal: 16, paddingVertical: 16, alignItems: 'center', gap: 4 },
  signSmall: { color: '#FFC21A', fontSize: 14, fontWeight: '700', letterSpacing: 2.5 },
  signText: { color: INK, fontFamily: FONT.heavy, fontWeight: '700', fontSize: 40, lineHeight: 46, textAlign: 'center' },
  ember: { position: 'absolute', left: -3, top: -3, width: 6, height: 6, borderRadius: 3 },
  boom: { fontFamily: FONT.heavy, fontWeight: '900', color: '#17120A', textAlign: 'center' },
  after: { position: 'absolute', left: 16, right: 16, bottom: 40 },
});
