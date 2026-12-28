import { useLocalSearchParams } from 'expo-router';

import { DAYS } from '../game/content';
import { dayScore, PLAYER_COUNT, pointsLabel } from '../game/game';
import { useGame } from '../store';
import { Sheet } from '../ui/components';
import { PlayerGrid } from '../ui/PlayerGrid';

export default function DayPointsScreen() {
  const { state } = useGame();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(useLocalSearchParams<{ day: string }>().day) || 0));
  const scores = Array.from({ length: PLAYER_COUNT }, (_, player) => ({ player, points: dayScore(state.log, player, day) })).sort(
    (a, b) => b.points - a.points || a.player - b.player,
  );
  return (
    <Sheet title={`Punkte am ${DAYS[day].label}`}>
      <PlayerGrid
        tiles={scores.map(({ player, points }) => ({ player, points: pointsLabel(points), rank: 1 + scores.filter((s) => s.points > points).length }))}
      />
    </Sheet>
  );
}
