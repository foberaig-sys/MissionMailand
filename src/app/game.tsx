import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PLAYER_COUNT } from '../game/game';
import type { ThemeId } from '../game/themes';
import { Bluff } from '../games/Bluff';
import { Bomb } from '../games/Bomb';
import { Bus } from '../games/Bus';
import { Finger } from '../games/Finger';
import { Forehead } from '../games/Forehead';
import { Imposter } from '../games/Imposter';
import { GAMES } from '../games/logic';
import { Scale } from '../games/Scale';
import { GameButton, GameSheet, type PlayProps } from '../games/ui';
import { useGame } from '../store';
import { Card, Footnote, HowTo, PlayerPicker, SectionTitle, Segments } from '../ui/components';
import { Symbol } from '../ui/Symbol';
import { type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';

/** Ein Mini-Game: Anleitung, Thema und Mitspieler, danach das Spiel selbst. Nichts davon zählt für die Reise. */
export default function GameScreen() {
  useKeepAwake();
  const { state } = useGame();
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = GAMES.find((g) => g.id === id) ?? GAMES[0];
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
  return (
    <GameSheet game={game} footer={<GameButton color={game.color} label={enough ? 'Los geht’s' : `Mindestens ${min} Personen`} disabled={!enough} onPress={() => setPlaying(true)} />}>
      <View style={[styles.cover, { backgroundColor: game.color }]}>
        <Symbol name={game.symbol} size={64} color="#FFFFFF" />
        <Text style={[type.title, { color: '#FFFFFF' }]}>{game.title}</Text>
        <Text style={[type.subhead, { color: '#FFFFFF' }]}>{game.crowd}</Text>
      </View>
      {game.themed && (
        <>
          <SectionTitle>Thema</SectionTitle>
          <ThemeStrip value={theme} onChange={setTheme} />
        </>
      )}
      {game.players && (
        <>
          <SectionTitle detail={`${players.length} dabei`}>Wer spielt mit?</SectionTitle>
          <Card>
            {/* Sortiert, damit das Handy immer in derselben Reihenfolge herumgeht. */}
            <PlayerPicker selected={players} onToggle={(p) => setPlayers((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p].sort((a, b) => a - b)))} />
          </Card>
        </>
      )}
      {game.id === 'bus' && (
        <>
          <SectionTitle>Gleicher Wert zählt als</SectionTitle>
          <Segments options={['Falsch', 'Richtig']} value={tieWins ? 1 : 0} onChange={(i) => setTieWins(i === 1)} />
        </>
      )}
      <SectionTitle>So geht’s</SectionTitle>
      <Card>
        <HowTo steps={game.how} />
      </Card>
      {game.id === 'bus' && <Footnote>Schlücke Wasser oder Saft zählen genauso. Jeder darf jederzeit aussetzen.</Footnote>}
    </GameSheet>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', gap: 6, paddingVertical: 28, borderRadius: 28, borderCurve: 'continuous' },
});
