import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playerName, pointsLabel, totalScore } from '../../../game/game';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { Card, Footnote, Page, Row, SectionTitle } from '../../../ui/components';
import { confirm } from '../../../ui/confirm';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';

export default function PlayersScreen() {
  const { state, reset } = useGame();
  const theme = useTheme();
  return (
    <Page>
      <View style={styles.grid}>
        {state.names.map((_, player) => (
          <Pressable
            key={player}
            accessibilityRole="button"
            accessibilityLabel={`${playerName(state, player)}, ${pointsLabel(totalScore(state.log, player))}`}
            onPress={() => router.push({ pathname: '/players/[id]', params: { id: player } })}
            style={({ pressed }) => [styles.tile, { backgroundColor: theme.card }, pressed && { opacity: 0.6 }]}>
            <Avatar player={player} size={84} />
            <View style={styles.name}>
              <Text numberOfLines={1} style={[type.headline, { color: theme.text, flexShrink: 1 }]}>
                {playerName(state, player)}
              </Text>
              <Symbol name="pencil" size={15} color={theme.thread} />
            </View>
            <Text style={[type.footnote, { color: theme.secondary }]}>{pointsLabel(totalScore(state.log, player))}</Text>
          </Pressable>
        ))}
      </View>
      <Footnote>Tippt auf einen Avatar, um den Namen zu ändern oder den Fortschritt zu sehen.</Footnote>

      {state.pinResets.length > 0 && (
        <>
          <SectionTitle>Gelöschte PINs</SectionTitle>
          <Card inset={64}>
            {state.pinResets.map(({ player, at }) => (
              <Row
                key={`${player}-${at}`}
                title={playerName(state, player)}
                subtitle={new Date(at).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' })}
                leading={<Avatar player={player} size={36} />}
              />
            ))}
          </Card>
        </>
      )}

      <View style={{ height: 32 }} />
      <Card>
        <Row
          title="Spiel zurücksetzen"
          color={theme.thread}
          onPress={() =>
            confirm(
              'Spiel zurücksetzen?',
              'Alle Punkte, Tausche und erledigten Schritte sind dann weg. Namen, PINs und roter Faden bleiben.',
              'Zurücksetzen',
              reset,
            )
          }
        />
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  tile: { width: '48.3%', alignItems: 'center', gap: 4, paddingVertical: 18, paddingHorizontal: 8, borderRadius: 20, borderCurve: 'continuous' },
});
