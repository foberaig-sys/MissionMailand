import { Image, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { AVATARS } from './avatars';

// Genug Abstand untereinander und Kontrast zu weißer Schrift.
const COLORS = ['#2563C9', '#2B7A4B', '#7A45BD', '#B4510A', '#0B7285', '#B32D6E'];

/** Bild des Spielers; solange keines hinterlegt ist, Anfangsbuchstabe auf eigener Farbe. */
export function Avatar({ player, size = 40 }: { player: number; size?: number }) {
  const { state } = useGame();
  const image = AVATARS[player];
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (image) return <Image source={image} style={round} accessibilityIgnoresInvertColors />;
  const initial = state.names[player].trim() ? playerName(state, player).slice(0, 1).toUpperCase() : `${player + 1}`;
  return (
    <View style={[styles.circle, round, { backgroundColor: COLORS[player] }]}>
      <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontSize: size * 0.44, fontWeight: '600' }}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ circle: { alignItems: 'center', justifyContent: 'center' } });
