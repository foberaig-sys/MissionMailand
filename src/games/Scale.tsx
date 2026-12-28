import { memo, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { haptic } from '../ui/haptics';
import { SCALES } from './content';
import { FONT } from './fonts';
import { Fade, GameIcon, Glow, wedge } from './icons';
import { deckOf, scalePoints } from './logic';
import { sound } from './sound';
import { Again, Enter, GameButton, native, Pass, Players, SOFT, Stage, Title, useHideOnLeave, useRoom, type PlayProps } from './ui';

const draw = deckOf(SCALES);
/** Nicht ganz am Rand, damit alle Punktezonen sichtbar sind. */
const target = () => 8 + Math.round(Math.random() * 84);

/** Skala: Hinweis geben, Zeiger stellen, Punkt treffen. */
export function Scale({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const { height } = useWindowDimensions();
  const deal = (at: number, total: number) => ({ at, total, pair: draw(theme).item, target: target(), value: 50, phase: 'pass' as 'pass' | 'peek' | 'guess' | 'show' | 'end' });
  const [s, set] = useState(() => deal(0, 0));
  useHideOnLeave(() => set((x) => (x.phase === 'peek' ? { ...x, phase: 'pass' } : x)));
  const giver = players[s.at];
  const name = playerName(state, giver);
  const points = scalePoints(Math.abs(s.value - s.target));
  const hud = (
    <View style={{ gap: 10 }}>
      <Players players={players} active={giver} />
      <Counter value={s.total} label={`von ${players.length * 4} Punkten`} />
    </View>
  );

  switch (s.phase) {
    case 'pass':
      return <Pass game={game} player={giver} players={players} text="Du siehst gleich den geheimen Punkt und gibst den Hinweis." onReady={() => set({ ...s, phase: 'peek' })} />;
    case 'peek':
      return (
        <Stage game={game} hud={hud} footer={<GameButton game={game} label="Anzeige verdecken" onPress={() => set({ ...s, phase: 'guess' })} />}>
          <Title game={game} size={28} sub="Nenn etwas, das genau bei der roten Vier liegt. Keine Zahlen!">Denk dir einen Hinweis aus</Title>
          <Dial pair={s.pair} target={s.target} />
        </Stage>
      );
    case 'guess':
      return (
        <Stage
          game={game}
          hud={hud}
          footer={
            <GameButton
              game={game}
              label="Auflösen"
              onPress={() => {
                sound.play(points > 0 ? 'right' : 'wrong');
                (points > 0 ? haptic.success : haptic.error)();
                set({ ...s, phase: 'show', total: s.total + points });
              }}
            />
          }>
          <Title game={game} size={28} sub="Einigt euch und dreht den Zeiger dorthin.">{`${name} sagt den Hinweis`}</Title>
          <Dial pair={s.pair} value={s.value} onChange={(value) => set((x) => (x.value === value ? x : { ...x, value }))} />
        </Stage>
      );
    case 'show': {
      const last = s.at + 1 >= players.length;
      return (
        <Stage
          game={game}
          hud={hud}
          footer={last ? <GameButton game={game} label="Zum Ergebnis" onPress={() => set({ ...s, phase: 'end' })} /> : <Again game={game} theme={theme} setTheme={setTheme} onPress={() => set(deal(s.at + 1, s.total))} />}>
          <Title game={game} size={34}>{points === 4 ? 'Volltreffer! 4 Punkte' : points ? `${points} ${points === 1 ? 'Punkt' : 'Punkte'}` : 'Knapp vorbei ist auch vorbei'}</Title>
          <Dial pair={s.pair} target={s.target} value={s.value} />
        </Stage>
      );
    }
    default: {
      const share = s.total / (players.length * 4);
      return (
        <Stage game={game} footer={<Again game={game} theme={theme} setTheme={setTheme} label="Noch einmal" onPress={() => set(deal(0, 0))} />}>
          <Enter>
            <GameIcon id="scale" size={Math.min(height * 0.28, 240)} />
          </Enter>
          <Title game={game} size={38} sub={share >= 0.75 ? 'Ihr denkt wie eine Person.' : share >= 0.45 ? 'Ihr kennt euch ziemlich gut.' : 'Da ist noch Luft nach oben.'}>{`${s.total} von ${players.length * 4} Punkten`}</Title>
        </Stage>
      );
    }
  }
}

/** Mechanisches Zählwerk. */
function Counter({ value, label }: { value: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} style={styles.counter}>
      {`${value}`.padStart(2, '0').split('').map((digit, i) => (
        <View key={i} style={styles.digit}>
          <Text allowFontScaling={false} style={styles.digitText}>{digit}</Text>
          <View style={styles.digitGap} />
        </View>
      ))}
      <Text style={{ color: SOFT, fontFamily: FONT.gauge, fontSize: 16 }}>{label}</Text>
    </View>
  );
}

/** Messgerät. 0 liegt ganz links, 100 ganz rechts. Angaben in einem Feld von 340 × 300, Drehpunkt bei 170/178. */
const PIVOT = { x: 170, y: 178 };
const BANDS = [[26, 1, '#5DB7B0'], [18, 2, '#F0C22F'], [10, 3, '#F0852A'], [4, 4, '#D92B2B']] as const;

function Dial({ pair, target: goal, value, onChange }: { pair: readonly [string, string]; target?: number; value?: number; onChange?: (value: number) => void }) {
  const { width: screen } = useWindowDimensions();
  const width = Math.min(screen - 24, (useRoom(440) * 340) / 300, 460);
  const unit = width / 340;
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0 });
  const measure = () => box.current?.measureInWindow((x, y) => (origin.current = { x: x + PIVOT.x * unit, y: y + PIVOT.y * unit }));
  const move = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    const dx = pageX - origin.current.x;
    // Unter dem Drehpunkt bleibt der Zeiger am Anschlag der jeweiligen Seite.
    const dy = Math.max(0, origin.current.y - pageY);
    if (Math.hypot(dx, dy) < 12) return;
    onChange?.(Math.round((Math.atan2(dy, -dx) / Math.PI) * 100));
  };
  const step = (by: number) => onChange?.(Math.max(0, Math.min(100, (value ?? 50) + by)));
  return (
    <View
      ref={box}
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
        haptic.select();
        move(e);
      }}
      onResponderMove={move}
      onResponderRelease={haptic.select}
      style={{ width, height: 300 * unit }}>
      <Housing size={width} />
      {goal !== undefined && <Bands size={width} goal={goal} />}
      <Ticks size={width} />
      {value !== undefined && <Needle unit={unit} value={value} />}
      <View pointerEvents="none" style={[styles.plates, { left: 34 * unit, right: 34 * unit, top: 214 * unit, height: 56 * unit }]}>
        {pair.map((label, i) => (
          <View key={label} style={styles.engraved}>
            <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={2} style={[styles.pole, { fontSize: 17 * unit, lineHeight: 20 * unit }]}>{i ? `${label} ▸` : `◂ ${label}`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const Housing = memo(function Housing({ size }: { size: number }) {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={size} height={(size * 300) / 340} viewBox="0 0 340 300">
      <Defs>
        <Fade id="brass" list={[[0, '#FFF0B8'], [0.3, '#DDAE4C'], [0.65, '#A2701F'], [1, '#6A430D']]} />
        <Fade id="brass-in" list={[[0, '#5B3A0C'], [1, '#E8C36A']]} />
        <Glow id="ivory" cx={0.5} cy={0.55} r={0.7} list={[[0, '#FFFDF4'], [0.7, '#F5ECD3'], [1, '#D3C39B']]} />
        <Fade id="lower" list={[[0, '#2A2F33'], [1, '#121518']]} />
      </Defs>
      <Path d="M12 178a158 158 0 0 1 316 0v84q0 26-26 26H38q-26 0-26-26z" fill="#000000" opacity={0.4} transform="translate(0 9)" />
      <Path d="M8 176a162 162 0 0 1 324 0v84q0 28-28 28H36q-28 0-28-28z" fill="url(#brass)" />
      <Path d="M20 176a150 150 0 0 1 300 0v82q0 18-18 18H38q-18 0-18-18z" fill="url(#brass-in)" />
      <Path d="M24 178a146 146 0 0 1 292 0v14H24z" fill="url(#ivory)" />
      <Path d="M24 198h292v60q0 14-14 14H38q-14 0-14-14z" fill="url(#lower)" />
      {[[18, 268], [322, 268]].map(([x, y]) => <Circle key={x} cx={x + (x < 100 ? 4 : -4)} cy={y + 4} r={4} fill="#5C3B0C" />)}
    </Svg>
  );
});

/** Farbige Punktezonen. Beim Auflösen fährt die Blende auf. */
function Bands({ size, goal }: { size: number; goal: number }) {
  const [show] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(show, { toValue: 1, stiffness: 120, damping: 14, mass: 1, ...native }).start();
  }, [show]);
  const deg = (v: number) => Math.max(0, Math.min(100, v)) * 1.8;
  const label = (v: number, r: number) => {
    const a = Math.PI * (1 + v / 100);
    return { x: PIVOT.x + r * Math.cos(a), y: PIVOT.y + r * Math.sin(a), turn: v * 1.8 - 90 };
  };
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: show, transform: [{ scale: show.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
      <Svg width={size} height={(size * 300) / 340} viewBox="0 0 340 300">
        <Defs>
          <ClipPath id="dial-clip"><Path d="M24 178a146 146 0 0 1 292 0z" /></ClipPath>
        </Defs>
        <G clipPath="url(#dial-clip)">
          {BANDS.map(([half, points, color]) => <Path key={points} d={wedge(PIVOT.x, PIVOT.y, 44, 118, deg(goal - half), deg(goal + half))} fill={color} />)}
        </G>
        {[[0, 4], [7, 3], [14, 2], [22, 1]].flatMap(([off, points]) =>
          (off ? [-off, off] : [0]).map((d) => {
            const at = goal + d;
            if (at < 2 || at > 98) return null;
            const { x, y, turn } = label(at, 100);
            return (
              <SvgText key={d} x={x} y={y} fontSize={17} fontWeight="700" fontFamily={FONT.gauge} textAnchor="middle" fill={points === 4 || points === 3 ? '#FFFFFF' : '#1B1B1D'} transform={`rotate(${turn} ${x} ${y})`} dy={6}>
                {points}
              </SvgText>
            );
          }),
        )}
      </Svg>
    </Animated.View>
  );
}

const Ticks = memo(function Ticks({ size }: { size: number }) {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={size} height={(size * 300) / 340} viewBox="0 0 340 300">
      {Array.from({ length: 51 }, (_, i) => {
        const a = Math.PI * (1 + i / 50);
        const long = i % 5 === 0;
        const [r1, r2] = [long ? 121 : 128, 136];
        return <Line key={i} x1={PIVOT.x + r1 * Math.cos(a)} y1={PIVOT.y + r1 * Math.sin(a)} x2={PIVOT.x + r2 * Math.cos(a)} y2={PIVOT.y + r2 * Math.sin(a)} stroke="#2A2115" strokeWidth={long ? 2.6 : 1.2} />;
      })}
      <Path d="M44 120q28-66 96-84" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={9} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

function Needle({ unit, value }: { unit: number; value: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: [PIVOT.x * unit, PIVOT.y * unit, 0], transform: [{ rotate: `${value * 1.8 - 90}deg` }] }]}>
      <Svg width={340 * unit} height={300 * unit} viewBox="0 0 340 300">
        <Defs>
          <Glow id="hub" cx={0.35} cy={0.3} r={0.85} list={[[0, '#FFF0B8'], [0.45, '#C9963A'], [1, '#5F3D0D']]} />
        </Defs>
        <Path d="M165 190L172 46l7 144z" fill="#000000" opacity={0.22} transform="translate(3 3)" />
        <Path d="M163 194L170 44v150z" fill="#E33A2C" />
        <Path d="M177 194L170 44v150z" fill="#A5160E" />
        <Circle cx={170} cy={178} r={20} fill="url(#hub)" stroke="#4A2F08" strokeWidth={1.5} />
        <Rect x={160} y={176} width={20} height={4} rx={2} fill="#4A2F08" opacity={0.75} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 5 },
  digit: { width: 30, height: 38, borderRadius: 5, backgroundColor: '#101214', borderWidth: 1, borderColor: '#FFFFFF33', alignItems: 'center', justifyContent: 'center' },
  digitGap: { position: 'absolute', left: 0, right: 0, top: 18, height: 1, backgroundColor: '#000000' },
  digitText: { fontFamily: FONT.gauge, fontWeight: '700', fontSize: 26, lineHeight: 32, color: '#FFF3D0' },
  plates: { position: 'absolute', flexDirection: 'row', gap: 10 },
  engraved: { flex: 1, borderRadius: 6, backgroundColor: '#E2B650', borderWidth: 1, borderColor: '#5F3D0D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  pole: { fontFamily: FONT.gauge, fontWeight: '700', color: '#2A1A00', textAlign: 'center' },
});
