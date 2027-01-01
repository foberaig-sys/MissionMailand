import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { PLAYER_COUNT } from '../game/game';
import type { ThemeId } from '../game/themes';
import { GameArt } from '../games/art';
import { Bluff } from '../games/Bluff';
import { Bomb } from '../games/Bomb';
import { Bus } from '../games/Bus';
import { Finger } from '../games/Finger';
import { Forehead } from '../games/Forehead';
import { Ideas } from '../games/Ideas';
import { Imposter } from '../games/Imposter';
import { GAMES, type GameInfo } from '../games/logic';
import { Scale } from '../games/Scale';
import { useSounds } from '../games/sound';
import { Enter, Fit, Label, Players, Stage, Title, type PlayProps } from '../games/ui';
import { Who } from '../games/Who';
import { useGame } from '../store';
import { Button, Segments } from '../ui/components';
import { type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';

/** Ein Mini-Game über den ganzen Bildschirm: Startseite, danach das Spiel selbst. Nichts davon zählt für die Reise. */
export default function GameScreen() {
  useKeepAwake();
  useSounds();
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Game game={GAMES.find((g) => g.id === id) ?? GAMES[0]} />;
}

function Game({ game }: { game: GameInfo }) {
  const { state } = useGame();
  const [min, max] = game.players ?? [0, PLAYER_COUNT];
  const [players, setPlayers] = useState(() => Array.from({ length: PLAYER_COUNT }, (_, i) => i));
  const [theme, setTheme] = useState<ThemeId>(state.themes.mode === 'trip' ? state.themes.trip : 'mix');
  const [tieWins, setTieWins] = useState(false);
  const [spicy, setSpicy] = useState(false);
  const [taps, setTaps] = useState(false);
  const [own, setOwn] = useState(false);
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
        return <Finger {...props} taps={taps} />;
      case 'who':
        return <Who {...props} own={own} />;
      case 'ideas':
        return <Ideas {...props} spicy={spicy} />;
    }
  }

  const enough = players.length >= min && players.length <= max;
  // Sortiert, damit das Handy immer in derselben Reihenfolge herumgeht.
  const toggle = (p: number) => setPlayers((all) => (all.includes(p) ? all.filter((x) => x !== p) : [...all, p].sort((a, b) => a - b)));
  return (
    <Stage
      untitled
      game={game}
      tray={
        <>
          {game.players && (
            <>
              <Label>Wer spielt mit?</Label>
              <Players players={Array.from({ length: PLAYER_COUNT }, (_, i) => i)} selected={players} onPress={toggle} />
            </>
          )}
          {game.themed && <ThemeStrip value={theme} onChange={setTheme} />}
          {game.id === 'bus' && (
            <>
              <Label detail="Wasser oder Saft zählt genauso. Aussetzen ist immer erlaubt.">Gleicher Wert zählt als</Label>
              <Segments options={['Falsch', 'Richtig']} value={tieWins ? 1 : 0} onChange={(i) => setTieWins(i === 1)} />
            </>
          )}
          {game.id === 'ideas' && (
            <>
              <Label detail={spicy ? 'Anzügliche Begriffe. Passt euch eine Karte nicht, zieht einfach eine neue.' : 'Begriffe für jede Runde.'}>Welche Begriffe?</Label>
              <Segments options={['Normal', 'Ab 18']} value={spicy ? 1 : 0} onChange={(i) => setSpicy(i === 1)} />
            </>
          )}
          {game.id === 'finger' && (
            <>
              <Label detail={taps ? 'Jeder tippt einmal, der Punkt bleibt liegen.' : 'Alle halten gleichzeitig einen Finger. Mehr als fünf erkennt das iPhone nicht.'}>Wie viele seid ihr?</Label>
              <Segments options={['Bis 5', 'Bis 8']} value={taps ? 1 : 0} onChange={(i) => setTaps(i === 1)} />
            </>
          )}
          {game.id === 'who' && (
            <>
              <Label detail={own ? 'Jeder denkt sich einen für die nächste Person aus.' : 'Die App wählt passend zum Thema.'}>Woher kommen die Namen?</Label>
              <Segments options={['Von der App', 'Selbst ausdenken']} value={own ? 1 : 0} onChange={(i) => setOwn(i === 1)} />
            </>
          )}
          <Button label={enough ? 'Spielen' : `Mindestens ${min} Personen`} disabled={!enough} onPress={() => setPlaying(true)} />
        </>
      }>
      <Fit>
        {(width, height) => (
          <Enter from={24}>
            <GameArt id={game.id} color={game.color} size={Math.min(width * 0.78, height * 0.92, 300)} />
          </Enter>
        )}
      </Fit>
      <Title size={48} sub={game.tagline}>{game.title}</Title>
      <Text style={[type.subhead, { color: '#FFFFFF', fontWeight: '600', marginTop: -8 }]}>{game.crowd}</Text>
    </Stage>
  );
}
