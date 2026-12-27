import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DAYS } from '../game/content';
import { CHALLENGES, stepPosition, stepTitle, type Guide } from '../game/plan';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { Symbol } from './Symbol';
import { GUTTER, type, useTheme } from './theme';

/** Steht immer auf der ersten Seite und sagt, was als Nächstes passiert und wer dran ist. */
export function NextStep({ guide, onPress }: { guide: Guide; onPress: () => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const color = { color: theme.onSun };

  if (guide.status !== 'step') {
    const [title, text] =
      guide.status === 'wait'
        ? ['Für heute geschafft', `Weiter geht es am ${DAYS[guide.day].label}`]
        : ['Die Reise ist gespielt', 'Den Endstand findet ihr unter „Punkte“.'];
    return (
      <View accessible style={[styles.card, { backgroundColor: theme.card }]}>
        <Symbol name="checkmark.circle.fill" size={40} color={theme.thread} />
        <View style={styles.text}>
          <Text style={[type.headline, { color: theme.text }]}>{title}</Text>
          <Text style={[type.footnote, { color: theme.secondary }]}>{text}</Text>
        </View>
      </View>
    );
  }

  const { step } = guide;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Nächster Schritt am ${DAYS[step.day].label}: ${stepTitle(state, step)}. ${stepPosition(step)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: theme.sun }, pressed && { opacity: 0.8, transform: [{ scale: 0.985 }] }]}>
      {step.player !== undefined ? (
        <Avatar player={step.player} size={48} />
      ) : (
        <View style={[styles.icon, { backgroundColor: theme.onSun }]}>
          <Symbol name={CHALLENGES[step.kind].symbol} size={24} color={theme.sun} />
        </View>
      )}
      <View style={styles.text}>
        <Text style={[type.caption, color]}>
          Nächster Schritt · {DAYS[step.day].label} · {CHALLENGES[step.kind].when}
        </Text>
        <Text style={[type.headline, color]}>{stepTitle(state, step)}</Text>
        <Text style={[type.footnote, color]}>{stepPosition(step)}</Text>
      </View>
      <Symbol name="chevron.right" size={16} color={theme.onSun} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: GUTTER, padding: 14, minHeight: 84, borderRadius: 22, borderCurve: 'continuous' },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 1 },
});
