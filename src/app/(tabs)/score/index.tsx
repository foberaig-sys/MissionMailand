import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { CATEGORIES, DAYS } from '../../../game/content';
import { dayScore, getEvent, playerName, signed, standings } from '../../../game/game';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { Button, Card, Footnote, Page, Points, Row, SectionTitle, TextButton } from '../../../ui/components';
import { confirm } from '../../../ui/confirm';
import { type, useTheme } from '../../../ui/theme';

export default function ScoreScreen() {
  const { state, saveFailed, removeEntry, undoStep } = useGame();
  const theme = useTheme();

  return (
    <Page title="Punkte">
      <Card inset={92}>
        {standings(state.log).map(({ player, rank, total }) => (
          <Row
            key={player}
            title={playerName(state, player)}
            subtitle={
              DAYS.map((day, i) => ({ label: day.label, points: dayScore(state.log, player, i) }))
                .filter((d) => d.points)
                .map((d) => `${d.label} ${signed(d.points)}`)
                .join(' · ') || 'Noch keine Punkte'
            }
            leading={
              <>
                <Text style={[type.headline, styles.rank, { color: rank === 1 && total > 0 ? theme.thread : theme.secondary }]}>{rank}</Text>
                <Avatar player={player} />
              </>
            }
            trailing={<Points value={total < 0 ? signed(total) : `${total}`} />}
            chevron
            onPress={() => router.push({ pathname: '/settings/[id]', params: { id: player } })}
          />
        ))}
      </Card>
      <Footnote alert={saveFailed}>
        {saveFailed
          ? 'Das Speichern klappt gerade nicht. Schreibt den Punktestand zusätzlich mit.'
          : 'Der Punktestand liegt nur auf diesem Handy.'}
      </Footnote>

      <Button label="Punkte von Hand eintragen" onPress={() => router.push('/entry')} style={{ marginTop: 20 }} />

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

const styles = StyleSheet.create({ rank: { width: 16, textAlign: 'center', fontVariant: ['tabular-nums'] } });
