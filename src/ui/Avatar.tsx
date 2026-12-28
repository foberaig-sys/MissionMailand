import { Image, StyleSheet, Text, View } from 'react-native';

import { colorOf, playerName } from '../game/game';
import { useGame } from '../store';
import { avatarFor } from './avatars';
import { useTheme } from './theme';

/** Bild des Spielers auf seiner Farbe; passt keines zum Namen, der Anfangsbuchstabe. `ring` trennt es von einer Fläche in derselben Farbe. */
export function Avatar({ player, size = 40, ring }: { player: number; size?: number; ring?: boolean }) {
  const { state } = useGame();
  const theme = useTheme();
  const image = avatarFor(state.names[player]);
  const { color, on } = colorOf(state, player);
  const round = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: color,
    ...(ring ? { borderWidth: 3, borderColor: '#FFFFFF' } : { borderWidth: 1, borderColor: theme.separator }),
  };
  if (image) return <Image source={image} style={round} accessibilityIgnoresInvertColors />;
  const initial = state.names[player].trim() ? playerName(state, player).slice(0, 1).toUpperCase() : `${player + 1}`;
  return (
    <View style={[styles.circle, round]}>
      <Text allowFontScaling={false} style={{ color: on, fontSize: size * 0.44, fontWeight: '600' }}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ circle: { alignItems: 'center', justifyContent: 'center' } });
