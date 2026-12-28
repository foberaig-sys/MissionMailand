import { useLocalSearchParams } from 'expo-router';

import { DAYS } from '../game/content';
import { dayScore, PLAYER_COUNT, playerName, signed } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Card, Points, Row, Sheet } from '../ui/components';

export default function DayPointsScreen() {
  const { state } = useGame();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(useLocalSearchParams<{ day: string }>().day) || 0));
  const scores = Array.from({ length: PLAYER_COUNT }, (_, player) => ({ player, points: dayScore(state.log, player, day) })).sort(
    (a, b) => b.points - a.points || a.player - b.player,
  );
  return (
    <Sheet title={`Punkte am ${DAYS[day].label}`}>
      <Card inset={64}>
        {scores.map(({ player, points }) => (
          <Row
            key={player}
            title={playerName(state, player)}
            leading={<Avatar player={player} size={36} />}
            trailing={<Points value={signed(points)} muted={points === 0} />}
          />
        ))}
      </Card>
    </Sheet>
  );
}
