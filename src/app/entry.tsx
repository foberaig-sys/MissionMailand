import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CATEGORIES, EVENTS } from '../game/content';
import { effectOf, getEvent, playerName, signed } from '../game/game';
import { useGame } from '../store';
import { Button, Picker } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';

/** Punkte eintragen: erst wer, dann wofür. */
export default function EntryScreen() {
  const { state, addEntry } = useGame();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [player, setPlayer] = useState(-1);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const event = selected ? getEvent(selected) : null;
  const effect = selected && player >= 0 ? effectOf(state.log, player, selected) : null;

  let hint = 'Wähle eine Person und wofür es Punkte gibt.';
  if (event && effect !== null) {
    const category = CATEGORIES.find((c) => c.id === event.category);
    hint =
      effect === event.points
        ? `${playerName(state, player)} bekommt ${signed(effect)}.`
        : `${category?.name} hat für ${playerName(state, player)} das Maximum erreicht. Gezählt: ${signed(effect)} statt ${signed(event.points)}.`;
  }

  const save = () => {
    if (!selected || player < 0 || saving) return;
    setSaving(true);
    addEntry(player, selected);
    haptic.success();
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: Platform.OS === 'ios' ? 0 : insets.top }}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[type.heading, { color: theme.text }]}>
          Punkte eintragen
        </Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()} style={styles.cancel}>
          <Text style={[type.strong, { color: theme.red }]}>Abbrechen</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[type.strong, styles.label, { color: theme.text }]}>Wer?</Text>
        <Picker
          label="Wer?"
          columns={2}
          color={theme.text}
          options={state.names.map((_, i) => playerName(state, i))}
          value={player}
          onChange={(i) => {
            haptic.select();
            setPlayer(i);
          }}
        />
        {CATEGORIES.map((category) => (
          <View key={category.id}>
            <Text style={[type.strong, styles.label, { color: theme.text }]}>{category.title}</Text>
            <View style={styles.events}>
              {EVENTS.filter((e) => e.category === category.id).map((e) => {
                const active = e.id === selected;
                return (
                  <Button
                    key={e.id}
                    label={`${e.label} (${signed(e.points)})`}
                    color={theme.text}
                    kind={active ? 'solid' : 'outline'}
                    selected={active}
                    onPress={() => {
                      haptic.select();
                      setSelected(e.id);
                    }}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.line, paddingBottom: insets.bottom + 12 }]}>
        <Text accessibilityLiveRegion="polite" style={[type.small, { color: theme.secondary }]}>
          {hint}
        </Text>
        <Button label="Eintragen" kind="sun" disabled={effect === null || saving} onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  cancel: { minHeight: 44, justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  label: { marginTop: 18, marginBottom: 8 },
  events: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingTop: 12, gap: 10 },
});
