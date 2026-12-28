// Der rote Faden: eine Tramlinie durch die Reise. Tage und Challenges sind ihre Haltestellen.
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { DAYS } from '../game/content';
import { ALL_CHALLENGES, challengeNumber, CHALLENGES, challengeProgress, challengeWhen, dayProgress, PLAN, type Kind } from '../game/plan';
import { useGame } from '../store';
import { Symbol } from './Symbol';
import { GUTTER, type, useTheme } from './theme';

export type StopState = 'done' | 'now' | 'open';

/** Haltestelle: mit Nummer (Challenge) oder ohne (Tag, dann mit Haken, sobald erledigt). */
export function Stop({ state, size = 26, number }: { state: StopState; size?: number; number?: number }) {
  const theme = useTheme();
  const look = {
    done: { backgroundColor: theme.thread, borderColor: theme.thread },
    now: { backgroundColor: theme.sun, borderColor: theme.thread },
    open: { backgroundColor: theme.card, borderColor: theme.track },
  }[state];
  const color = { done: theme.card, now: theme.onSun, open: theme.secondary }[state];
  return (
    <View style={[styles.stop, { width: size, height: size, borderRadius: size / 2 }, look]}>
      {number !== undefined ? (
        <Text allowFontScaling={false} style={{ color, fontSize: size * 0.44, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
          {number}
        </Text>
      ) : (
        state === 'done' && <Symbol name="checkmark" size={size * 0.48} color={color} />
      )}
    </View>
  );
}

const shortWeekday = (day: number) => DAYS[day].opens.toLocaleDateString('de-AT', { weekday: 'short' }).replace('.', '');

/** Leiste über den Tagen. `scroll` ist die Position des Pagers in Seiten (0 bis 3); die Kapsel folgt dem Finger. */
export function DayLine({ selected, current, scroll, onSelect }: {
  selected: number;
  /** Tag, an dem gerade gespielt wird. */
  current: number;
  scroll: Animated.AnimatedInterpolation<number>;
  onSelect: (day: number) => void;
}) {
  const { state } = useGame();
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const column = width / DAYS.length;
  const last = DAYS.length - 1;
  const { done, total } = dayProgress(state, current);
  const reached = Math.min(last, current + done / total);

  return (
    <View style={styles.dayLine} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <>
          <Animated.View
            style={[
              styles.capsule,
              {
                width: column - 8,
                backgroundColor: theme.card,
                transform: [{ translateX: scroll.interpolate({ inputRange: [0, last], outputRange: [4, 4 + column * last], extrapolate: 'clamp' }) }],
              },
            ]}
          />
          <View style={[styles.rail, { left: column / 2, width: column * last, backgroundColor: theme.track }]} />
          <View style={[styles.rail, { left: column / 2, width: column * reached, backgroundColor: theme.thread }]} />
        </>
      )}
      {DAYS.map((day, i) => {
        const complete = dayProgress(state, i).complete;
        return (
          <Pressable
            key={day.label}
            accessibilityRole="button"
            accessibilityState={{ selected: i === selected }}
            accessibilityLabel={`${day.opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}${complete ? ', erledigt' : i === current ? ', läuft' : ''}`}
            onPress={() => onSelect(i)}
            style={styles.dayStop}>
            <Stop state={complete ? 'done' : i === current ? 'now' : 'open'} />
            <Text maxFontSizeMultiplier={1.3} style={[type.footnote, { color: i === selected ? theme.text : theme.secondary, fontWeight: i === selected ? '700' : '500' }]}>
              {shortWeekday(i)} {day.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Challenges eines Tages. `lid` setzt eine Leiste darauf, die zur Karte aller Challenges führt. */
export function ChallengeLine({ day, current, onPress, lid }: { day: number; current?: Kind; onPress: (kind: Kind) => void; lid?: () => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const kinds = PLAN[day];
  const reached = (i: number) => i >= 0 && challengeProgress(state, day, kinds[i]).complete;

  return (
    <View style={[styles.line, { backgroundColor: theme.card }]}>
      {lid && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Karte aller Challenges"
          onPress={lid}
          style={({ pressed }) => [styles.lid, { backgroundColor: theme.thread }, pressed && { opacity: 0.8 }]}>
          <Symbol name="map.fill" size={18} color={theme.card} />
          <Text style={[type.headline, { color: theme.card, flex: 1 }]}>Karte aller Challenges</Text>
          <Symbol name="chevron.right" size={13} color={theme.card} />
        </Pressable>
      )}
      {kinds.map((kind, i) => {
        const info = CHALLENGES[kind];
        const number = challengeNumber(day, kind);
        const { done, total, complete } = challengeProgress(state, day, kind);
        const isNow = kind === current;
        const before = i === 0 ? day > 0 : true;
        const after = i === kinds.length - 1 ? day < DAYS.length - 1 : true;
        const status = complete ? 'Erledigt' : isNow ? 'Jetzt' : done > 0 ? (info.background ? 'Läuft' : `${done} von ${total}`) : '';
        return (
          <Pressable
            key={kind}
            accessibilityRole="button"
            accessibilityLabel={`Challenge ${number} von ${ALL_CHALLENGES.length}: ${info.title}, ${challengeWhen(kind)}, Punkte ${info.points}${status ? `, ${status}` : ''}`}
            onPress={() => onPress(kind)}
            style={({ pressed }) => [styles.challenge, pressed && { backgroundColor: theme.fill }]}>
            <View style={styles.gutter}>
              <View style={[styles.segmentTop, before && { backgroundColor: complete || isNow || reached(i - 1) ? theme.thread : theme.track }]} />
              <View style={[styles.segmentBottom, after && { backgroundColor: complete ? theme.thread : theme.track }]} />
              <Stop state={complete ? 'done' : isNow ? 'now' : 'open'} size={36} number={number} />
            </View>
            <View style={styles.challengeText}>
              <Text style={[type.headline, { color: theme.text }]}>{info.title}</Text>
              <Text style={[type.footnote, { color: theme.secondary }]}>
                {challengeWhen(kind)} · {info.points}
              </Text>
            </View>
            {status !== '' && (
              <Text style={[type.footnote, { fontWeight: '600', color: isNow ? theme.thread : theme.secondary }]}>{status}</Text>
            )}
            <Symbol name="chevron.right" size={13} color={theme.secondary} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dayLine: { flexDirection: 'row', marginHorizontal: GUTTER - 4, height: 70 },
  capsule: { position: 'absolute', top: 0, bottom: 0, borderRadius: 18, borderCurve: 'continuous' },
  rail: { position: 'absolute', top: 21, height: 4, borderRadius: 2 },
  dayStop: { flex: 1, alignItems: 'center', paddingTop: 10, gap: 5 },
  stop: { borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  line: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  lid: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 18 },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16 },
  gutter: { width: 36, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  segmentTop: { position: 'absolute', top: 0, height: '50%', width: 4 },
  segmentBottom: { position: 'absolute', bottom: 0, height: '50%', width: 4 },
  challengeText: { flex: 1, paddingVertical: 10, gap: 1 },
});
