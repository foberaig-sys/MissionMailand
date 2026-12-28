import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playerOf } from '../game/ballot';
import { DAYS, kindOf, type Slot } from '../game/content';
import { colorOf } from '../game/game';
import { alongside, CHALLENGES, challengeTitle, stepPosition, stepTitle, stepWhen, type Guide } from '../game/plan';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { Symbol } from './Symbol';
import { type, useTheme } from './theme';

/** Das Wichtigste auf der ersten Seite: die aktuelle Quest, wer dran ist und was nebenbei läuft. */
export function NextStep({ guide, onOpen }: { guide: Guide; onOpen: (day: number, slot: Slot, step?: string) => void }) {
  const { state } = useGame();
  const theme = useTheme();

  if (guide.status !== 'step') {
    const [title, text] =
      guide.status === 'wait'
        ? ['Für heute geschafft', `Weiter geht es am ${DAYS[guide.day].label}`]
        : ['Die Reise ist gespielt', 'Den Endstand findet ihr unter „Punkte“.'];
    return (
      <View accessible style={[styles.done, { backgroundColor: theme.card }]}>
        <Symbol name="checkmark.circle.fill" size={40} color={theme.accent} />
        <View style={styles.text}>
          <Text style={[type.headline, { color: theme.text }]}>{title}</Text>
          <Text style={[type.footnote, { color: theme.secondary }]}>{text}</Text>
        </View>
      </View>
    );
  }

  const { step } = guide;
  const beside = alongside(state, step);
  // Die Farbe zeigt, wer dran ist. Schwarz oder Weiß heißt: alle zusammen.
  const player = playerOf(state, step);
  const { color: back, on } = player === undefined ? { color: theme.accent, on: theme.onAccent } : colorOf(state, player);
  const color = { color: on };
  const title = challengeTitle(state.plan, step.day, step.slot);
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Aktuelle Quest am ${DAYS[step.day].label}: ${title}. ${stepTitle(state, step)}. ${stepPosition(state.plan, step)}`}
        onPress={() => onOpen(step.day, step.slot, step.id)}
        style={({ pressed }) => [styles.card, { backgroundColor: back }, pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] }]}>
        <Text maxFontSizeMultiplier={1.4} style={[type.subhead, color, { fontWeight: '600' }]}>
          {stepWhen(state.plan, step)} · {DAYS[step.day].label}
        </Text>
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[type.largeTitle, color]}>
          {title}
        </Text>
        <View style={styles.main}>
          <Text maxFontSizeMultiplier={1.3} style={[type.title2, color, { flex: 1 }]}>
            {stepTitle(state, step)}
          </Text>
          {player !== undefined ? (
            <Avatar player={player} size={76} ring />
          ) : (
            <View style={[styles.icon, { backgroundColor: theme.onAccent }]}>
              <Symbol name={CHALLENGES[step.kind].symbol} size={32} color={theme.accent} />
            </View>
          )}
        </View>
        <View style={[styles.go, { backgroundColor: on }]}>
          <Text maxFontSizeMultiplier={1.4} style={[type.headline, { color: back }]}>
            Los geht’s
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.4} style={[type.footnote, color, { textAlign: 'center' }]}>
          {stepPosition(state.plan, step)}
        </Text>
      </Pressable>
      {beside.length > 0 && (
        <View style={styles.beside}>
          {beside.map((slot) => (
            <Pressable
              key={slot}
              accessibilityRole="button"
              accessibilityLabel={`Läuft nebenbei: ${challengeTitle(state.plan, step.day, slot)}`}
              onPress={() => onOpen(step.day, slot)}
              style={({ pressed }) => [styles.pill, { backgroundColor: theme.card }, pressed && { opacity: 0.6 }]}>
              <Symbol name={CHALLENGES[kindOf(slot)].symbol} size={18} color={theme.accent} />
              <View style={{ flexShrink: 1 }}>
                <Text maxFontSizeMultiplier={1.3} style={[type.caption, { color: theme.secondary }]}>
                  Nebenbei
                </Text>
                <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={[type.subhead, { color: theme.text, fontWeight: '600' }]}>
                  {challengeTitle(state.plan, step.day, slot)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, minHeight: 84, borderRadius: 24, borderCurve: 'continuous' },
  card: { padding: 18, gap: 8, borderRadius: 28, borderCurve: 'continuous' },
  main: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 4 },
  go: { minHeight: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  beside: { flexDirection: 'row', gap: 10 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingHorizontal: 11, borderRadius: 18, borderCurve: 'continuous' },
});
