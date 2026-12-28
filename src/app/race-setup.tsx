import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { PLAYER_COUNT } from '../game/game';
import { missing, parseSetup, teamName, type Place, type RaceSetup } from '../race/race';
import { raceActions, useRace } from '../race/store';
import { useGame } from '../store';
import { Button, Card, Footnote, PlayerPicker, Row, SectionTitle, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

/** Vorbereitung für beide Teams: Namen, Personen, Startpunkt, Stationen und Zielpunkt. */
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

  /** Wer nicht in Team 1 ist, spielt in Team 2. */
  const togglePlayer = (player: number) => {
    const first = setup.teams[0].players;
    const next = first.includes(player) ? first.filter((p) => p !== player) : [...first, player];
    const rest = Array.from({ length: PLAYER_COUNT }, (_, p) => p).filter((p) => !next.includes(p));
    change({ ...setup, teams: [{ ...setup.teams[0], players: next }, { ...setup.teams[1], players: rest }] });
  };

  const place = (slot: string, label: string, value: Place | null, trailing?: React.ReactNode) => (
    <Row
      key={slot}
      title={value?.name ?? 'Ort wählen'}
      subtitle={label}
      color={value ? undefined : theme.thread}
      leading={<Symbol name={value ? 'mappin.circle.fill' : 'mappin.circle'} size={26} color={theme.thread} />}
      trailing={trailing}
      chevron
      onPress={() => router.push({ pathname: '/race-place', params: { slot } })}
    />
  );

  const load = () => {
    const next = parseSetup(pasted);
    if (!next) {
      haptic.error();
      setMessage('Das ist keine gültige Vorbereitung. Kopiert den ganzen Text aus der Nachricht.');
      return;
    }
    change(next);
    next.names?.forEach((name, i) => name.trim() && !state.names[i].trim() && setName(i, name));
    haptic.success();
    setPasted('');
    setMessage('Übernommen. Beide Handys haben jetzt dieselbe Vorbereitung.');
  };

  const open = missing(setup);
  return (
    <Sheet title="Vorbereitung">
      <SectionTitle>Startpunkt</SectionTitle>
      <Card inset={54}>{place('start', 'Für beide Teams', setup.start)}</Card>

      <SectionTitle detail={`${setup.teams[0].players.length} von 3`}>Wer ist in {teamName(setup, 0)}?</SectionTitle>
      <Card>
        <PlayerPicker selected={setup.teams[0].players} onToggle={togglePlayer} />
      </Card>
      <Footnote>Alle anderen sind in {teamName(setup, 1)}.</Footnote>

      {setup.teams.map((t, i) => (
        <View key={i}>
          <SectionTitle>{teamName(setup, i)}</SectionTitle>
          <TextInput
            accessibilityLabel={`Name von Team ${i + 1}`}
            autoCorrect={false}
            maxLength={24}
            onChangeText={(name) => team(i, { name })}
            placeholder="Teamname"
            placeholderTextColor={theme.secondary}
            returnKeyType="done"
            style={input}
            value={t.name}
          />
          <Card inset={54} style={{ marginTop: 10 }}>
            {t.stops.map((stop, n) =>
              place(
                `${i}-${n}`,
                `Station ${n + 1}`,
                stop,
                n > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Station ${n + 1} von ${teamName(setup, i)} nach vorne`}
                    hitSlop={6}
                    onPress={() => {
                      haptic.select();
                      team(i, { stops: t.stops.map((s, k) => (k === n - 1 ? stop : k === n ? t.stops[n - 1] : s)) });
                    }}
                    style={styles.up}>
                    <Symbol name="arrow.up" size={18} color={theme.thread} />
                  </Pressable>
                ),
              ),
            )}
          </Card>
        </View>
      ))}

      <SectionTitle>Zielpunkt</SectionTitle>
      <Card inset={54}>{place('finish', 'Für beide Teams, nach der dritten Station', setup.finish)}</Card>

      <SectionTitle>Zweites Handy</SectionTitle>
      <Footnote>Schickt die Vorbereitung ans andere Handy und fügt den Text dort hier ein. So müsst ihr nichts doppelt eingeben.</Footnote>
      <Button
        label="Vorbereitung teilen"
        kind="secondary"
        style={{ marginTop: 12 }}
        onPress={() => void Share.share({ message: JSON.stringify({ ...setup, names: state.names }) }).catch(() => undefined)}
      />
      <TextInput
        accessibilityLabel="Erhaltene Vorbereitung einfügen"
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
      {open.length > 0 && <Footnote>Es fehlt noch: {open.join(', ')}.</Footnote>}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 },
  up: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
