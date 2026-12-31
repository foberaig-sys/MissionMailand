import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DAYS } from '../game/content';
import { challengeTitle, openMissions } from '../game/plan';
import { Label, Players } from '../games/ui';
import { useGame } from '../store';
import { Symbol } from './Symbol';
import { useTheme } from './theme';

/** Wer seine Mission schon gezogen hat, kommt hier mit einem Tippen auf das eigene Bild wieder zu ihr. */
export function OpenMissions() {
  const { state } = useGame();
  const theme = useTheme();
  return openMissions(state).map(({ day, slot, players }) => (
    <View key={`${day}/${slot}`} style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Label detail={`${challengeTitle(state.plan, day, slot)} · ${DAYS[day].label} · Tippe auf dein Bild`}>Meine Mission ansehen</Label>
        </View>
        <Symbol name="eye.fill" size={20} color={theme.accent} />
      </View>
      <Players players={players} onPress={(player) => router.push({ pathname: '/mission', params: { day, slot, player } })} />
    </View>
  ));
}

const styles = StyleSheet.create({
  card: { marginTop: 12, paddingHorizontal: 12, paddingVertical: 14, gap: 12, borderRadius: 24, borderCurve: 'continuous' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 4 },
});
