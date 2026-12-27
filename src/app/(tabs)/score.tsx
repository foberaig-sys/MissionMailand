import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORIES } from '../../game/content';
import { getEvent, playerName, signed, standings } from '../../game/game';
import { useGame } from '../../store';
import { Button, Screen } from '../../ui/components';
import { confirm } from '../../ui/confirm';
import { type, useTheme } from '../../ui/theme';

export default function ScoreScreen() {
  const { state, saveFailed, removeEntry } = useGame();
  const theme = useTheme();
  const line = { borderBottomColor: theme.line };

  return (
    <Screen title="Punktestand">
      {standings(state.log).map(({ player, rank, total, scores }) => (
        <View key={player} accessible style={[styles.row, line]}>
          <Text style={[type.strong, styles.rank, { color: theme.secondary }]}>{rank}.</Text>
          <View style={styles.grow}>
            <Text style={[type.strong, { color: theme.text }]}>{playerName(state, player)}</Text>
            <Text style={[type.small, { color: theme.secondary }]}>
              {scores
                .filter((c) => c.points)
                .map((c) => `${c.name} ${signed(c.points)}${c.capped ? ' (Maximum)' : ''}`)
                .join(', ') || 'Noch keine Punkte'}
            </Text>
          </View>
          <Text style={[type.score, { color: total < 0 ? theme.red : theme.text }]}>
            {total < 0 ? signed(total) : total}
          </Text>
        </View>
      ))}

      <Button label="Punkte eintragen" kind="sun" onPress={() => router.push('/entry')} style={styles.add} />
      <Text accessibilityRole={saveFailed ? 'alert' : undefined} style={[type.small, { color: saveFailed ? theme.red : theme.secondary }]}>
        {saveFailed
          ? 'Das Speichern klappt gerade nicht. Schreibt den Punktestand zusätzlich mit.'
          : 'Der Punktestand liegt nur auf diesem Handy. Bestimmt eine Person, die ihn führt.'}
      </Text>

      {state.log.length > 0 && (
        <Text accessibilityRole="header" style={[type.heading, styles.heading, { color: theme.text }]}>
          Einträge
        </Text>
      )}
      {[...state.log].reverse().map((entry) => {
        const event = getEvent(entry.event);
        const title = CATEGORIES.find((c) => c.id === event.category)?.title;
        const name = playerName(state, entry.player);
        return (
          <View key={entry.id} style={[styles.row, line]}>
            <View style={styles.grow}>
              <Text style={[type.strong, { color: theme.text }]}>
                {name} {signed(event.points)}
              </Text>
              <Text style={[type.small, { color: theme.secondary }]}>
                {title}: {event.label}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Eintrag löschen: ${name}, ${title}, ${event.label}`}
              hitSlop={8}
              style={({ pressed }) => [styles.delete, pressed && { opacity: 0.5 }]}
              onPress={() =>
                confirm('Eintrag löschen?', `${name}: ${title}, ${event.label} (${signed(event.points)})`, 'Löschen', () =>
                  removeEntry(entry.id),
                )
              }>
              <Text style={[type.strong, { color: theme.red }]}>Löschen</Text>
            </Pressable>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  rank: { width: 26, fontVariant: ['tabular-nums'] },
  grow: { flex: 1 },
  add: { marginTop: 22, marginBottom: 12 },
  heading: { marginTop: 28 },
  delete: { minHeight: 44, justifyContent: 'center' },
});
