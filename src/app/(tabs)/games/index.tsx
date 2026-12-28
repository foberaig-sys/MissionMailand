import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { questsFor, SIDEQUESTS } from '../../../game/sidequests';
import { themeFor, themeInfo, THEMES } from '../../../game/themes';
import { useGame } from '../../../store';
import { Footnote, PagedPage } from '../../../ui/components';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';

/** Links die Mini-Games, rechts die Sidequests. Solange es links noch nichts gibt, öffnet der Tab rechts. */
export default function GamesScreen() {
  return (
    <PagedPage
      title="Games"
      start={1}
      pages={[
        { label: 'Mini-Games', content: <MiniGames /> },
        { label: 'Sidequests', content: <Sidequests /> },
      ]}
    />
  );
}

function MiniGames() {
  const { height } = useWindowDimensions();
  const theme = useTheme();
  return (
    <View style={[styles.soon, { minHeight: height * 0.6 }]}>
      <View style={[styles.soonIcon, { backgroundColor: theme.accent }]}>
        <Symbol name="arcade.stick.console.fill" size={64} color={theme.onAccent} />
      </View>
      <Text style={[type.title, { color: theme.text }]}>Coming soon</Text>
    </View>
  );
}

/** Nur die Namen der Sidequests. Die Fragen stehen eine Ebene tiefer. */
function Sidequests() {
  const { state } = useGame();
  const theme = useTheme();
  return (
    <>
      <View style={{ gap: 12 }}>
        {SIDEQUESTS.map((group) => {
          // Wählt jeder selbst, zählen alle Themen zusammen.
          const fixed = themeFor(state.themes, group.id);
          const quests = fixed ? questsFor(group.id, fixed) : THEMES.flatMap((t) => questsFor(group.id, t.id));
          const done = quests.filter((q) => state.side.includes(q.id)).length;
          return (
            <Pressable
              key={group.id}
              accessibilityRole="button"
              accessibilityLabel={`${group.title}, ${done} von ${quests.length} erledigt`}
              onPress={() => router.push({ pathname: '/quest', params: { id: group.id } })}
              style={({ pressed }) => [styles.card, { backgroundColor: theme.card }, pressed && { opacity: 0.6 }]}>
              <View style={[styles.icon, { backgroundColor: theme.accent }]}>
                <Symbol name={group.symbol} size={28} color={theme.onAccent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.title2, { color: theme.text }]}>{group.title}</Text>
                <Text style={[type.subhead, { color: theme.secondary }]}>
                  {done} von {quests.length} erledigt{fixed && fixed !== 'mix' ? ` · ${themeInfo(fixed).title}` : ''}
                </Text>
              </View>
              <Symbol name="chevron.right" size={15} color={theme.secondary} />
            </Pressable>
          );
        })}
      </View>
      <Footnote>Straßenumfragen für zwischendurch, an jedem Tag spielbar. Sie laufen nur zum Spaß und ändern nichts am Punktestand.</Footnote>
    </>
  );
}

const styles = StyleSheet.create({
  soon: { alignItems: 'center', justifyContent: 'center', gap: 20 },
  soonIcon: { width: 132, height: 132, borderRadius: 66, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, minHeight: 104, borderRadius: 24, borderCurve: 'continuous' },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
