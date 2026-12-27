import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DAYS } from '../../game/content';
import { currentDay, dayScore, isOpen, PLAYER_COUNT, playerName, signed } from '../../game/game';
import { dayProgress, nextStep, PLAN, type Guide } from '../../game/plan';
import { useGame } from '../../store';
import { Avatar } from '../../ui/Avatar';
import { useNow } from '../../ui/clock';
import { Card, Footnote, Points, Row, SectionTitle } from '../../ui/components';
import { haptic } from '../../ui/haptics';
import { NextStep } from '../../ui/NextStep';
import { GUTTER, type, useTheme } from '../../ui/theme';
import { ChallengeLine, DayLine } from '../../ui/Thread';

/** Erste Seite: roter Faden durch die Tage, nächster Schritt und je Tag eine Seite zum Wischen. */
export default function TripScreen() {
  const { state } = useGame();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const now = useNow();

  const guide = nextStep(state, now);
  const playing =
    guide.status === 'step' ? guide.step.day : guide.status === 'wait' ? guide.day - 1 : state.phase === 'test' ? DAYS.length - 1 : currentDay(now);

  const [selected, setSelected] = useState(playing);
  const pager = useRef<ScrollViewInstance>(null);
  const [start] = useState({ x: playing * width, y: 0 });
  const [offset] = useState(() => new Animated.Value(start.x));

  const show = useCallback(
    async (day: number) => {
      const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
      pager.current?.scrollTo({ x: day * width, animated: !reduceMotion });
    },
    [width],
  );

  // Beginnt ein neuer Spieltag, blättert die App von selbst dorthin, aber erst, wenn die Seite wieder zu sehen ist.
  const focused = useIsFocused();
  const shown = useRef<number | null>(null);
  useEffect(() => {
    if (!focused || shown.current === playing) return;
    shown.current = playing;
    void show(playing);
  }, [focused, playing, show]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top + 4 }}>
      <DayLine
        selected={selected}
        current={playing}
        scroll={Animated.divide(offset, width)}
        onSelect={(day) => {
          haptic.select();
          void show(day);
        }}
      />
      <View style={{ height: 12 }} />
      <NextStep
        guide={guide}
        onPress={() =>
          guide.status === 'step' &&
          router.push({ pathname: '/challenge', params: { day: guide.step.day, kind: guide.step.kind, step: guide.step.id } })
        }
      />
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentOffset={start}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }], {
          useNativeDriver: Platform.OS !== 'web',
          listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const page = Math.round(e.nativeEvent.contentOffset.x / width);
            setSelected(Math.max(0, Math.min(DAYS.length - 1, page)));
          },
        })}
        style={{ flex: 1 }}>
        {DAYS.map((_, day) => (
          <DayPage key={day} day={day} width={width} guide={guide} now={now} bottom={insets.bottom + 80} />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function DayPage({ day, width, guide, now, bottom }: { day: number; width: number; guide: Guide; now: Date; bottom: number }) {
  const { state } = useGame();
  const theme = useTheme();
  const { done, total } = dayProgress(state, day);
  const open = isOpen(state, day, now);
  const count = PLAN[day].length;

  const scores = Array.from({ length: PLAYER_COUNT }, (_, player) => ({ player, points: dayScore(state.log, player, day) })).sort(
    (a, b) => b.points - a.points || a.player - b.player,
  );

  return (
    <ScrollView style={{ width }} contentInsetAdjustmentBehavior="never" contentContainerStyle={[styles.page, { paddingBottom: bottom }]}>
      <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
        {DAYS[day].opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}
      </Text>
      <Text style={[type.subhead, { color: theme.secondary }]}>
        Tag {day + 1} von {DAYS.length} · {count} {count === 1 ? 'Challenge' : 'Challenges'}
        {open ? ` · ${done} von ${total} Schritten` : ' · öffnet um Mitternacht'}
      </Text>

      <View style={{ height: 14 }} />
      <ChallengeLine
        day={day}
        current={guide.status === 'step' && guide.step.day === day ? guide.step.kind : undefined}
        onPress={(kind) => router.push({ pathname: '/challenge', params: { day, kind } })}
      />

      <SectionTitle>Punkte an diesem Tag</SectionTitle>
      <Card inset={64}>
        {scores.map(({ player, points }) => (
          <Row
            key={player}
            title={playerName(state, player)}
            leading={<Avatar player={player} size={36} />}
            trailing={<Points value={signed(points)} muted={points === 0} />}
            onPress={() => router.push({ pathname: '/players/[id]', params: { id: player } })}
          />
        ))}
      </Card>
      {state.phase === 'test' && (
        <Footnote>
          Testmodus: Alle Tage sind offen und zeigen Testmissionen. Am {DAYS[0].label} um Mitternacht startet das echte Spiel. Punkte,
          Fortschritt und PINs aus dem Test werden dann gelöscht, die Namen bleiben.
        </Footnote>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: GUTTER, paddingTop: 20 },
});
