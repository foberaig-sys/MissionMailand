import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { DAYS } from '../game/content';
import { dayScore, PLAYER_COUNT, pointsLabel } from '../game/game';
import { useGame } from '../store';
import { Sheet } from '../ui/components';
import { LogEntries, PEEK } from '../ui/LogEntries';
import { PlayerGrid } from '../ui/PlayerGrid';

/** So weit rücken die Einträge unter die Rangliste hinauf. Das Blatt hat unten weniger Rand als die Seite „Punkte“. */
const LIFT = PEEK + 14;

export default function DayPointsScreen() {
  const { state } = useGame();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(useLocalSearchParams<{ day: string }>().day) || 0));
  const scores = Array.from({ length: PLAYER_COUNT }, (_, player) => ({ player, points: dayScore(state.log, player, day) })).sort(
    (a, b) => b.points - a.points || a.player - b.player,
  );
  const logged = state.log.some((entry) => entry.day === day);
  return (
    <Sheet
      title={`Punkte am ${DAYS[day].label}`}
      // Die Rangliste füllt den Bildschirm. Gibt es Einträge, schaut ihre Überschrift unten noch hervor.
      first={(_, height) => height > 0 && (
        <PlayerGrid
          height={height - (logged ? LIFT : 0)}
          tiles={scores.map(({ player, points }) => ({ player, points: pointsLabel(points), rank: 1 + scores.filter((s) => s.points > points).length }))}
        />
      )}>
      <View style={{ marginTop: -LIFT }}>
        <LogEntries day={day} />
      </View>
    </Sheet>
  );
}
