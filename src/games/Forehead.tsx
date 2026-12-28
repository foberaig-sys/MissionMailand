import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Path, Rect } from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type } from '../ui/theme';
import { TERMS } from './content';
import { FONT } from './fonts';
import { Fade, Glow } from './icons';
import { deckOf } from './logic';
import { sound } from './sound';
import { Again, Enter, fitWord, INK, Pass, Players, Stage, Title, useCountdown, type PlayProps } from './ui';

const ROUND_MS = 60_000;
const READY_MS = 4_000;
/** So lange bleibt „Richtig“ oder „Weiter“ stehen. */
const FLASH_MS = 700;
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
        players={players}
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
        hud={<Players players={players} active={player} values={scores} />}
        footer={
          <Again
            game={game}
            theme={theme}
            setTheme={setTheme}
            label="Nächste Person"
            onPress={() => {
              setAt(at + 1);
              setPhase('pass');
            }}
          />
        }>
        <Title game={game} size={40} sub={playerName(state, player)}>{`${right} erraten`}</Title>
        {list.length > 0 && (
          <Enter style={styles.sheet}>
            {list.map((x, i) => (
              <View key={i} style={[styles.line, i > 0 && { borderTopWidth: 1 }]}>
                <Text numberOfLines={1} style={[styles.entry, !x.ok && { color: '#8A8274', textDecorationLine: 'line-through' }]}>{x.word}</Text>
                <Symbol name={x.ok ? 'checkmark.circle.fill' : 'arrow.uturn.right'} size={20} color={x.ok ? '#1E8A4A' : '#8A8274'} />
              </View>
            ))}
          </Enter>
        )}
      </Stage>
    );
  }
  const long = Math.min(height * 0.8, 760);
  const note = { width: long * 0.78, height: width * 0.52 };
  const flashed = flash !== undefined;
  const shown = phase === 'ready' ? `${Math.max(1, seconds)}` : flash === undefined ? word : flash ? 'Richtig!' : 'Weiter';
  return (
    <Stage bare game={game} overlay={flashed && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: flash ? '#1E9A52' : '#33363D', opacity: 0.82 }]} />}>
      <View />
      {/* Quer gedreht, damit lange Wörter groß Platz haben. Ohne Kippen geht es auch mit Antippen. */}
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <View style={[styles.wide, { width: long, height: width - 20, transform: [{ rotate: `${turn}deg` }] }]}>
          <Note {...note}>
            <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={2} style={[styles.word, fitWord(shown, note.width - 60, 84)]}>
              {shown}
            </Text>
            {phase === 'ready' && <Text allowFontScaling={false} style={styles.ready}>Handy an die Stirn</Text>}
          </Note>
          {phase === 'play' && (
            <View style={styles.zones}>
              <Zone label="Weiter" icon="arrow.uturn.right" color="#33363D" onPress={() => answer(false)} />
              <Clock share={left / ROUND_MS} seconds={seconds} />
              <Zone label="Richtig" icon="checkmark" color="#1A7A42" onPress={() => answer(true)} />
            </View>
          )}
        </View>
      </View>
    </Stage>
  );
}

const Zone = ({ label, icon, color, onPress }: { label: string; icon: 'checkmark' | 'arrow.uturn.right'; color: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.zone, { backgroundColor: color }, pressed && { transform: [{ scale: 0.95 }] }]}>
    <Symbol name={icon} size={18} color={INK} />
    <Text allowFontScaling={false} style={[type.headline, { color: INK, fontWeight: '700' }]}>{label}</Text>
  </Pressable>
);

/** Klebezettel mit Klebestreifen, Schatten und umgeknickter Ecke. */
function Note({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  const fold = 34;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26, paddingTop: 10 }}>
      <Svg style={StyleSheet.absoluteFill} width={width} height={height}>
        <Defs>
          <Fade id="note" list={[[0, '#FFF2A3'], [0.75, '#FFE066'], [1, '#FFD23D']]} />
          <Glow id="note-pin" cx={0.35} cy={0.3} r={0.8} list={[[0, '#FF9A8F'], [0.5, '#E02B2B'], [1, '#8A0F12']]} />
        </Defs>
        <Path d={`M8 12H${width - 1}V${height - fold + 6}L${width - fold} ${height}H8z`} fill="#000000" opacity={0.3} />
        <Path d={`M2 4H${width - 6}V${height - fold - 4}L${width - fold - 6} ${height - 6}H2z`} fill="url(#note)" />
        <Rect x={2} y={4} width={width - 8} height={26} fill="#E8B800" opacity={0.22} />
        <Path d={`M${width - 6} ${height - fold - 4}L${width - fold - 6} ${height - 6}q2-16-2-${fold - 6}q18 4 ${fold + 2}-2z`} fill="#D9A92B" />
        <Circle cx={width / 2 + 3} cy={19} r={10} fill="#000000" opacity={0.25} />
        <Circle cx={width / 2} cy={14} r={10.5} fill="url(#note-pin)" />
        <Circle cx={width / 2 - 3.5} cy={10} r={2.6} fill="#FFFFFF" opacity={0.8} />
      </Svg>
      {children}
    </View>
  );
}

/** Stoppuhr, deren Rand abläuft. */
function Clock({ share, seconds }: { share: number; seconds: number }) {
  const r = 28;
  const around = 2 * Math.PI * r;
  const low = seconds <= 10;
  return (
    <View accessible accessibilityLabel={`${seconds} Sekunden`} style={styles.clock}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 68 68">
        <Circle cx={34} cy={34} r={33} fill="#1B1E24" />
        <Circle cx={34} cy={34} r={r} fill="none" stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={6} />
        <Circle cx={34} cy={34} r={r} fill="none" stroke={low ? '#FF5A4F' : '#FFD83D'} strokeWidth={6} strokeLinecap="round" strokeDasharray={`${Math.max(0, Math.min(1, share)) * around} ${around}`} transform="rotate(-90 34 34)" />
      </Svg>
      <Text allowFontScaling={false} style={styles.time}>{seconds}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  wide: { alignItems: 'center', justifyContent: 'center', gap: 16 },
  word: { fontFamily: FONT.marker, color: '#1F2A44', fontSize: 84, lineHeight: 94, fontWeight: '700', textAlign: 'center' },
  ready: { fontFamily: FONT.marker, color: '#1F2A44', fontSize: 24, lineHeight: 30, fontWeight: '700' },
  zones: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  zone: { width: 158, minHeight: 56, borderRadius: 28, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' },
  clock: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  time: { fontFamily: FONT.gauge, color: INK, fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  sheet: { backgroundColor: '#FFF6CC', borderRadius: 6, paddingHorizontal: 18, paddingVertical: 6, boxShadow: '0 8px 20px rgba(0,0,0,0.4)' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, borderColor: '#9FB7D8' },
  entry: { flex: 1, fontFamily: FONT.marker, fontWeight: '700', fontSize: 20, lineHeight: 26, color: '#1F2A44' },
});
