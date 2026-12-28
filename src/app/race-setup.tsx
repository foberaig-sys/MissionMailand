import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { PLAYER_COUNT } from '../game/game';
import * as race from '../race/race';
import { raceActions, setupOf, useRace } from '../race/store';
import { useGame } from '../store';
import { Button, Card, Footnote, PlayerPicker, Row, SectionTitle, Segments, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

const STEP_MS = 30_000;

/** Einstellungen eines Rennens: Teams, Route und Zeiten. */
export default function RaceSetupScreen() {
  const { state, setName, setColors, setThemes } = useGame();
  const { race: id = '1/race' } = useLocalSearchParams<{ race?: string }>();
  const setup = setupOf(useRace(), id);
  const theme = useTheme();
  const [pasted, setPasted] = useState('');
  const [message, setMessage] = useState('');
  const input = [type.body, styles.input, { color: theme.text, backgroundColor: theme.card }];

  const change = (next: race.RaceSetup) => raceActions.setSetup(id, next);
  const team = (index: number, part: Partial<race.Team>) =>
    change({ ...setup, teams: setup.teams.map((t, i) => (i === index ? { ...t, ...part } : t)) as race.RaceSetup['teams'] });
  const course = race.courseOf(setup);
  const setCourse = (part: Partial<race.Course>) => change({ ...setup, course: { ...course, ...part } });
  const missing = race.missingPlaces(course);
  const total = 2 + 2 * course.stops[0].length;

  /** Wer nicht in Team A ist, spielt in Team B. */
  const togglePlayer = (player: number) => {
    const first = setup.teams[0].players;
    const next = first.includes(player) ? first.filter((p) => p !== player) : [...first, player];
    const rest = Array.from({ length: PLAYER_COUNT }, (_, p) => p).filter((p) => !next.includes(p));
    change({ ...setup, teams: [{ ...setup.teams[0], players: next }, { ...setup.teams[1], players: rest }] });
  };

  const load = () => {
    const next = race.parseSetup(pasted);
    if (!next) {
      haptic.error();
      setMessage('Das sind keine gültigen Einstellungen. Kopiert den ganzen Text aus der Nachricht.');
      return;
    }
    const { colors, themes, ...rest } = next;
    change(rest);
    next.names?.forEach((name, i) => name.trim() && !state.names[i].trim() && setName(i, name));
    if (colors) setColors(colors);
    if (themes) setThemes(themes);
    haptic.success();
    setPasted('');
    setMessage('Übernommen. Beide Handys haben jetzt dieselben Teams, dieselbe Route und dieselben Zeiten.');
  };

  const stepper = (label: string, value: number, min: number, max: number, onChange: (value: number) => void) => {
    const button = (by: 1 | -1) => {
      const next = value + by * STEP_MS;
      const off = next < min || next > max;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: 30 Sekunden ${by > 0 ? 'mehr' : 'weniger'}`}
          disabled={off}
          onPress={() => {
            haptic.select();
            onChange(next);
          }}
          style={({ pressed }) => [styles.step, { backgroundColor: theme.fill }, off && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}>
          <Symbol name={by > 0 ? 'plus' : 'minus'} size={16} color={theme.text} />
        </Pressable>
      );
    };
    return (
      <Row
        title={label}
        trailing={
          <View style={styles.stepper}>
            {button(-1)}
            <Text style={[type.headline, styles.value, { color: theme.text }]}>{race.formatTime(value)}</Text>
            {button(1)}
          </View>
        }
      />
    );
  };

  return (
    <Sheet title="Rennen einstellen">
      <SectionTitle detail={`${setup.teams[0].players.length} von 3`}>Wer ist in Team A?</SectionTitle>
      <Card>
        <PlayerPicker selected={setup.teams[0].players} onToggle={togglePlayer} />
      </Card>
      <Footnote>Alle anderen sind in Team B.</Footnote>

      {setup.teams.map((t, i) => (
        <View key={i}>
          <SectionTitle>{race.TEAM_LABELS[i]}</SectionTitle>
          <TextInput
            accessibilityLabel={`Name von ${race.TEAM_LABELS[i]}`}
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

      <SectionTitle>Route</SectionTitle>
      <Segments options={['Standard', 'Eigene Orte']} value={course.own ? 1 : 0} onChange={(i) => setCourse({ own: i === 1 })} />
      {course.own ? (
        <Card style={{ marginTop: 12 }}>
          <Row
            title="Orte auf der Karte wählen"
            subtitle={`${total - missing} von ${total} Orten gesetzt`}
            leading={<Symbol name={missing ? 'mappin.circle.fill' : 'checkmark.circle.fill'} size={26} color={theme.accent} />}
            chevron
            onPress={() => router.push({ pathname: '/race-course', params: { race: id } })}
          />
        </Card>
      ) : (
        <Footnote>Die eingebaute Route mit 3 Stationen je Team. Welche Orte das sind, bleibt bis zum Rennen geheim.</Footnote>
      )}

      <SectionTitle>Zeiten</SectionTitle>
      <Card>
        {stepper('Pause je Station', course.pause, race.MIN_PAUSE_MS, race.MAX_PAUSE_MS, (pause) => setCourse({ pause }))}
        {race.TEAM_LABELS.map((label, i) => (
          <View key={label}>
            {stepper(`Startwert ${label}`, course.offsets[i], -race.MAX_OFFSET_MS, race.MAX_OFFSET_MS, (value) =>
              setCourse({ offsets: course.offsets.map((o, n) => (n === i ? value : o)) as race.Course['offsets'] }),
            )}
          </View>
        ))}
      </Card>
      <Footnote>Beginnt eine Uhr im Minus, hat das Team einen Vorteil, etwa weil sein Weg länger ist.</Footnote>
      {!race.isStandardCourse(setup) && (
        <Button
          label="Standard wiederherstellen"
          kind="secondary"
          style={{ marginTop: 12 }}
          onPress={() => {
            const { offsets, pause } = race.standardCourse();
            // Eigene Orte bleiben gemerkt, falls ihr sie doch noch wollt.
            setCourse({ own: false, offsets, pause });
          }}
        />
      )}

      <SectionTitle>Zweites Handy</SectionTitle>
      <Footnote>Schickt alles ans andere Handy und fügt den Text dort hier ein. So spielen beide mit denselben Teams, Orten und Zeiten.</Footnote>
      <Button
        label="Einstellungen teilen"
        kind="secondary"
        disabled={missing > 0}
        style={{ marginTop: 12 }}
        onPress={() => void Share.share({ message: race.shareText(setup, state.names, state.colors, state.themes) }).catch(() => undefined)}
      />
      <TextInput
        accessibilityLabel="Erhaltene Einstellungen einfügen"
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        onChangeText={setPasted}
        placeholder="Erhaltenen Text hier einfügen"
        placeholderTextColor={theme.secondary}
        style={[input, { minHeight: 84, maxHeight: 160, marginTop: 12, paddingTop: 14 }]}
        value={pasted}
      />
      {pasted.trim() !== '' && <Button label="Übernehmen" style={{ marginTop: 10 }} onPress={load} />}
      {message !== '' && <Footnote alert>{message}</Footnote>}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  step: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 62, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
