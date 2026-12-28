import { Image, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { avatarFor } from './avatars';
import { useTheme } from './theme';

// Genug Abstand untereinander und Kontrast zu weißer Schrift.
export const AVATAR_COLORS = ['#2563C9', '#2B7A4B', '#7A45BD', '#B4510A', '#0B7285', '#B32D6E'];

/** Bild des Spielers; passt keines zum Namen, Anfangsbuchstabe auf eigener Farbe. */
export function Avatar({ player, size = 40 }: { player: number; size?: number }) {
  const { state } = useGame();
  const theme = useTheme();
  const image = avatarFor(state.names[player]);
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (image) return <Image source={image} style={[round, { borderWidth: 1, borderColor: theme.separator }]} accessibilityIgnoresInvertColors />;
  const initial = state.names[player].trim() ? playerName(state, player).slice(0, 1).toUpperCase() : `${player + 1}`;
  return (
    <View style={[styles.circle, round, { backgroundColor: AVATAR_COLORS[player] }]}>
      <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: size * 0.44, fontWeight: '600' }}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ circle: { alignItems: 'center', justifyContent: 'center' } });
