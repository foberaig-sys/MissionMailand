import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { DAYS, RULES } from '../../../game/content';
import { nextStep } from '../../../game/plan';
import { useGame } from '../../../store';
import { useNow } from '../../../ui/clock';
import { Card, HowTo, Page, SectionTitle } from '../../../ui/components';
import { type, useTheme } from '../../../ui/theme';
import { ChallengeLine } from '../../../ui/Thread';

const BASICS = [
  'Ihr spielt mit einem gemeinsamen Handy, das reihum geht. Nur bei „The Race“ braucht jedes Team ein eigenes.',
  'Auf der ersten Seite steht groß die aktuelle Quest und wer dran ist. Tippt darauf und folgt der Anleitung.',
  'Geheimmission und Tabu laufen den ganzen Tag. Ihr erreicht sie darunter auch während anderer Challenges.',
  'Beim ersten Öffnen legt jede Person eine eigene PIN für ihre Missionen fest.',
  'Die App trägt die Punkte selbst ein. Falsche Anschuldigungen tragt ihr unter „Punkte“ von Hand ein.',
  'Mit „Quest bearbeiten“ auf der ersten Seite könnt ihr den Ablauf umbauen. Fehlt euch Zeit oder Lust, überspringt ihr eine Challenge gemeinsam.',
  'Im Finale kürt ihr den Sieger.',
];

export default function GuideScreen() {
  const { state } = useGame();
  const theme = useTheme();
  const guide = nextStep(state, useNow());
  return (
    <Page title="Anleitung">
      <Text accessibilityRole="header" style={[type.title2, { color: theme.text, marginBottom: 10, paddingHorizontal: 4 }]}>
        So spielt ihr
      </Text>
      <Card>
        <HowTo steps={BASICS} />
      </Card>

      <SectionTitle>Der rote Faden</SectionTitle>
      {DAYS.map((day, i) => (
        <View key={day.label} style={{ marginBottom: 14 }}>
          <Text style={[type.subhead, styles.day, { color: theme.secondary }]}>
            Tag {i + 1} · {day.opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          <ChallengeLine
            day={i}
            current={guide.status === 'step' && guide.step.day === i ? guide.step.slot : undefined}
            onPress={(slot) => router.push({ pathname: '/challenge', params: { day: i, kind: slot } })}
          />
        </View>
      ))}

      <SectionTitle>So gibt es Punkte</SectionTitle>
      <Card>
        {RULES.map((rule) => (
          <View key={rule.title} style={styles.rule}>
            <View style={styles.ruleTitle}>
              <Text accessibilityRole="header" style={[type.headline, { color: theme.text, flexShrink: 1 }]}>
                {rule.title}
              </Text>
              {rule.points && <Text style={[type.subhead, { color: theme.thread, fontWeight: '600' }]}>{rule.points}</Text>}
            </View>
            <Text style={[type.subhead, { color: theme.text }]}>{rule.text}</Text>
          </View>
        ))}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  day: { fontWeight: '600', marginBottom: 6, paddingHorizontal: 4 },
  rule: { padding: 16, gap: 4 },
  ruleTitle: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});
