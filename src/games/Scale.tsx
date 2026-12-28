import { memo, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Line, Path } from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Button } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type } from '../ui/theme';
import { BLACK, GameArt, WHITE, wedge } from './art';
import { SCALES } from './content';
import { deckOf, scalePoints } from './logic';
import { sound } from './sound';
import { Again, Enter, Fit, Pass, SETTLE, Stage, Title, useHideOnLeave, usePaint, usePlayerPaint, type PlayProps } from './ui';

const draw = deckOf(SCALES);
/** Nicht ganz am Rand, damit alle Punktezonen sichtbar sind. */
const target = () => 8 + Math.round(Math.random() * 84);

/** Skala: Hinweis geben, Zeiger stellen, Punkt treffen. */
export function Scale({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const paintOf = usePlayerPaint();
  const deal = (at: number, total: number) => ({ at, total, pair: draw(theme).item, target: target(), value: 50, phase: 'pass' as 'pass' | 'peek' | 'guess' | 'show' | 'end' });
  const [s, set] = useState(() => deal(0, 0));
  useHideOnLeave(() => set((x) => (x.phase === 'peek' ? { ...x, phase: 'pass' } : x)));
  const giver = players[s.at];
  const name = playerName(state, giver);
  const points = scalePoints(Math.abs(s.value - s.target));
  const hud = <Score value={s.total} of={players.length * 4} round={s.at + 1} rounds={players.length} />;

  switch (s.phase) {
    case 'pass':
      return <Pass game={game} player={giver} hud={hud} text="Du siehst gleich den geheimen Punkt und gibst den Hinweis." onReady={() => set({ ...s, phase: 'peek' })} />;
    case 'peek':
      return (
        <Stage game={game} paint={paintOf(giver)} hud={hud} tray={<Button label="Verdecken und zeigen" onPress={() => set({ ...s, phase: 'guess' })} />}>
          <Title sub="Nenn etwas, das genau bei der roten Vier liegt. Keine Zahlen!">Denk dir einen Hinweis aus</Title>
          <Fit>{(w, h) => <Dial width={w} height={h} pair={s.pair} target={s.target} />}</Fit>
        </Stage>
      );
    case 'guess':
      return (
        <Stage
          game={game}
          hud={hud}
          tray={
            <Button
              label="Auflösen"
              onPress={() => {
                sound.play(points > 0 ? 'right' : 'wrong');
                (points > 0 ? haptic.success : haptic.error)();
                set({ ...s, phase: 'show', total: s.total + points });
              }}
            />
          }>
          <Title sub="Einigt euch und dreht den Zeiger dorthin.">{`${name} sagt den Hinweis`}</Title>
          <Fit>{(w, h) => <Dial width={w} height={h} pair={s.pair} value={s.value} onChange={(value) => set((x) => (x.value === value ? x : { ...x, value }))} />}</Fit>
        </Stage>
      );
    case 'show': {
      const last = s.at + 1 >= players.length;
      return (
        <Stage
          game={game}
          hud={hud}
          tray={last ? <Button label="Zum Ergebnis" onPress={() => set({ ...s, phase: 'end' })} /> : <Again theme={theme} setTheme={setTheme} onPress={() => set(deal(s.at + 1, s.total))} />}>
          <Title size={40} sub={points === 4 ? 'Volltreffer!' : points ? 'Ganz in der Nähe.' : 'Knapp vorbei ist auch vorbei.'}>{points ? `+${points} ${points === 1 ? 'Punkt' : 'Punkte'}` : 'Kein Punkt'}</Title>
          <Fit>{(w, h) => <Dial width={w} height={h} pair={s.pair} target={s.target} value={s.value} />}</Fit>
        </Stage>
      );
    }
    default: {
      const share = s.total / (players.length * 4);
      return (
        <Stage game={game} tray={<Again theme={theme} setTheme={setTheme} label="Noch einmal" onPress={() => set(deal(0, 0))} />}>
          <Fit>
            {(w, h) => (
              <Enter>
                <GameArt id="scale" color={game.color} size={Math.min(w * 0.75, h * 0.9, 280)} />
              </Enter>
            )}
          </Fit>
          <Title size={44} sub={share >= 0.75 ? 'Ihr denkt wie eine Person.' : share >= 0.45 ? 'Ihr kennt euch ziemlich gut.' : 'Da ist noch Luft nach oben.'}>{`${s.total} von ${players.length * 4} Punkten`}</Title>
        </Stage>
      );
    }
  }
}

function Score({ value, of, round, rounds }: { value: number; of: number; round: number; rounds: number }) {
  const { on } = usePaint();
  const text = [type.headline, { color: on, fontVariant: ['tabular-nums' as const] }];
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={text}>{`Runde ${round} von ${rounds}`}</Text>
      <Text style={text}>{`${value} von ${of} Punkten`}</Text>
    </View>
  );
}

/** Halbkreis in einem Feld von 340 × 240, Drehpunkt bei 170/176. 0 liegt ganz links, 100 ganz rechts. */
const PIVOT = { x: 170, y: 176 };
const R = 166;
/** Je näher am Punkt, desto kräftiger das Rot. */
const BANDS = [[26, 1, '#FBD5D2'], [18, 2, '#F4A09A'], [10, 3, '#E8635A'], [4, 4, '#C4261D']] as const;

function Dial({ width: space, height, pair, target: goal, value, onChange }: { width: number; height: number; pair: readonly [string, string]; target?: number; value?: number; onChange?: (value: number) => void }) {
  const { on } = usePaint();
  const width = Math.min(space, (height * 340) / 240, 440);
  const unit = width / 340;
  const box = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0 });
  const last = useRef(value ?? 50);
  const at = useSharedValue(value ?? 50);
  const measure = () => box.current?.measureInWindow((x, y) => (origin.current = { x: x + PIVOT.x * unit, y: y + PIVOT.y * unit }));
  /** Bewegt nur den Zeiger. Die Seite selbst zeichnet sich erst beim Loslassen neu. */
  const move = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    const dx = pageX - origin.current.x;
    // Unter dem Drehpunkt bleibt der Zeiger am Anschlag der jeweiligen Seite.
    const dy = Math.max(0, origin.current.y - pageY);
    if (Math.hypot(dx, dy) < 12) return;
    const next = Math.round((Math.atan2(dy, -dx) / Math.PI) * 100);
    // Rastet spürbar bei jedem Teilstrich.
    if (Math.floor(next / 5) !== Math.floor(last.current / 5)) haptic.select();
    last.current = next;
    at.set(withTiming(next, { duration: 70 }));
  };
  const step = (by: number) => {
    last.current = Math.max(0, Math.min(100, last.current + by));
    at.set(withTiming(last.current, { duration: 150 }));
    onChange?.(last.current);
  };
  const commit = () => onChange?.(last.current);
  const needle = useAnimatedStyle(() => ({ transform: [{ rotate: `${at.get() * 1.8 - 90}deg` }] }));
  return (
    <View
      ref={box}
      testID="dial"
      onLayout={measure}
      accessible
      accessibilityRole={onChange ? 'adjustable' : undefined}
      accessibilityLabel={`Skala von ${pair[0]} bis ${pair[1]}`}
      accessibilityValue={value === undefined ? undefined : { min: 0, max: 100, now: value }}
      accessibilityActions={onChange ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 5 : -5)}
      onStartShouldSetResponder={() => !!onChange}
      onMoveShouldSetResponder={() => !!onChange}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        measure();
        move(e);
      }}
      onResponderMove={move}
      onResponderRelease={commit}
      onResponderTerminate={commit}
      style={{ width, height: 240 * unit }}>
      <Face size={width} />
      {goal !== undefined && <Bands unit={unit} goal={goal} />}
      {value !== undefined && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: [PIVOT.x * unit, PIVOT.y * unit, 0] }, needle]}>
          <Svg width={width} height={240 * unit} viewBox="0 0 340 240">
            <Line x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x} y2={34} stroke={BLACK} strokeWidth={9} strokeLinecap="round" />
            <Circle cx={PIVOT.x} cy={PIVOT.y} r={17} fill={BLACK} />
          </Svg>
        </Animated.View>
      )}
      <View pointerEvents="none" style={[styles.poles, { top: 200 * unit, height: 40 * unit }]}>
        {pair.map((label, i) => (
          <Text key={label} allowFontScaling={false} adjustsFontSizeToFit numberOfLines={2} style={[type.headline, { color: on, flex: 1, textAlign: i ? 'right' : 'left' }]}>{label}</Text>
        ))}
      </View>
    </View>
  );
}

const Face = memo(function Face({ size }: { size: number }) {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={size} height={(size * 240) / 340} viewBox="0 0 340 240">
      <Path d={`M${PIVOT.x - R} ${PIVOT.y}a${R} ${R} 0 0 1 ${2 * R} 0v4q0 14-14 14H${PIVOT.x - R + 14}q-14 0-14-14z`} fill={WHITE} />
      {Array.from({ length: 19 }, (_, i) => {
        const a = Math.PI * (1 + (i + 1) / 20);
        const inner = i % 5 === 4 ? 144 : 150;
        return <Line key={i} x1={PIVOT.x + inner * Math.cos(a)} y1={PIVOT.y + inner * Math.sin(a)} x2={PIVOT.x + 157 * Math.cos(a)} y2={PIVOT.y + 157 * Math.sin(a)} stroke={BLACK} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />;
      })}
    </Svg>
  );
});

/** Punktezonen. Beim Auflösen wachsen sie aus dem Drehpunkt. */
function Bands({ unit, goal }: { unit: number; goal: number }) {
  const reduced = useReducedMotion();
  const show = useSharedValue(0);
  useEffect(() => {
    show.set(withSpring(1, SETTLE));
  }, [show]);
  const grow = useAnimatedStyle(() => ({ opacity: show.get(), transform: [{ scale: reduced ? 1 : 0.7 + 0.3 * show.get() }] }));
  const deg = (v: number) => Math.max(0, Math.min(100, v)) * 1.8;
  const marks = [[0, 4], [7, 3], [14, 2], [22, 1]].flatMap(([off, points]) => (off ? [-off, off] : [0]).map((d) => ({ at: goal + d, points }))).filter(({ at }) => at >= 3 && at <= 97);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: [PIVOT.x * unit, PIVOT.y * unit, 0] }, grow]}>
      <Svg width={340 * unit} height={240 * unit} viewBox="0 0 340 240">
        <Defs>
          <ClipPath id="dial-clip"><Path d={`M${PIVOT.x - R} ${PIVOT.y}a${R} ${R} 0 0 1 ${2 * R} 0z`} /></ClipPath>
        </Defs>
        <G clipPath="url(#dial-clip)">
          {BANDS.map(([half, points, color]) => <Path key={points} d={wedge(PIVOT.x, PIVOT.y, 48, 138, deg(goal - half), deg(goal + half))} fill={color} />)}
        </G>
      </Svg>
      {marks.map(({ at, points }) => {
        const a = Math.PI * (1 + at / 100);
        return (
          <Text key={at} allowFontScaling={false} style={[styles.mark, { left: (PIVOT.x + 116 * Math.cos(a)) * unit - 15, top: (PIVOT.y + 116 * Math.sin(a)) * unit - 12, color: points === 4 ? WHITE : BLACK }]}>
            {points}
          </Text>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  poles: { position: 'absolute', left: 4, right: 4, flexDirection: 'row', gap: 24 },
  mark: { position: 'absolute', width: 30, height: 24, textAlign: 'center', fontSize: 18, lineHeight: 24, fontWeight: '800' },
});
