import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Rect } from 'react-native-svg';

import { questsFor, SIDEQUESTS } from '../../../game/sidequests';
import { themeFor, themeInfo, THEMES } from '../../../game/themes';
import { GameIcon, Glow } from '../../../games/icons';
import { GAMES } from '../../../games/logic';
import { LOOK } from '../../../games/ui';
import { useGame } from '../../../store';
import { Footnote, PagedPage } from '../../../ui/components';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';

/** Links die Mini-Games, rechts die Sidequests. */
export default function GamesScreen() {
  return (
    <PagedPage
      title="Games"
      pages={[
        { label: 'Mini-Games', content: <MiniGames /> },
        { label: 'Sidequests', content: <Sidequests /> },
      ]}
    />
  );
}

/** Je Spiel eine farbige, quadratische Karte, zwei pro Zeile. */
function MiniGames() {
  return (
    <>
      <View style={styles.grid}>
        {GAMES.map(({ id, title, color, crowd }) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${crowd}`}
            onPress={() => router.push({ pathname: '/game', params: { id } })}
            style={({ pressed }) => [styles.tile, { backgroundColor: color }, pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] }]}>
            <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
              <Defs>
                <Glow id={`tile-${id}`} cx={0.5} cy={0.38} r={0.75} list={[[0, '#FFFFFF', 0.34], [0.5, '#FFFFFF', 0.05], [1, '#000000', 0.34]]} />
              </Defs>
              <Rect width="100%" height="100%" fill={`url(#tile-${id})`} />
            </Svg>
            <GameIcon id={id} size={112} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.name, { fontFamily: LOOK[id].font }]}>
              {title}
            </Text>
          </Pressable>
        ))}
      </View>
      <Footnote>Mini-Games laufen nur zum Spaß und ändern nichts am Punktestand.</Footnote>
    </>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: { width: '48.4%', aspectRatio: 1, borderRadius: 28, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8, overflow: 'hidden' },
  name: { color: '#FFFFFF', fontSize: 21, lineHeight: 27, fontWeight: '700', textShadowColor: '#00000080', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, minHeight: 104, borderRadius: 24, borderCurve: 'continuous' },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
