import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Card, PlayerPicker, SectionTitle, TextButton } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';
import { PROMPTS } from './content';
import { deckOf } from './logic';
import { Big, GameButton, GameSheet, Panel, Scores, Stage, useCountdown, type PlayProps } from './ui';

const MIN_MS = 15_000;
const MAX_MS = 55_000;
const TICK_MS = 1_000;
const draw = deckOf(PROMPTS);

/** Tick Tack: etwas Passendes sagen und das Handy loswerden, bevor es kracht. */
export function Bomb({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const [prompt, setPrompt] = useState(() => draw(theme).item);
  const [first, setFirst] = useState(() => players[Math.floor(Math.random() * players.length)]);
  const [phase, setPhase] = useState<'ready' | 'tick' | 'boom'>('ready');
  const [until, setUntil] = useState<number>();
  const [loser, setLoser] = useState<number>();
  const [lost, setLost] = useState<Record<number, number>>({});
  const [pulse] = useState(() => new Animated.Value(0));

  useCountdown(until, () => {
    haptic.error();
    setUntil(undefined);
    setLoser(undefined);
    setPhase('boom');
  });
  // Tickt gleichmäßig, damit das Tempo nichts verrät.
  useEffect(() => {
    if (phase !== 'tick') return;
    const beat = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: TICK_MS * 0.15, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(pulse, { toValue: 0, duration: TICK_MS * 0.85, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    beat.start();
    const timer = setInterval(haptic.open, TICK_MS);
    return () => {
      beat.stop();
      clearInterval(timer);
    };
  }, [phase, pulse]);

  if (phase === 'tick') {
    return (
      <Stage color={game.color}>
        <View style={styles.center}>
          <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }] }}>
            <Symbol name="timer" size={130} color="#FFFFFF" />
          </Animated.View>
          <Text accessibilityRole="header" style={[type.largeTitle, styles.text]}>{prompt}</Text>
          <Text style={[type.headline, styles.text]}>Antworten und weitergeben!</Text>
        </View>
      </Stage>
    );
  }
  if (phase === 'boom') {
    return (
      <GameSheet
        game={game}
        footer={
          <GameButton
            color={game.color}
            label="Weiter"
            disabled={loser === undefined}
            onPress={() => {
              setLost((all) => ({ ...all, [loser!]: (all[loser!] ?? 0) + 1 }));
              setFirst(loser!);
              setPrompt(draw(theme).item);
              setPhase('ready');
            }}
          />
        }>
        <Panel color={game.color}>BUMM!</Panel>
        <Big>Bei wem ist sie hochgegangen?</Big>
        <Card>
          <PlayerPicker only={players} selected={loser === undefined ? [] : [loser]} onToggle={setLoser} />
        </Card>
      </GameSheet>
    );
  }
  return (
    <GameSheet
      game={game}
      footer={
        <GameButton
          color={game.color}
          label="Bombe zünden"
          onPress={() => {
            haptic.open();
            setUntil(Date.now() + MIN_MS + Math.random() * (MAX_MS - MIN_MS));
            setPhase('tick');
          }}
        />
      }>
      <ThemeStrip
        value={theme}
        onChange={(next) => {
          setTheme(next);
          setPrompt(draw(next).item);
        }}
      />
      <Panel color={game.color} small="Nennt reihum" note={`${playerName(state, first)} beginnt und hält das Handy.`}>{prompt}</Panel>
      <View style={{ alignItems: 'center' }}>
        <TextButton label="Anderes Stichwort" onPress={() => setPrompt(draw(theme).item)} />
      </View>
      {Object.keys(lost).length > 0 && (
        <>
          <SectionTitle>Explosionen</SectionTitle>
          <Scores scores={lost} unit={(n) => `${n}`} />
        </>
      )}
    </GameSheet>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, padding: 28 },
  text: { color: '#FFFFFF', textAlign: 'center' },
});
