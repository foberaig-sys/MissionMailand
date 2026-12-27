import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { CATEGORIES, DAYS } from '../../../game/content';
import { categoryScores, dayScore, MISSION_DAYS, playerName, PLAYER_COUNT, pointsLabel, signed, standings, type GameState } from '../../../game/game';
import { stepsOf } from '../../../game/plan';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { Card, Footnote, Page, Points, Row, SectionTitle } from '../../../ui/components';
import { type, useTheme } from '../../../ui/theme';

/** Stand der Mission, ohne etwas über ihren Inhalt zu verraten. */
function missionStatus(state: GameState, player: number, day: number): string {
  const reveal = state.done[stepsOf(day, 'reveal')[player].id];
  if (reveal?.outcome === 'done') return 'Geschafft';
  if (reveal?.outcome === 'failed') return 'Nicht geschafft';
  if (reveal?.outcome === 'exposed') return 'Enttarnt';
  if (reveal) return 'Übersprungen';
  const draw = state.done[stepsOf(day, 'draw')[player].id];
  return draw && !draw.skipped ? 'Läuft' : 'Noch nicht gezogen';
}

export default function PlayerScreen() {
  const { state, setName } = useGame();
  const theme = useTheme();
  const player = Math.max(0, Math.min(PLAYER_COUNT - 1, Number(useLocalSearchParams<{ id: string }>().id) || 0));
  const standing = standings(state.log).find((s) => s.player === player)!;
  const swapDay = state.swaps[player];

  return (
    <Page>
      <View style={styles.head}>
        <Avatar player={player} size={112} />
        <TextInput
          accessibilityLabel={`Name von Person ${player + 1}`}
          autoCapitalize="words"
          autoComplete="off"
          autoCorrect={false}
          clearButtonMode="while-editing"
          maxLength={20}
          onChangeText={(value) => setName(player, value)}
          placeholder={`Person ${player + 1}`}
          placeholderTextColor={theme.secondary}
          returnKeyType="done"
          style={[type.title2, styles.name, { color: theme.text, backgroundColor: theme.card }]}
          value={state.names[player]}
        />
        <Text style={[type.subhead, { color: theme.secondary }]}>
          Platz {standing.rank} von {PLAYER_COUNT} · {pointsLabel(standing.total)}
        </Text>
      </View>

      <SectionTitle>Tage</SectionTitle>
      <Card>
        {DAYS.map((day, i) => {
          const points = dayScore(state.log, player, i);
          return (
            <Row
              key={day.label}
              title={day.opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}
              subtitle={i < MISSION_DAYS ? `Mission: ${missionStatus(state, player, i)}` : undefined}
              trailing={<Points value={signed(points)} muted={points === 0} />}
            />
          );
        })}
      </Card>

      <SectionTitle>Challenges</SectionTitle>
      <Card>
        {categoryScores(state.log, player).map((score) => {
          const { title, max, min } = CATEGORIES.find((c) => c.id === score.id)!;
          const range = [max > 0 && signed(max), min < 0 && signed(min)].filter(Boolean).join(' oder ');
          return (
            <Row
              key={score.id}
              title={title}
              subtitle={score.capped ? 'Maximum erreicht' : `Maximum ${range}`}
              trailing={<Points value={signed(score.points)} muted={score.points === 0} />}
            />
          );
        })}
      </Card>

      <SectionTitle>Mission</SectionTitle>
      <Card>
        <Row title="Tausch" trailing={<Text style={[type.body, { color: theme.secondary }]}>{swapDay === undefined ? 'Noch frei' : `Genutzt am ${DAYS[swapDay].label}`}</Text>} />
        <Row title="PIN" trailing={<Text style={[type.body, { color: theme.secondary }]}>{state.pins[player] === undefined ? 'Noch keine' : 'Festgelegt'}</Text>} />
      </Card>
      <Footnote>
        Die Missionen hängen an {playerName(state, player) === `Person ${player + 1}` ? 'diesem Platz' : `Platz ${player + 1}`}, nicht am Namen.
      </Footnote>
    </Page>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 12, paddingTop: 8 },
  name: { alignSelf: 'stretch', textAlign: 'center', minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 },
});
