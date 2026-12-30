import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { Symbol } from './Symbol';
import { type, useTheme } from './theme';

export type PlayerTile = { player: number; /** Zeile unter dem Namen. */ points: string; rank?: number };

const GOLD = '#E3A81B';
/** Abstand zwischen den Reihen. */
const GAP = 12;

/** Alle Spieler als Kacheln, drei nebeneinander. Mit `rank` steht der Platz in der Ecke, bei den Führenden ein goldener Pokal, und die Punkte sind hervorgehoben.
 * Mit `height` füllen die Kacheln diese Höhe aus, zwei nebeneinander, wenn genug Platz ist. */
export function PlayerGrid({ tiles, pencil, height, onPress }: { tiles: PlayerTile[]; pencil?: boolean; height?: number; onPress?: (player: number) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  // Solange alle gleichauf sind, führt niemand und es gibt keine Plätze.
  const ranked = tiles.some((t) => t.rank !== undefined && t.rank > 1);
  const { fontScale } = useWindowDimensions();
  // Rand, Name und Punkte einer Kachel. Der Rest gehört dem Bild.
  const chrome = 16 + 66 * Math.max(1, Math.min(fontScale, 1.3));
  const tallFor = (rows: number) => Math.floor(((height ?? 0) - (rows - 1) * GAP) / rows);
  const wide = tallFor(3) - chrome >= 70;
  const tall = height === undefined ? undefined : tallFor(wide ? 3 : 2);
  const size = tall === undefined ? 68 : Math.max(56, Math.min(wide ? 132 : 84, tall - chrome));
  return (
    <View style={styles.grid}>
      {tiles.map(({ player, points, rank }) => (
        <Pressable
          key={player}
          accessible
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityLabel={`${rank === undefined ? '' : `Platz ${rank}: `}${playerName(state, player)}, ${points}`}
          disabled={!onPress}
          onPress={() => onPress?.(player)}
          style={({ pressed }) => [styles.tile, { backgroundColor: theme.card }, tall !== undefined && { minHeight: tall, paddingVertical: 8, justifyContent: 'center', width: wide ? '48.4%' : '31.6%' }, pressed && { opacity: 0.6 }]}>
          <Avatar player={player} size={size} />
          <View style={styles.name}>
            <Text numberOfLines={1} style={[type.headline, { color: theme.text, flexShrink: 1 }]}>
              {playerName(state, player)}
            </Text>
            {pencil && <Symbol name="pencil" size={15} color={theme.accent} />}
          </View>
          {rank === undefined ? (
            <Text style={[type.footnote, { color: theme.secondary }]}>{points}</Text>
          ) : (
            <View style={[styles.points, { backgroundColor: theme.accent }]}>
              <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={[type.subhead, { fontWeight: '600', color: theme.onAccent }]}>
                {points}
              </Text>
            </View>
          )}
          {ranked && rank !== undefined && (
            <View style={[styles.rank, rank > 1 && { backgroundColor: theme.fill }]}>
              {rank === 1 ? (
                <Symbol name="trophy.fill" size={24} color={GOLD} />
              ) : (
                <Text allowFontScaling={false} style={[type.footnote, { fontWeight: '700', color: theme.text }]}>
                  {rank}
                </Text>
              )}
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: GAP },
  name: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  tile: { width: '31.6%', alignItems: 'center', gap: 4, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 20, borderCurve: 'continuous' },
  points: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', minHeight: 32, marginTop: 4, marginHorizontal: 4, paddingHorizontal: 8, borderRadius: 16 },
  rank: { position: 'absolute', left: 6, top: 6, minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
