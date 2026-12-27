import { StyleSheet, Text, View } from 'react-native';

import { RULES } from '../../game/content';
import { Screen } from '../../ui/components';
import { type, useTheme } from '../../ui/theme';

export default function RulesScreen() {
  const theme = useTheme();
  const color = { color: theme.onSun };
  return (
    <Screen title="So gibt es Punkte" sun>
      {RULES.map((rule) => (
        <View key={rule.title} style={[styles.rule, { borderTopColor: theme.onSun }]}>
          <Text accessibilityRole="header" style={[type.strong, color]}>
            {rule.title}
            {rule.points ? `: ${rule.points}` : ''}
          </Text>
          <Text style={[type.body, color]}>{rule.text}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rule: { borderTopWidth: 2, paddingVertical: 14, gap: 4 },
});
