import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { CATEGORIES, COLORS, DAYS, kindOf, type Slot } from '../../../game/content';
import { alike, isHex } from '../../../game/color';
import { categoryScores, colorOf, dayScore, playerName, PLAYER_COUNT, pointsLabel, signed, standings, type GameState } from '../../../game/game';
import { partSteps } from '../../../game/plan';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { ColorPicker } from '../../../ui/ColorPicker';
import { Card, Footnote, Page, Points, Row, SectionTitle } from '../../../ui/components';
import { Figure } from '../../../ui/Figure';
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
  /** Die Farben klappen direkt unter der Figur auf, damit man die Wirkung sofort sieht. */
  const [palette, setPalette] = useState(false);
  const [mixing, setMixing] = useState(false);
  const mix = colorOf(state, player);
  const own = isHex(mix.id);
  const twin = own ? state.names.findIndex((_, p) => p !== player && alike(colorOf(state, p).color, mix.color)) : -1;
  const { height } = useWindowDimensions();
  const swap = state.swaps[player];

  return (
    <Page>
      {/* Beim Ziehen in der Palette soll iOS nicht zur Übersicht zurückwischen. */}
      <Stack.Screen options={{ gestureEnabled: !(palette && mixing) }} />
      <Figure player={player} stage={Math.min(height * (height < 700 ? 0.32 : 0.42), 400)} />
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Farbe ändern, jetzt ${mix.name}`}
          accessibilityState={{ expanded: palette }}
          onPress={() => {
            haptic.select();
            input.current?.blur();
            setPalette(!palette);
            setMixing(false);
          }}
          style={({ pressed }) => pressed && { transform: [{ scale: 0.95 }] }}>
          <Avatar player={player} size={64} />
          <View style={[styles.paint, { backgroundColor: theme.accent, borderColor: theme.background }]}>
            <Symbol name={palette ? 'chevron.up' : 'paintpalette.fill'} size={12} color={theme.onAccent} />
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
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
              <Symbol name="pencil" size={20} color={theme.accent} />
            </Pressable>
          )}
        </View>
      </View>
      {palette && mixing && (
        <ColorPicker
          color={mix.color}
          note={twin >= 0 ? `Sehr ähnlich wie die Farbe von ${playerName(state, twin)}.` : undefined}
          onChange={(hex) => setColor(player, hex)}
          onClose={() => setMixing(false)}
        />
      )}
      {palette && !mixing && (
        <>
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Eigene Farbe mischen"
              accessibilityState={{ selected: own }}
              onPress={() => {
                haptic.select();
                setMixing(true);
              }}
              style={({ pressed }) => [styles.own, pressed && { opacity: 0.6 }]}>
              <View style={styles.color}>
                <View style={[styles.ring, { borderColor: own ? mix.color : 'transparent' }]}>
                  <View style={[styles.dot, { backgroundColor: own ? mix.color : theme.fill }]}>
                    <Symbol name={own ? 'checkmark' : 'plus'} size={18} color={own ? mix.on : theme.text} />
                  </View>
                </View>
              </View>
              <Text style={[type.body, { flex: 1, color: theme.text }]}>Eigene Farbe</Text>
              <Symbol name="chevron.right" size={13} color={theme.secondary} />
            </Pressable>
          </View>
          <Footnote>Mit deiner Farbe leuchtet die aktuelle Quest, wenn du dran bist. Blasse Farben gehören schon jemandem.</Footnote>
        </>
      )}
      <Text style={[type.subhead, styles.rank, { color: theme.secondary }]}>
        Platz {standing.rank} von {PLAYER_COUNT} · {pointsLabel(standing.total)}
      </Text>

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
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  paint: { position: 'absolute', right: -4, bottom: -4, width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rank: { textAlign: 'center', marginTop: 12 },
  name: { alignSelf: 'stretch', textAlign: 'center', minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 44 },
  colors: { marginTop: 12, borderRadius: 20, borderCurve: 'continuous', flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 10, paddingHorizontal: 6 },
  color: { width: '20%', alignItems: 'center', paddingVertical: 4 },
  own: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 14 },
  ring: { width: 52, height: 52, borderRadius: 26, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pencil: { position: 'absolute', right: 2, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'center' },
});
