import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { questsFor, SIDEQUESTS } from '../../../game/sidequests';
import { themeFor, themeInfo, THEMES } from '../../../game/themes';
import { GameArt } from '../../../games/art';
import { GAMES } from '../../../games/logic';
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

/** Je Spiel eine Kachel in seiner Farbe, zwei pro Zeile. Bleibt eine übrig, nimmt sie die ganze Breite. */
function MiniGames() {
  return (
    <>
      <View style={styles.grid}>
        {GAMES.map(({ id, title, tagline, color, crowd }, i) => {
          const wide = i === GAMES.length - 1 && i % 2 === 0;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${crowd}`}
              onPress={() => router.push({ pathname: '/game', params: { id } })}
              style={({ pressed }) => [styles.tile, { backgroundColor: color }, wide ? styles.wide : styles.square, pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] }]}>
              <View style={!wide && { flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <GameArt id={id} color={color} size={96} />
              </View>
              <View style={wide && { flex: 1, gap: 2 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[type.title2, { color: '#FFFFFF' }]}>
                  {title}
                </Text>
                {wide && <Text maxFontSizeMultiplier={1.2} style={[type.subhead, { color: '#FFFFFF' }]}>{tagline}</Text>}
              </View>
            </Pressable>
          );
        })}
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
  tile: { borderRadius: 28, borderCurve: 'continuous', padding: 16, overflow: 'hidden' },
  square: { width: '48.4%', aspectRatio: 1 },
  wide: { width: '100%', flexDirection: 'row-reverse', alignItems: 'center', gap: 16, padding: 20 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, minHeight: 104, borderRadius: 24, borderCurve: 'continuous' },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
