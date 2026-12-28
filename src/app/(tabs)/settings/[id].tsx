import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CATEGORIES, COLORS, DAYS, kindOf, type Slot } from '../../../game/content';
import { categoryScores, dayScore, playerName, PLAYER_COUNT, pointsLabel, signed, standings, type GameState } from '../../../game/game';
import { partSteps } from '../../../game/plan';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { Card, Footnote, Page, Points, Row, SectionTitle } from '../../../ui/components';
import { haptic } from '../../../ui/haptics';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';

/** Stand der Mission, ohne etwas über ihren Inhalt zu verraten. */
function missionStatus(state: GameState, player: number, day: number, slot: Slot): string {
  const reveal = state.done[partSteps(day, slot, 'reveal')[player].id];
  if (reveal?.outcome === 'done') return 'Geschafft';
  if (reveal?.outcome === 'failed') return 'Nicht geschafft';
  if (reveal?.outcome === 'exposed') return 'Enttarnt';
  if (reveal) return 'Übersprungen';
  const draw = state.done[partSteps(day, slot, 'draw')[player].id];
  return draw && !draw.skipped ? 'Läuft' : 'Noch nicht gezogen';
}

export default function PlayerScreen() {
  const { state, setName, setColor } = useGame();
  const theme = useTheme();
  const player = Math.max(0, Math.min(PLAYER_COUNT - 1, Number(useLocalSearchParams<{ id: string }>().id) || 0));
  const standing = standings(state.log).find((s) => s.player === player)!;
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [editing, setEditing] = useState(false);
  const swap = state.swaps[player];

  return (
    <Page>
      <View style={styles.head}>
        <Avatar player={player} size={112} />
        <View style={{ alignSelf: 'stretch' }}>
        <TextInput
          ref={input}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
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
        {!editing && (
          <Pressable accessibilityRole="button" accessibilityLabel="Name ändern" onPress={() => input.current?.focus()} style={styles.pencil}>
            <Symbol name="pencil" size={20} color={theme.thread} />
          </Pressable>
        )}
        </View>
        <Text style={[type.subhead, { color: theme.secondary }]}>
          Platz {standing.rank} von {PLAYER_COUNT} · {pointsLabel(standing.total)}
        </Text>
      </View>

      <SectionTitle detail={COLORS.find((c) => c.id === state.colors[player])?.name}>Farbe</SectionTitle>
      <View style={[styles.colors, { backgroundColor: theme.card }]}>
        {COLORS.map(({ id, name, color, on }) => {
          const owner = state.colors.indexOf(id);
          const mine = owner === player;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={`${name}${owner >= 0 && !mine ? `, vergeben an ${playerName(state, owner)}` : ''}`}
              accessibilityState={{ selected: mine, disabled: owner >= 0 && !mine }}
              disabled={owner >= 0}
              onPress={() => {
                haptic.select();
                setColor(player, id);
              }}
              style={({ pressed }) => [styles.color, pressed && { transform: [{ scale: 0.92 }] }]}>
              <View style={[styles.ring, { borderColor: mine ? color : 'transparent' }]}>
                {owner >= 0 && !mine ? (
                  <View style={{ opacity: 0.45 }}>
                    <Avatar player={owner} size={42} />
                  </View>
                ) : (
                  <View style={[styles.dot, { backgroundColor: color }]}>{mine && <Symbol name="checkmark" size={18} color={on} />}</View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Footnote>Mit deiner Farbe leuchtet die aktuelle Quest, wenn du dran bist. Blasse Farben gehören schon jemandem.</Footnote>

      <SectionTitle>Tage</SectionTitle>
      <Card>
        {DAYS.map((day, i) => {
          const points = dayScore(state.log, player, i);
          const missions = state.plan[i].filter((slot) => kindOf(slot) === 'mission').map((slot) => missionStatus(state, player, i, slot));
          return (
            <Row
              key={day.label}
              title={day.opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}
              subtitle={missions.length ? `${missions.length > 1 ? 'Missionen' : 'Mission'}: ${missions.join(', ')}` : 'Keine Mission geplant'}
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
        <Row title="Tausch" trailing={<Text style={[type.body, { color: theme.secondary }]}>{swap === undefined ? 'Noch frei' : `Genutzt am ${DAYS[Number(swap[0])].label}`}</Text>} />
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
  name: { alignSelf: 'stretch', textAlign: 'center', minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 48 },
  colors: { borderRadius: 20, borderCurve: 'continuous', flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 10, paddingHorizontal: 6 },
  color: { width: '20%', alignItems: 'center', paddingVertical: 4 },
  ring: { width: 52, height: 52, borderRadius: 26, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pencil: { position: 'absolute', right: 2, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
});
