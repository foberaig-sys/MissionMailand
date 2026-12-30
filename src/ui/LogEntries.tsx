import { CATEGORIES, DAYS } from '../game/content';
import { dayEffects, getEvent, playerName, signed } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { Card, Row, SectionTitle, TextButton } from './components';
import { confirm } from './confirm';

/** Platz, damit die Überschrift unter einer Rangliste noch hervorschaut. */
export const PEEK = 34;

/** Alle Einträge, neue zuerst. Mit `day` nur die dieses Tages, samt Hinweis, wenn einer wegen des Maximums anders zählt. */
export function LogEntries({ day }: { day?: number }) {
  const { state, removeEntry, undoStep } = useGame();
  const entries = day === undefined ? state.log : state.log.filter((entry) => entry.day === day);
  if (!entries.length) return null;
  const effects = day === undefined ? {} : dayEffects(state.log, day);
  return (
    <>
      <SectionTitle>Einträge</SectionTitle>
      <Card inset={64}>
        {[...entries].reverse().map((entry) => {
          const event = getEvent(entry.event);
          const title = CATEGORIES.find((c) => c.id === event.category)?.title;
          const name = playerName(state, entry.player);
          const { step } = entry;
          const effect = effects[entry.id] ?? event.points;
          const what = `${title}: ${event.label}`;
          return (
            <Row
              key={entry.id}
              title={`${name} ${signed(event.points)}`}
              subtitle={`${day === undefined ? `${DAYS[entry.day].label} · ` : ''}${what}${effect === event.points ? '' : ` · zählt ${signed(effect)} wegen des Maximums`}`}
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
  );
}
