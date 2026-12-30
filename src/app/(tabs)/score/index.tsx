import { router } from 'expo-router';

import { pointsLabel, standings } from '../../../game/game';
import { useGame } from '../../../store';
import { Button, Footnote, Page } from '../../../ui/components';
import { LogEntries, PEEK } from '../../../ui/LogEntries';
import { PlayerGrid } from '../../../ui/PlayerGrid';

/** Platz für den Knopf und die Zeile darunter. */
const FOOT = 90;

export default function ScoreScreen() {
  const { state, saveFailed } = useGame();

  return (
    <Page
      title="Punkte"
      // Rangliste und Knopf füllen den Bildschirm. Gibt es Einträge, schaut ihre Überschrift unten noch hervor.
      first={(height) => (
        <>
          <PlayerGrid
            height={height - FOOT - (state.log.length ? PEEK : 0)}
            tiles={standings(state.log).map(({ player, rank, total }) => ({ player, rank, points: pointsLabel(total) }))}
            onPress={(player) => router.push({ pathname: '/settings/[id]', params: { id: player } })}
          />
          <Button label="Punkte von Hand eintragen" onPress={() => router.push('/entry')} style={{ marginTop: 14 }} />
          <Footnote alert={saveFailed}>
            {saveFailed
              ? 'Das Speichern klappt gerade nicht. Schreibt den Punktestand zusätzlich mit.'
              : 'Der Punktestand liegt nur auf diesem Handy.'}
          </Footnote>
        </>
      )}>
      <LogEntries />
    </Page>
  );
}
