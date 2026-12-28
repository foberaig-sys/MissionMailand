// Der rote Faden: eine Tramlinie durch die Reise. Tage und Challenges sind ihre Haltestellen.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DAYS, kindOf } from '../game/content';
import { allChallenges, challengeNumber, CHALLENGES, challengeProgress, challengeSkipped, challengeTitle, slotWhen, type Slot } from '../game/plan';
import { useGame } from '../store';
import { Symbol } from './Symbol';
import { type, useTheme } from './theme';

export type StopState = 'done' | 'skipped' | 'now' | 'open';

/** Haltestelle mit der Nummer der Challenge. */
export function Stop({ state, size = 26, number, turn }: { state: StopState; size?: number; number: number; /** Farbe dessen, der gerade dran ist. */ turn?: { color: string; on: string } }) {
  const theme = useTheme();
  const look = {
    done: { backgroundColor: theme.accent, borderColor: theme.accent },
    skipped: { backgroundColor: theme.secondary, borderColor: theme.secondary },
    now: { backgroundColor: turn?.color ?? theme.accent, borderColor: theme.accent },
    open: { backgroundColor: theme.card, borderColor: theme.outline },
  }[state];
  const color = { done: theme.card, skipped: theme.card, now: turn?.on ?? theme.onAccent, open: theme.secondary }[state];
  return (
    <View style={[styles.stop, { width: size, height: size, borderRadius: size / 2 }, look]}>
      <Text allowFontScaling={false} style={{ color, fontSize: size * 0.44, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
        {number}
      </Text>
    </View>
  );
}

/** Challenges eines Tages untereinander. */
export function ChallengeLine({ day, current, onPress }: { day: number; current?: Slot; onPress: (slot: Slot) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const slots = state.plan[day];
  const reached = (i: number) => i >= 0 && challengeProgress(state, day, slots[i]).complete;

  return (
    <View style={[styles.line, { backgroundColor: theme.card }]}>
      {slots.length === 0 && <Text style={[type.body, styles.empty, { color: theme.secondary }]}>Frei</Text>}
      {slots.map((slot, i) => {
        const info = CHALLENGES[kindOf(slot)];
        const title = challengeTitle(state.plan, day, slot);
        const number = challengeNumber(state.plan, day, slot);
        const { done, total, complete } = challengeProgress(state, day, slot);
        const skipped = challengeSkipped(state, day, slot);
        const isNow = slot === current;
        const before = i === 0 ? day > 0 : true;
        const after = i === slots.length - 1 ? day < DAYS.length - 1 : true;
        const status = skipped ? 'Übersprungen' : complete ? 'Erledigt' : isNow ? 'Jetzt' : done > 0 ? (info.background ? 'Läuft' : `${done} von ${total}`) : '';
        return (
          <Pressable
            key={slot}
            accessibilityRole="button"
            accessibilityLabel={`Challenge ${number} von ${allChallenges(state.plan).length}: ${title}, ${slotWhen(state.plan, day, slot)}, Punkte ${info.points}${status ? `, ${status}` : ''}`}
            onPress={() => onPress(slot)}
            style={({ pressed }) => [styles.challenge, pressed && { backgroundColor: theme.fill }]}>
            <View style={styles.gutter}>
              <View style={[styles.segmentTop, before && { backgroundColor: complete || isNow || reached(i - 1) ? theme.thread : theme.track }]} />
              <View style={[styles.segmentBottom, after && { backgroundColor: complete ? theme.thread : theme.track }]} />
              <Stop state={skipped ? 'skipped' : complete ? 'done' : isNow ? 'now' : 'open'} size={36} number={number} />
            </View>
            <View style={styles.challengeText}>
              <Text style={[type.headline, { color: theme.text }]}>{title}</Text>
              <Text style={[type.footnote, { color: theme.secondary }]}>
                {slotWhen(state.plan, day, slot)} · {info.points}
              </Text>
            </View>
            {status !== '' && (
              <Text style={[type.footnote, { fontWeight: '600', color: isNow ? theme.accent : theme.secondary }]}>{status}</Text>
            )}
            <Symbol name="chevron.right" size={13} color={theme.secondary} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stop: { borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  line: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  empty: { padding: 16 },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16 },
  gutter: { width: 36, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  segmentTop: { position: 'absolute', top: 0, height: '50%', width: 4 },
  segmentBottom: { position: 'absolute', bottom: 0, height: '50%', width: 4 },
  challengeText: { flex: 1, paddingVertical: 10, gap: 1 },
});
