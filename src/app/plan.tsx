import { useState } from 'react';
import { LayoutAnimation, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { DAYS, DEFAULT_PLAN } from '../game/content';
import { addable, challengeNumber, CHALLENGES, challengeWhen, isDefaultPlan, lostChallenges, moveChallenge, withChallenge, withoutChallenge, type Kind, type Plan } from '../game/plan';
import { useGame } from '../store';
import { Button, Card, Footnote, Row, SectionTitle, Sheet } from '../ui/components';
import { confirm } from '../ui/confirm';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { Stop } from '../ui/Thread';

/** Den roten Faden selbst zusammenstellen. Jede Änderung gilt sofort. */
export default function PlanScreen() {
  const { state, setPlan } = useGame();
  const theme = useTheme();
  const { plan } = state;
  const [adding, setAdding] = useState<number>();

  const apply = (next: Plan) => {
    const go = () => {
      if (Platform.OS !== 'web') LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      haptic.select();
      setPlan(next);
      setAdding(undefined);
    };
    const lost = lostChallenges(state, next);
    if (!lost.length) return go();
    confirm(
      'Ergebnisse löschen?',
      `Schon begonnen: ${lost.map((c) => `${CHALLENGES[c.kind].title} am ${DAYS[c.day].label}`).join(', ')}. Fortschritt und Punkte davon gehen verloren.`,
      'Ändern und löschen',
      go,
    );
  };

  const icon = (label: string, name: React.ComponentProps<typeof Symbol>['name'], next: Plan | null, color = theme.text) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !next }}
      disabled={!next}
      onPress={() => next && apply(next)}
      style={({ pressed }) => [styles.icon, !next && { opacity: 0.25 }, pressed && { opacity: 0.4 }]}>
      <Symbol name={name} size={19} color={color} />
    </Pressable>
  );

  return (
    <Sheet title="Roter Faden">
      <Text style={[type.body, { color: theme.secondary, paddingHorizontal: 4 }]}>
        Mit den Pfeilen verschiebt ihr eine Challenge. Am Rand eines Tages wandert sie in den nächsten.
      </Text>
      {DAYS.map((day, d) => {
        const options = addable(plan, d);
        return (
          <View key={day.label}>
            <SectionTitle>{day.opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}</SectionTitle>
            <Card inset={64}>
              {plan[d].map((kind: Kind) => {
                const { title } = CHALLENGES[kind];
                const where = `${title}, ${day.label}`;
                return (
                  <View key={kind} style={styles.row}>
                    <Stop state="open" size={36} number={challengeNumber(plan, d, kind)} />
                    <View style={styles.text}>
                      <Text style={[type.headline, { color: theme.text }]}>{title}</Text>
                      <Text style={[type.footnote, { color: theme.secondary }]}>{challengeWhen(kind)}</Text>
                    </View>
                    {icon(`${where}: nach oben`, 'chevron.up', moveChallenge(plan, d, kind, -1))}
                    {icon(`${where}: nach unten`, 'chevron.down', moveChallenge(plan, d, kind, 1))}
                    {icon(`${where}: entfernen`, 'minus.circle.fill', withoutChallenge(plan, d, kind), theme.thread)}
                  </View>
                );
              })}
              {adding === d
                ? options.map((kind) => (
                    <Row
                      key={`+${kind}`}
                      title={CHALLENGES[kind].title}
                      subtitle={challengeWhen(kind)}
                      leading={
                        <View style={styles.lead}>
                          <Symbol name={CHALLENGES[kind].symbol} size={22} color={theme.thread} />
                        </View>
                      }
                      trailing={<Symbol name="plus" size={18} color={theme.thread} />}
                      onPress={() => apply(withChallenge(plan, d, kind))}
                    />
                  ))
                : options.length > 0 && (
                    <Row
                      title="Challenge hinzufügen"
                      color={theme.thread}
                      leading={
                        <View style={styles.lead}>
                          <Symbol name="plus.circle.fill" size={24} color={theme.thread} />
                        </View>
                      }
                      onPress={() => setAdding(d)}
                    />
                  )}
            </Card>
          </View>
        );
      })}
      <Footnote>Geheimmission und Verbotenes Wort beginnen immer am Morgen und werden am Abend aufgelöst. The Race und das Finale gibt es nur einmal.</Footnote>
      <Button
        label={isDefaultPlan(plan) ? 'Standard ist eingestellt' : 'Standard wiederherstellen'}
        kind="secondary"
        disabled={isDefaultPlan(plan)}
        style={{ marginTop: 20 }}
        onPress={() => apply(DEFAULT_PLAN)}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingLeft: 14, paddingRight: 6 },
  text: { flex: 1, paddingLeft: 14, paddingVertical: 8, gap: 1 },
  icon: { width: 42, height: 48, alignItems: 'center', justifyContent: 'center' },
  lead: { width: 36, alignItems: 'center' },
});
