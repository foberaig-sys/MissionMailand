import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Text, useWindowDimensions, View } from 'react-native';

import { PLAYER_COUNT } from '../game/game';
import type { ThemeId } from '../game/themes';
import { Bluff } from '../games/Bluff';
import { Bomb } from '../games/Bomb';
import { Bus } from '../games/Bus';
import { Finger } from '../games/Finger';
import { Forehead } from '../games/Forehead';
import { GameIcon } from '../games/icons';
import { Imposter } from '../games/Imposter';
import { GAMES, type GameInfo } from '../games/logic';
import { Scale } from '../games/Scale';
import { useSounds } from '../games/sound';
import { GameButton, native, Plate, Players, SOFT, Stage, Title, useReduced, type PlayProps } from '../games/ui';
import { useGame } from '../store';
import { Segments } from '../ui/components';
import { AlwaysDark, type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';

/** Ein Mini-Game über den ganzen Bildschirm: Startseite, danach das Spiel selbst. Nichts davon zählt für die Reise. */
export default function GameScreen() {
  useKeepAwake();
  useSounds();
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <AlwaysDark value>
      {/* Schwarz, damit beim Beben der Explosion am Rand nichts Helles aufblitzt. */}
      <View style={{ flex: 1, backgroundColor: '#000000', overflow: 'hidden' }}>
        <Game game={GAMES.find((g) => g.id === id) ?? GAMES[0]} />
      </View>
    </AlwaysDark>
  );
}

function Game({ game }: { game: GameInfo }) {
  const { state } = useGame();
  const [min, max] = game.players ?? [0, PLAYER_COUNT];
  const [players, setPlayers] = useState(() => Array.from({ length: PLAYER_COUNT }, (_, i) => i));
  const [theme, setTheme] = useState<ThemeId>(state.themes.mode === 'trip' ? state.themes.trip : 'mix');
  const [tieWins, setTieWins] = useState(false);
  const [playing, setPlaying] = useState(false);

  if (playing) {
    const props: PlayProps = { game, players, theme, setTheme };
    switch (game.id) {
      case 'bus':
        return <Bus {...props} tieWins={tieWins} />;
      case 'imposter':
        return <Imposter {...props} />;
      case 'forehead':
        return <Forehead {...props} />;
      case 'bomb':
        return <Bomb {...props} />;
      case 'scale':
        return <Scale {...props} />;
      case 'bluff':
        return <Bluff {...props} />;
      case 'finger':
        return <Finger {...props} />;
    }
  }

  const enough = players.length >= min && players.length <= max;
  // Sortiert, damit das Handy immer in derselben Reihenfolge herumgeht.
  const toggle = (p: number) => setPlayers((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p].sort((a, b) => a - b)));
  return (
    <Stage
      scroll
      untitled
      game={game}
      footer={
        <>
          {game.themed && <ThemeStrip value={theme} onChange={setTheme} />}
          {game.players && <Players players={Array.from({ length: PLAYER_COUNT }, (_, i) => i)} selected={players} onPress={toggle} />}
          {game.id === 'bus' && (
            <Plate style={{ gap: 8 }}>
              <Text style={[type.subhead, { color: SOFT, textAlign: 'center' }]}>Gleicher Wert zählt als</Text>
              <Segments options={['Falsch', 'Richtig']} value={tieWins ? 1 : 0} onChange={(i) => setTieWins(i === 1)} />
              <Text style={[type.footnote, { color: SOFT, textAlign: 'center' }]}>Wasser oder Saft zählt genauso. Aussetzen ist immer erlaubt.</Text>
            </Plate>
          )}
          <GameButton game={game} height={62} label={enough ? 'Spielen' : `Mindestens ${min} Personen`} disabled={!enough} onPress={() => setPlaying(true)} />
        </>
      }>
      <Hero game={game} />
      <Title game={game} size={46} sub={game.tagline}>{game.title}</Title>
      <Text style={[type.subhead, { color: SOFT, textAlign: 'center', fontWeight: '600' }]}>{game.crowd}</Text>
    </Stage>
  );
}

/** Großes Symbol, das sanft schwebt. */
function Hero({ game }: { game: GameInfo }) {
  const { height } = useWindowDimensions();
  const reduced = useReduced();
  const [float] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return;
    const to = (toValue: number) => Animated.timing(float, { toValue, duration: 1_900, easing: Easing.inOut(Easing.sin), ...native });
    const loop = Animated.loop(Animated.sequence([to(1), to(0)]));
    loop.start();
    return () => loop.stop();
  }, [float, reduced]);
  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View style={{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [4, -7] }) }, { rotate: float.interpolate({ inputRange: [0, 1], outputRange: ['-1.5deg', '1.5deg'] }) }] }}>
        <GameIcon id={game.id} size={Math.min(height * (game.id === 'bus' ? 0.24 : 0.29), 270)} />
      </Animated.View>
    </View>
  );
}
