import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { SIDEQUESTS } from '../game/sidequests';
import { useGame } from '../store';
import { Button, dismiss, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';

/** Eine Frage, groß genug, um sie Passanten hinzuhalten. */
export default function QuestScreen() {
  const { state, toggleQuest } = useGame();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = SIDEQUESTS.find((g) => g.quests.some((q) => q.id === id)) ?? SIDEQUESTS[0];
  const quest = group.quests.find((q) => q.id === id) ?? group.quests[0];
  const done = state.side.includes(quest.id);
  return (
    <Sheet
      title={group.title}
      close="Zurück"
      footer={
        <Button
          label={done ? 'Wieder offen' : 'Erledigt'}
          kind={done ? 'secondary' : 'primary'}
          onPress={() => {
            toggleQuest(quest.id);
            haptic.success();
            dismiss();
          }}
        />
      }>
      <View style={[styles.sign, { backgroundColor: theme.sun }]}>
        <Text accessibilityLanguage="it" style={[type.largeTitle, { color: theme.onSun }]}>
          {quest.it}
        </Text>
        <Text style={[type.headline, { color: theme.onSun }]}>{quest.text}</Text>
      </View>
      <Text style={[type.body, styles.how, { color: theme.text }]}>{group.how}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sign: { gap: 16, padding: 24, minHeight: 240, justifyContent: 'center', borderRadius: 28, borderCurve: 'continuous' },
  how: { paddingHorizontal: 4, marginTop: 20 },
});
