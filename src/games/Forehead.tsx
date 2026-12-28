import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Card, Row, SectionTitle } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { TERMS } from './content';
import { deckOf } from './logic';
import { Again, Pass, GameSheet, Panel, Scores, Stage, useCountdown, type PlayProps } from './ui';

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
  const colors = useTheme();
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
      haptic.open();
      return;
    }
    haptic.success();
    setUntil(undefined);
    setFlash(undefined);
    setScores((all) => ({ ...all, [player]: (all[player] ?? 0) + right }));
    setPhase('result');
  });

  const answer = (ok: boolean) => {
    if (phase !== 'play' || flash !== undefined) return;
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
      <GameSheet
        game={game}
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
        <Panel color={game.color} small={playerName(state, player)}>{`${right} erraten`}</Panel>
        {list.length > 0 && (
          <Card>
            {list.map((x, i) => (
              <Row key={i} title={x.word} trailing={<Symbol name={x.ok ? 'checkmark' : 'arrow.right'} size={16} color={x.ok ? colors.accent : colors.secondary} />} />
            ))}
          </Card>
        )}
        <SectionTitle>Stand</SectionTitle>
        <Scores scores={scores} unit={(n) => `${n}`} />
      </GameSheet>
    );
  }
  return (
    <Stage color={flash === undefined ? game.color : flash ? '#1E7A46' : '#3A3A3C'}>
      {/* Quer gedreht, damit lange Wörter groß Platz haben. Ohne Kippen geht es auch mit Antippen. */}
      <View style={styles.center}>
        <View style={[styles.wide, { width: height * 0.86, height: width, transform: [{ rotate: `${turn}deg` }] }]}>
          <Text allowFontScaling={false} style={styles.time}>{phase === 'ready' ? 'Handy an die Stirn' : `${Math.ceil(left / 1000)}`}</Text>
          <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={2} style={styles.word}>
            {phase === 'ready' ? `${Math.max(1, Math.ceil(left / 1000))}` : flash === undefined ? word : flash ? 'Richtig!' : 'Weiter'}
          </Text>
          {phase === 'play' && (
            <View style={styles.zones}>
              {[false, true].map((ok) => (
                <Pressable key={`${ok}`} accessibilityRole="button" onPress={() => answer(ok)} style={({ pressed }) => [styles.zone, pressed && { opacity: 0.6 }]}>
                  <Text allowFontScaling={false} style={[type.headline, { color: '#FFFFFF' }]}>{ok ? 'Richtig' : 'Weiter'}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  wide: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 28, paddingHorizontal: 20 },
  time: { color: '#FFFFFF', fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  word: { color: '#FFFFFF', fontSize: 84, lineHeight: 94, fontWeight: '800', textAlign: 'center' },
  zones: { flexDirection: 'row', gap: 16 },
  zone: { width: 150, minHeight: 50, borderRadius: 25, backgroundColor: '#00000033', alignItems: 'center', justifyContent: 'center' },
});
