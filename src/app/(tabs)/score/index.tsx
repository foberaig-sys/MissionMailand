import { router } from 'expo-router';

import { CATEGORIES, DAYS } from '../../../game/content';
import { getEvent, playerName, pointsLabel, signed, standings } from '../../../game/game';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { Button, Card, Footnote, Page, Row, SectionTitle, TextButton } from '../../../ui/components';
import { confirm } from '../../../ui/confirm';
import { PlayerGrid } from '../../../ui/PlayerGrid';

/** Platz für den Knopf und die Zeile darunter. */
const FOOT = 90;
/** Platz für die Überschrift der Einträge. */
const PEEK = 34;

export default function ScoreScreen() {
  const { state, saveFailed, removeEntry, undoStep } = useGame();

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
      {state.log.length > 0 && (
        <>
          <SectionTitle>Einträge</SectionTitle>
          <Card inset={64}>
            {[...state.log].reverse().map((entry) => {
              const event = getEvent(entry.event);
              const title = CATEGORIES.find((c) => c.id === event.category)?.title;
              const name = playerName(state, entry.player);
              const { step } = entry;
              return (
                <Row
                  key={entry.id}
                  title={`${name} ${signed(event.points)}`}
                  subtitle={`${DAYS[entry.day].label} · ${title}: ${event.label}`}
                  leading={<Avatar player={entry.player} size={36} />}
                  trailing={
                    <TextButton
                      label="Löschen"
                      onPress={() =>
                        confirm(
                          'Eintrag löschen?',
                          step
                            ? 'Der zugehörige Spielschritt ist danach wieder offen, mit allen seinen Punkten.'
                            : `${name}: ${title}, ${event.label} (${signed(event.points)})`,
                          'Löschen',
                          () => (step ? undoStep(step) : removeEntry(entry.id)),
                        )
                      }
                    />
                  }
                />
              );
            })}
          </Card>
        </>
      )}
    </Page>
  );
}
