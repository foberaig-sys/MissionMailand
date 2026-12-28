import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { Symbol } from './Symbol';
import { type, useTheme } from './theme';

export type PlayerTile = { player: number; /** Zeile unter dem Namen. */ points: string; rank?: number };

/** Alle Spieler als Kacheln, drei nebeneinander. Mit `rank` steht der Platz in der Ecke und die Punkte sind groß. */
export function PlayerGrid({ tiles, pencil, onPress }: { tiles: PlayerTile[]; pencil?: boolean; onPress?: (player: number) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  // Solange alle gleichauf sind, sticht niemand hervor.
  const ranked = tiles.some((t) => t.rank !== undefined && t.rank > 1);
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
          style={({ pressed }) => [styles.tile, { backgroundColor: theme.card }, pressed && { opacity: 0.6 }]}>
          <Avatar player={player} size={68} />
          <View style={styles.name}>
            <Text numberOfLines={1} style={[type.headline, { color: theme.text, flexShrink: 1 }]}>
              {playerName(state, player)}
            </Text>
            {pencil && <Symbol name="pencil" size={15} color={theme.accent} />}
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit style={rank === undefined ? [type.footnote, { color: theme.secondary }] : [type.headline, { color: theme.text }]}>
            {points}
          </Text>
          {rank !== undefined && (
            <View style={[styles.rank, { backgroundColor: rank === 1 && ranked ? theme.accent : theme.fill }]}>
              <Text allowFontScaling={false} style={[type.footnote, { fontWeight: '700', color: rank === 1 && ranked ? theme.onAccent : theme.text }]}>
                {rank}
              </Text>
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  tile: { width: '31.6%', alignItems: 'center', gap: 4, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 20, borderCurve: 'continuous' },
  rank: { position: 'absolute', left: 8, top: 8, minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
