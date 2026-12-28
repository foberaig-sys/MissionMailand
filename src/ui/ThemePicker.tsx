import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { THEMES, type ThemeId } from '../game/themes';
import { haptic } from './haptics';
import { Symbol } from './Symbol';
import { type, useTheme } from './theme';

type Props = { value?: ThemeId; onChange: (id: ThemeId) => void };

/** Alle Themen als Kacheln, zwei pro Zeile. */
export function ThemeGrid({ value, onChange }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.grid}>
      {THEMES.map(({ id, title, text, symbol }) => {
        const selected = id === value;
        const color = selected ? theme.onAccent : theme.text;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`${title}: ${text}`}
            accessibilityState={{ selected }}
            onPress={() => {
              haptic.select();
              onChange(id);
            }}
            style={({ pressed }) => [styles.tile, { backgroundColor: selected ? theme.accent : theme.card }, pressed && { transform: [{ scale: 0.97 }] }]}>
            <Symbol name={symbol} size={24} color={color} />
            <Text style={[type.headline, { color }]}>{title}</Text>
            <Text style={[type.footnote, { color: selected ? color : theme.secondary }]}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Alle Themen in einer Zeile zum Wischen. */
export function ThemeStrip({ value, onChange }: Props) {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.strip} contentContainerStyle={{ gap: 8 }}>
      {THEMES.map(({ id, title, symbol }) => {
        const selected = id === value;
        const color = selected ? theme.onAccent : theme.text;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              haptic.select();
              onChange(id);
            }}
            style={[styles.pill, { backgroundColor: selected ? theme.accent : theme.fill }]}>
            <Symbol name={symbol} size={16} color={color} />
            <Text style={[type.subhead, { color, fontWeight: '600' }]}>{title}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tile: { width: '48.6%', padding: 14, gap: 4, borderRadius: 20, borderCurve: 'continuous' },
  strip: { alignSelf: 'stretch', flexGrow: 0 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22 },
});
