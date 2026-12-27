import { StyleSheet, Text, TextInput, View } from 'react-native';

import { playerName } from '../../game/game';
import { useGame } from '../../store';
import { Button, Screen } from '../../ui/components';
import { confirm } from '../../ui/confirm';
import { type, useTheme } from '../../ui/theme';

export default function NamesScreen() {
  const { state, setName, reset } = useGame();
  const theme = useTheme();
  return (
    <Screen title="Eure Namen">
      <Text style={[type.body, { color: theme.text, marginBottom: 16 }]}>
        Tragt auf jedem Handy dieselbe Reihenfolge ein: Die Missionen hängen am Platz, nicht am Namen.
      </Text>
      {state.names.map((name, i) => (
        <View key={i} style={styles.row}>
          <Text style={[type.heading, styles.seat, { color: theme.secondary }]}>{i + 1}</Text>
          <TextInput
            accessibilityLabel={`Name von Person ${i + 1}`}
            autoCapitalize="words"
            autoComplete="off"
            autoCorrect={false}
            maxLength={20}
            onChangeText={(value) => setName(i, value)}
            placeholder={`Person ${i + 1}`}
            placeholderTextColor={theme.secondary}
            returnKeyType="done"
            style={[styles.input, { color: theme.text, backgroundColor: theme.card, borderColor: theme.line }]}
            value={name}
          />
        </View>
      ))}
      <Button
        label="Punkte und Tausch zurücksetzen"
        kind="outline"
        color={theme.red}
        style={{ marginTop: 24 }}
        onPress={() =>
          confirm('Wirklich alles löschen?', 'Alle Punkte und Tausche sind dann weg. Namen und PINs bleiben.', 'Löschen', reset)
        }
      />
      {state.pinResets.length > 0 && (
        <View style={{ marginTop: 28 }}>
          <Text accessibilityRole="header" style={[type.heading, { color: theme.text }]}>
            Gelöschte PINs
          </Text>
          {state.pinResets.map((reset) => (
            <Text key={`${reset.player}-${reset.at}`} style={[type.body, { color: theme.text }]}>
              {playerName(state, reset.player)}: {new Date(reset.at).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' })}
            </Text>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  seat: { width: 24 },
  input: { flex: 1, minHeight: 50, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontSize: 17 },
});
