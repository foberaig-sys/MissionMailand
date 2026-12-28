import { useState } from 'react';
import { Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { PLAYER_COUNT } from '../game/game';
import { parseSetup, TEAM_LABELS, type RaceSetup } from '../race/race';
import { raceActions, useRace } from '../race/store';
import { useGame } from '../store';
import { Button, Card, Footnote, PlayerPicker, SectionTitle, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';

/** Namen und Personen beider Teams. Die Routen sind fest eingebaut. */
export default function RaceSetupScreen() {
  const { state, setName } = useGame();
  const { setup } = useRace();
  const theme = useTheme();
  const [pasted, setPasted] = useState('');
  const [message, setMessage] = useState('');
  const input = [type.body, styles.input, { color: theme.text, backgroundColor: theme.card }];

  const change = (next: RaceSetup) => raceActions.setSetup(next);
  const team = (index: number, part: Partial<RaceSetup['teams'][number]>) =>
    change({ ...setup, teams: setup.teams.map((t, i) => (i === index ? { ...t, ...part } : t)) as RaceSetup['teams'] });

  /** Wer nicht in Team A ist, spielt in Team B. */
  const togglePlayer = (player: number) => {
    const first = setup.teams[0].players;
    const next = first.includes(player) ? first.filter((p) => p !== player) : [...first, player];
    const rest = Array.from({ length: PLAYER_COUNT }, (_, p) => p).filter((p) => !next.includes(p));
    change({ ...setup, teams: [{ ...setup.teams[0], players: next }, { ...setup.teams[1], players: rest }] });
  };

  const load = () => {
    const next = parseSetup(pasted);
    if (!next) {
      haptic.error();
      setMessage('Das sind keine gültigen Teams. Kopiert den ganzen Text aus der Nachricht.');
      return;
    }
    change(next);
    next.names?.forEach((name, i) => name.trim() && !state.names[i].trim() && setName(i, name));
    haptic.success();
    setPasted('');
    setMessage('Übernommen. Beide Handys haben jetzt dieselben Teams.');
  };

  return (
    <Sheet title="Teams">
      <SectionTitle detail={`${setup.teams[0].players.length} von 3`}>Wer ist in Team A?</SectionTitle>
      <Card>
        <PlayerPicker selected={setup.teams[0].players} onToggle={togglePlayer} />
      </Card>
      <Footnote>Alle anderen sind in Team B. Die Routen sind für beide Teams fest eingebaut und bleiben geheim.</Footnote>

      {setup.teams.map((t, i) => (
        <View key={i}>
          <SectionTitle>{TEAM_LABELS[i]}</SectionTitle>
          <TextInput
            accessibilityLabel={`Name von ${TEAM_LABELS[i]}`}
            autoCorrect={false}
            maxLength={24}
            onChangeText={(name) => team(i, { name })}
            placeholder="Teamname"
            placeholderTextColor={theme.secondary}
            returnKeyType="done"
            style={input}
            value={t.name}
          />
        </View>
      ))}

      <SectionTitle>Zweites Handy</SectionTitle>
      <Footnote>Schickt die Teams ans andere Handy und fügt den Text dort hier ein. So müsst ihr nichts doppelt eingeben.</Footnote>
      <Button
        label="Teams teilen"
        kind="secondary"
        style={{ marginTop: 12 }}
        onPress={() => void Share.share({ message: JSON.stringify({ ...setup, names: state.names }) }).catch(() => undefined)}
      />
      <TextInput
        accessibilityLabel="Erhaltene Teams einfügen"
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        onChangeText={setPasted}
        placeholder="Erhaltenen Text hier einfügen"
        placeholderTextColor={theme.secondary}
        style={[input, { minHeight: 84, marginTop: 12, paddingTop: 14 }]}
        value={pasted}
      />
      {pasted.trim() !== '' && <Button label="Übernehmen" style={{ marginTop: 10 }} onPress={load} />}
      {message !== '' && <Footnote alert>{message}</Footnote>}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 },
});
