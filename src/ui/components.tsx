import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { PropsWithChildren } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type, useTheme } from './theme';

/** Scrollende Seite mit großer Überschrift; `sun` = gelber Hintergrund. */
export function Screen({ title, sun, children }: PropsWithChildren<{ title: string; sun?: boolean }>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: sun ? theme.sun : theme.background }}>
      {focused && <StatusBar style={sun ? 'dark' : 'auto'} />}
      <ScrollView
        // iOS rückt unten selbst für die Tab-Leiste ein.
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingTop: 16,
          paddingHorizontal: 20,
          paddingBottom: Platform.OS === 'ios' ? 28 : 110,
        }}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[type.title, styles.title, { color: sun ? theme.onSun : theme.text }]}>
          {title}
        </Text>
        {children}
      </ScrollView>
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** solid = gefüllt, outline = Rahmen, sun = gelb */
  kind?: 'solid' | 'outline' | 'sun';
  color?: string;
  selected?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, kind = 'solid', color, selected, disabled, style }: ButtonProps) {
  const theme = useTheme();
  const main = color ?? theme.text;
  const filled = kind !== 'outline';
  const background = kind === 'sun' ? theme.sun : filled ? main : 'transparent';
  const foreground = kind === 'sun' ? theme.onSun : filled ? (main === theme.onSun ? '#FFFFFF' : theme.background) : main;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, borderColor: kind === 'sun' ? theme.sun : main },
        disabled && { opacity: 0.35 },
        pressed && { opacity: 0.6 },
        style,
      ]}>
      <Text adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={1} style={[type.strong, { color: foreground, flexShrink: 1 }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Auswahl aus mehreren Knöpfen, `columns` pro Zeile. */
export function Picker({ options, value, onChange, columns, color, label }: {
  options: string[];
  value: number;
  onChange: (index: number) => void;
  columns: number;
  color: string;
  label: string;
}) {
  return (
    <View accessibilityLabel={label} style={styles.picker}>
      {options.map((option, i) => (
        <View key={i} style={{ width: `${100 / columns}%`, padding: 4 }}>
          <Button
            label={option}
            color={color}
            kind={i === value ? 'solid' : 'outline'}
            selected={i === value}
            onPress={() => onChange(i)}
            style={{ paddingHorizontal: 8 }}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 12 },
  button: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  picker: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
});
