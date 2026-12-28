import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { DAYS } from '../../../game/content';
import { ALL_CHALLENGES, CHALLENGES, challengeProgress, nextStep, PLAN, type Kind } from '../../../game/plan';
import { useGame } from '../../../store';
import { useNow } from '../../../ui/clock';
import { Footnote, Page, TextButton } from '../../../ui/components';
import { NextStep } from '../../../ui/NextStep';
import { Symbol } from '../../../ui/Symbol';
import { type, useTheme } from '../../../ui/theme';
import { Stop } from '../../../ui/Thread';

const ROW = 104;
const HEAD = 52;
const GAP = 12;
const NODE = 60;
const EDGE = 52;

/** Oberkante jedes Tages und Mittelpunkt jeder Challenge. */
const bands = PLAN.map((kinds, day) => ({
  top: PLAN.slice(0, day).reduce((y, k) => y + HEAD + k.length * ROW + GAP, 0),
  height: HEAD + kinds.length * ROW,
}));
const nodes = ALL_CHALLENGES.map((challenge, i) => ({
  ...challenge,
  y: bands[challenge.day].top + HEAD + (PLAN[challenge.day].indexOf(challenge.kind) + 0.5) * ROW - 8,
  left: i % 2 === 0,
}));
const HEIGHT = bands[bands.length - 1].top + bands[bands.length - 1].height;

const open = (day: number, kind: Kind, step?: string) =>
  router.push({ pathname: '/challenge', params: { day, kind, ...(step ? { step } : {}) } });

/** Startseite: oben die aktuelle Quest, darunter alle Challenges der Reise auf einer Linie. */
export default function ProgressScreen() {
  const { state } = useGame();
  const theme = useTheme();
  const guide = nextStep(state, useNow());
  const [width, setWidth] = useState(0);
  const x = (left: boolean) => (left ? EDGE : width - EDGE);

  return (
    <Page>
      <NextStep guide={guide} onOpen={open} />
      <View style={{ height: HEIGHT, marginTop: 20 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {bands.map(({ top, height }, day) => (
          <View key={day} style={[styles.band, { top, height, backgroundColor: theme.card }]} />
        ))}
        {width > 0 && (
          <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
            {nodes.slice(1).map((to, i) => {
              const from = nodes[i];
              const middle = (from.y + to.y) / 2;
              const done = challengeProgress(state, from.day, from.kind).complete;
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
            <View style={{ backgroundColor: theme.card, borderRadius: 14, paddingHorizontal: 8 }}>
              <TextButton label="Punkte" onPress={() => router.push({ pathname: '/day-points', params: { day } })} />
            </View>
          </View>
        ))}
        {nodes.map(({ day, kind, number, y, left }) => {
          const { complete } = challengeProgress(state, day, kind);
          const isNow = guide.status === 'step' && guide.step.day === day && guide.step.kind === kind;
          const info = CHALLENGES[kind];
          return (
            <Pressable
              key={number}
              accessibilityRole="button"
              accessibilityLabel={`Challenge ${number}: ${info.title}, ${DAYS[day].label}${complete ? ', erledigt' : isNow ? ', jetzt' : ''}`}
              onPress={() => open(day, kind)}
              style={({ pressed }) => [styles.node, { top: y - NODE / 2, flexDirection: left ? 'row' : 'row-reverse' }, pressed && { opacity: 0.6 }]}>
              <Stop state={complete ? 'done' : isNow ? 'now' : 'open'} size={NODE} number={number} />
              <View style={[styles.label, { alignItems: left ? 'flex-start' : 'flex-end' }]}>
                <Text maxFontSizeMultiplier={1.3} style={[type.headline, { color: theme.text, textAlign: left ? 'left' : 'right' }]}>
                  {info.title}
                </Text>
                <View style={styles.status}>
                  <Symbol name={complete ? 'checkmark.circle.fill' : info.symbol} size={15} color={complete || isNow ? theme.thread : theme.secondary} />
                  <Text maxFontSizeMultiplier={1.3} style={[type.footnote, { color: isNow ? theme.thread : theme.secondary }]}>
                    {complete ? 'Erledigt' : isNow ? 'Jetzt' : info.points}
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
          Fortschritt und PINs aus dem Test werden dann gelöscht, die Namen bleiben.
        </Footnote>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute', left: 0, right: 0, borderRadius: 24, borderCurve: 'continuous' },
  head: { position: 'absolute', left: 8, right: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headText: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, overflow: 'hidden' },
  node: { position: 'absolute', left: EDGE - NODE / 2, right: EDGE - NODE / 2, alignItems: 'center', gap: 12 },
  label: { flex: 1, gap: 2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
