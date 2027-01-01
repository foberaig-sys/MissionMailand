import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { playerOf } from '../../../game/ballot';
import { DAYS, kindOf } from '../../../game/content';
import { colorOf } from '../../../game/game';
import { allChallenges, CHALLENGES, challengeProgress, challengeSkipped, challengeTitle, isDefaultPlan, nextStep, type Plan, type Slot } from '../../../game/plan';
import { useGame } from '../../../store';
import { useNow } from '../../../ui/clock';
import { Footnote, Page } from '../../../ui/components';
import { NextStep } from '../../../ui/NextStep';
import { OpenMissions } from '../../../ui/OpenMissions';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';
import { Stop } from '../../../ui/Thread';

const ROW = 104;
const HEAD = 52;
const GAP = 12;
const NODE = 60;
const EDGE = 52;
const EMPTY = 40;

/** Oberkante jedes Tages und Mittelpunkt jeder Challenge. Ein leerer Tag ist nur eine Zeile hoch. */
function layout(plan: Plan) {
  const height = (slots: readonly Slot[]) => HEAD + (slots.length * ROW || EMPTY);
  const bands = plan.map((slots, day) => ({
    top: plan.slice(0, day).reduce((y, k) => y + height(k) + GAP, 0),
    height: height(slots),
  }));
  const nodes = allChallenges(plan).map((challenge, i) => ({
    ...challenge,
    y: bands[challenge.day].top + HEAD + (plan[challenge.day].indexOf(challenge.slot) + 0.5) * ROW - 8,
    left: i % 2 === 0,
  }));
  const last = bands[bands.length - 1];
  return { bands, nodes, total: last.top + last.height };
}

const open = (day: number, slot: Slot, step?: string) =>
  router.push({ pathname: '/challenge', params: { day, kind: slot, ...(step ? { step } : {}) } });

/** Startseite: oben die aktuelle Quest, darunter alle Challenges der Reise auf einer Linie. */
export default function ProgressScreen() {
  const { state } = useGame();
  const theme = useTheme();
  const guide = nextStep(state, useNow());
  const next = guide.status === 'step' ? playerOf(state, guide.step) : undefined;
  const [width, setWidth] = useState(0);
  const { bands, nodes, total } = useMemo(() => layout(state.plan), [state.plan]);
  const x = (left: boolean) => (left ? EDGE : width - EDGE);

  return (
    <Page title="Fortschritt">
      <NextStep guide={guide} onOpen={open} />
      <OpenMissions />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/plan')}
        style={({ pressed }) => [styles.edit, { backgroundColor: theme.card }, pressed && { opacity: 0.6 }]}>
        <Symbol name="slider.horizontal.3" size={20} color={theme.accent} />
        <Text style={[type.headline, { color: theme.text, flex: 1 }]}>Quest bearbeiten</Text>
        <Text style={[type.subhead, { color: theme.secondary }]}>{isDefaultPlan(state.plan) ? 'Standard' : 'Individuell'}</Text>
        <Symbol name="chevron.right" size={13} color={theme.secondary} />
      </Pressable>
      <View style={{ height: total, marginTop: 12 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {bands.map(({ top, height }, day) => (
          <View key={day} style={[styles.band, { top, height, backgroundColor: theme.card }]} />
        ))}
        {width > 0 && (
          <Svg width={width} height={total} style={StyleSheet.absoluteFill}>
            {nodes.slice(1).map((to, i) => {
              const from = nodes[i];
              const middle = (from.y + to.y) / 2;
              const done = challengeProgress(state, from.day, from.slot).complete;
              return (
                <Path
                  key={to.number}
                  d={`M${x(from.left)} ${from.y} C${x(from.left)} ${middle} ${x(to.left)} ${middle} ${x(to.left)} ${to.y}`}
                  stroke={done ? theme.thread : theme.track}
                  strokeWidth={6}
                  strokeLinecap="round"
                  fill="none"
                />
              );
            })}
          </Svg>
        )}
        {bands.map(({ top }, day) => (
          <View key={day} style={[styles.head, { top: top + 4 }]}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[type.headline, styles.headText, { color: theme.text, backgroundColor: theme.card }]}>
              {DAYS[day].opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}
            </Text>
            {state.plan[day].length === 0 && (
              <Text style={[type.subhead, styles.free, { color: theme.secondary, backgroundColor: theme.card }]}>Keine Challenge geplant</Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Punkte am ${DAYS[day].label}`}
              hitSlop={8}
              onPress={() => router.push({ pathname: '/day-points', params: { day } })}
              style={({ pressed }) => [styles.points, { backgroundColor: theme.accent }, pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] }]}>
              <Symbol name="trophy.fill" size={14} color={theme.onAccent} />
              <Text maxFontSizeMultiplier={1.3} style={[type.subhead, { color: theme.onAccent, fontWeight: '600' }]}>
                Punkte
              </Text>
            </Pressable>
          </View>
        ))}
        {nodes.map(({ day, slot, number, y, left }) => {
          const { complete } = challengeProgress(state, day, slot);
          const skipped = challengeSkipped(state, day, slot);
          const isNow = guide.status === 'step' && guide.step.day === day && guide.step.slot === slot;
          const info = CHALLENGES[kindOf(slot)];
          const title = challengeTitle(state.plan, day, slot);
          return (
            <Pressable
              key={number}
              accessibilityRole="button"
              accessibilityLabel={`Challenge ${number}: ${title}, ${DAYS[day].label}${skipped ? ', übersprungen' : complete ? ', erledigt' : isNow ? ', jetzt' : ''}`}
              onPress={() => open(day, slot)}
              style={({ pressed }) => [styles.node, { top: y - NODE / 2, flexDirection: left ? 'row' : 'row-reverse' }, pressed && { opacity: 0.6 }]}>
              <Stop state={skipped ? 'skipped' : complete ? 'done' : isNow ? 'now' : 'open'} size={NODE} number={number} turn={next === undefined ? undefined : colorOf(state, next)} />
              <View style={[styles.label, { alignItems: left ? 'flex-start' : 'flex-end' }]}>
                <Text maxFontSizeMultiplier={1.3} style={[type.headline, { color: theme.text, textAlign: left ? 'left' : 'right' }]}>
                  {title}
                </Text>
                <View style={styles.status}>
                  <Symbol name={skipped ? 'forward.end.fill' : complete ? 'checkmark.circle.fill' : info.symbol} size={15} color={(complete && !skipped) || isNow ? theme.accent : theme.secondary} />
                  <Text maxFontSizeMultiplier={1.3} style={[type.footnote, { color: isNow ? theme.accent : theme.secondary }]}>
                    {skipped ? 'Übersprungen' : complete ? 'Erledigt' : isNow ? 'Jetzt' : info.points}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
      {state.phase === 'test' && (
        <Footnote>
          Testmodus: Alle Tage sind offen und zeigen Testmissionen. Am {DAYS[0].label} um Mitternacht startet das echte Spiel. Punkte,
          Fortschritt und PINs aus dem Test werden dann gelöscht, Namen, Farben und roter Faden bleiben.
        </Footnote>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  edit: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, marginTop: 12, paddingHorizontal: 16, borderRadius: 18, borderCurve: 'continuous' },
  free: { position: 'absolute', left: 10, top: 40 },
  band: { position: 'absolute', left: 0, right: 0, borderRadius: 24, borderCurve: 'continuous' },
  head: { position: 'absolute', left: 8, right: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  points: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 17 },
  headText: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, overflow: 'hidden' },
  node: { position: 'absolute', left: EDGE - NODE / 2, right: EDGE - NODE / 2, alignItems: 'center', gap: 12 },
  label: { flex: 1, gap: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
