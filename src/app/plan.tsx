import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';

import { DAYS, DEFAULT_PLAN, kindOf, type Slot } from '../game/content';
import {
  addable,
  challengeNumber,
  CHALLENGES,
  challengeTitle,
  isDefaultPlan,
  lostChallenges,
  moveChallenge,
  nudgeChallenge,
  raceIds,
  slotWhen,
  withChallenge,
  withoutChallenge,
  type Plan,
} from '../game/plan';
import { raceActions } from '../race/store';
import { useGame } from '../store';
import { Button, Footnote, Row, Sheet } from '../ui/components';
import { confirm } from '../ui/confirm';
import { haptic } from '../ui/haptics';
import { Stop } from '../ui/Thread';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

const HEAD = 54;
const ROW = 66;
const ADD = 54;
const GAP = 16;
/** So nah am Rand rollt die Liste beim Ziehen mit. */
const EDGE = 90;

const slotId = (day: number, slot: Slot) => `${day}/${slot}`;

/** Oberkante jedes Tages und jeder Challenge. `extra` ist die aufgeklappte Auswahl eines Tages. */
function layout(plan: Plan, extra?: { day: number; height: number }) {
  let top = 0;
  const rows = new Map<string, number>();
  const days = plan.map((slots, day) => {
    slots.forEach((slot, i) => rows.set(slotId(day, slot), top + HEAD + i * ROW));
    const add = top + HEAD + slots.length * ROW;
    const height = HEAD + slots.length * ROW + (extra?.day === day ? extra.height : ADD);
    const band = { top, add, height };
    top += height + GAP;
    return band;
  });
  return { rows, days, total: top - GAP };
}

type Target = { day: number; index: number; y: number };
type Drag = { day: number; slot: Slot; target: Target };

/** Den roten Faden selbst zusammenstellen. Jede Änderung gilt sofort. */
export default function PlanScreen() {
  const { state, setPlan } = useGame();
  const theme = useTheme();
  const { plan } = state;
  const [adding, setAdding] = useState<number>();
  const [drag, setDrag] = useState<Drag>();

  // Während des Ziehens zeigt die Liste schon, wie der Faden nach dem Loslassen aussieht.
  const preview = useMemo(() => (drag ? moveChallenge(plan, drag.day, drag.slot, drag.target.day, drag.target.index) : { plan, slot: undefined }), [plan, drag]);
  const options = addable(plan);
  const board = layout(preview.plan, adding === undefined ? undefined : { day: adding, height: options.length * ADD });

  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const view = useRef({ offset: 0, height: 0 });
  const live = useRef<{ day: number; slot: Slot; y: Animated.Value; from: number; finger: number; startFinger: number; startOffset: number; targets: Target[]; target?: Target; frame: number }>(undefined);
  /** Wo eine Zeile losgelassen wurde. An einem anderen Tag ist sie eine neue Zeile und gleitet von dort weiter. */
  const dropped = useRef<{ id: string; y: number }>(undefined);
  useEffect(() => () => cancelAnimationFrame(live.current?.frame ?? 0), []);

  /** Übernimmt den neuen Faden. Gehen Ergebnisse verloren, erst nach Rückfrage. */
  const apply = (next: Plan, moved?: { from: string; to: string; y?: number }) => {
    const go = () => {
      dropped.current = moved?.y === undefined ? undefined : { id: moved.to, y: moved.y };
      haptic.select();
      setPlan(next);
      setAdding(undefined);
      if (moved && moved.from !== moved.to) raceActions.moveSetup(moved.from, moved.to);
      raceActions.keepSetups(raceIds(next));
    };
    const lost = lostChallenges(state, next);
    if (!lost.length) return go();
    confirm(
      'Ergebnisse löschen?',
      `Schon begonnen: ${lost.map((c) => `${challengeTitle(plan, c.day, c.slot)} am ${DAYS[c.day].label}`).join(', ')}. Fortschritt und Punkte davon gehen verloren.`,
      'Ändern und löschen',
      go,
    );
  };

  const place = () => {
    const l = live.current;
    if (!l) return;
    const y = l.from + l.finger - l.startFinger + view.current.offset - l.startOffset;
    l.y.setValue(y);
    const target = l.targets.reduce((best, t) => (Math.abs(t.y - y) < Math.abs(best.y - y) ? t : best));
    l.target = target;
    setDrag((d) => {
      if (d && d.target.day === target.day && d.target.index === target.index) return d;
      if (d) haptic.select();
      return { day: l.day, slot: l.slot, target };
    });
  };

  const start = (day: number, slot: Slot, y: Animated.Value, finger: number, began: number) => {
    if (live.current) return;
    haptic.open();
    setAdding(undefined);
    const from = layout(plan).rows.get(slotId(day, slot))!;
    const targets = withoutChallenge(plan, day, slot).flatMap((slots, d) =>
      Array.from({ length: slots.length + 1 }, (_, index) => {
        const next = moveChallenge(plan, day, slot, d, index);
        return { day: d, index, y: layout(next.plan).rows.get(slotId(d, next.slot))! };
      }),
    );
    y.stopAnimation();
    live.current = { day, slot, y, from, finger, startFinger: began, startOffset: view.current.offset, targets, frame: 0 };
    place();
    // Rollt mit, solange der Finger nahe am oberen oder unteren Rand ist.
    const step = () => {
      const l = live.current;
      if (!l) return;
      const { offset, height, top } = { ...view.current, ...frame.current };
      const above = top + EDGE - l.finger;
      const below = l.finger - (top + height - EDGE);
      const speed = above > 0 ? -Math.min(above, EDGE) / 7 : below > 0 ? Math.min(below, EDGE) / 7 : 0;
      if (speed) scroll.current?.scrollTo({ y: Math.max(0, offset + speed), animated: false });
      l.frame = requestAnimationFrame(step);
    };
    live.current.frame = requestAnimationFrame(step);
  };
  /** Lage des rollenden Bereichs auf dem Bildschirm. */
  const frame = useRef({ top: 0 });

  const end = (dropping: boolean) => {
    const l = live.current;
    if (!l) return;
    cancelAnimationFrame(l.frame);
    live.current = undefined;
    const { target } = l;
    setDrag(undefined);
    if (!dropping || !target || (target.day === l.day && target.index === plan[l.day].indexOf(l.slot))) return;
    const next = moveChallenge(plan, l.day, l.slot, target.day, target.index);
    apply(next.plan, { from: slotId(l.day, l.slot), to: slotId(target.day, next.slot), y: l.from + l.finger - l.startFinger + view.current.offset - l.startOffset });
  };

  const nudge = (day: number, slot: Slot, by: -1 | 1) => {
    const next = nudgeChallenge(plan, day, slot, by);
    if (!next) return;
    apply(next.plan, { from: slotId(day, slot), to: slotId(next.day, next.slot) });
    AccessibilityInfo.announceForAccessibility(`${DAYS[next.day].label}, Platz ${next.plan[next.day].indexOf(next.slot) + 1}`);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Sheet
        title="Quest bearbeiten"
        fullScreen
        scroller={{
          ref: scroll,
          scrollEnabled: !drag,
          onScroll: (e) => {
            view.current.offset = e.nativeEvent.contentOffset.y;
            place();
          },
          onLayout: (e) => {
            view.current.height = e.nativeEvent.layout.height;
            frame.current.top = e.nativeEvent.layout.y;
          },
        }}>
        <Text style={[type.body, { color: theme.secondary, paddingHorizontal: 4, marginBottom: 14 }]}>
          Haltet eine Challenge gedrückt und zieht sie an ihren neuen Platz, auch in einen anderen Tag.
        </Text>
        <View style={{ height: board.total }}>
          {DAYS.map((day, d) => {
            const { top, height, add } = board.days[d];
            return (
              <View key={day.label} style={[StyleSheet.absoluteFill, { bottom: undefined }]} pointerEvents="box-none">
                <Glide y={top} style={[styles.band, { height, backgroundColor: theme.card }]}>
                  <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[type.title2, styles.day, { color: theme.text }]}>
                    {day.opens.toLocaleDateString('de-AT', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </Text>
                </Glide>
                <Glide y={add} style={styles.item}>
                  {adding === d ? (
                    options.map((kind) => (
                      <View key={kind} style={styles.add}>
                        <Row
                          title={CHALLENGES[kind].title}
                          leading={
                            <View style={styles.lead}>
                              <Symbol name={CHALLENGES[kind].symbol} size={22} color={theme.accent} />
                            </View>
                          }
                          trailing={<Symbol name="plus" size={18} color={theme.accent} />}
                          onPress={() => apply(withChallenge(plan, d, kind))}
                        />
                      </View>
                    ))
                  ) : (
                    <View style={styles.add}>
                      <Row
                        title="Challenge hinzufügen"
                        color={theme.accent}
                        leading={
                          <View style={styles.lead}>
                            <Symbol name="plus.circle.fill" size={24} color={theme.accent} />
                          </View>
                        }
                        onPress={() => setAdding(d)}
                      />
                    </View>
                  )}
                </Glide>
              </View>
            );
          })}
          {plan.flatMap((slots, d) =>
            slots.map((slot) => {
              const id = slotId(d, slot);
              const lifted = drag?.day === d && drag.slot === slot;
              // Wo die Zeile in der Vorschau steht.
              const [day, now] = lifted ? [drag.target.day, preview.slot!] : [d, slot];
              return (
                <DragRow
                  key={id}
                  y={board.rows.get(slotId(day, now))!}
                  startY={dropped.current?.id === id ? dropped.current.y : undefined}
                  lifted={lifted}
                  number={challengeNumber(preview.plan, day, now)}
                  title={challengeTitle(preview.plan, day, now)}
                  when={slotWhen(preview.plan, day, now)}
                  where={DAYS[d].label}
                  onStart={(y, finger, began) => start(d, slot, y, finger, began)}
                  onMove={(finger) => {
                    if (!live.current) return;
                    live.current.finger = finger;
                    place();
                  }}
                  onEnd={end}
                  onNudge={(by) => nudge(d, slot, by)}
                  onRemove={() => apply(withoutChallenge(plan, d, slot))}
                />
              );
            }),
          )}
        </View>
        <Footnote>
          Gespielt wird von oben nach unten. Geheimmission und Tabu beginnen an ihrem Platz, laufen nebenbei weiter und werden am Abend aufgelöst. Dieselbe
          Challenge könnt ihr so oft einplanen, wie ihr wollt. Nur das Finale gibt es einmal.
        </Footnote>
        <Button
          label={isDefaultPlan(plan) ? 'Standard ist eingestellt' : 'Standard wiederherstellen'}
          kind="secondary"
          disabled={isDefaultPlan(plan)}
          style={{ marginTop: 20 }}
          onPress={() => apply(DEFAULT_PLAN)}
        />
      </Sheet>
    </GestureHandlerRootView>
  );
}

const spring = (value: Animated.Value, toValue: number) =>
  // Ohne nativen Treiber, weil dieselben Werte beim Ziehen direkt dem Finger folgen.
  Animated.spring(value, { toValue, stiffness: 320, damping: 32, mass: 1, useNativeDriver: false });

/** Gleitet an seine neue Höhe, statt zu springen. */
function Glide({ y, style, children }: React.PropsWithChildren<{ y: number; style: React.ComponentProps<typeof Animated.View>['style'] }>) {
  const [value] = useState(() => new Animated.Value(y));
  useEffect(() => spring(value, y).start(), [value, y]);
  return <Animated.View style={[style, { transform: [{ translateY: value }] }]}>{children}</Animated.View>;
}

/** Eigene Funktion statt direkt im Aufruf: Sonst macht das Babel-Plugin von Reanimated aus den Rückrufen Worklets. */
const gesture = (
  options: { activateAfterLongPress?: number; minDistance?: number },
  onBegin: (finger: number) => void,
  onStart: (finger: number) => void,
  onMove: (finger: number) => void,
  onEnd: (dropped: boolean) => void,
) => ({
  ...options,
  runOnJS: true,
  disableReanimated: true,
  onBegin: (e: { absoluteY: number }) => onBegin(e.absoluteY),
  onActivate: (e: { absoluteY: number }) => onStart(e.absoluteY),
  onUpdate: (e: { absoluteY: number }) => onMove(e.absoluteY),
  onDeactivate: (e: { canceled: boolean }) => onEnd(!e.canceled),
  onFinalize: () => onEnd(false),
});

function DragRow({ y, startY, lifted, number, title, when, where, onStart, onMove, onEnd, onNudge, onRemove }: {
  y: number;
  startY?: number;
  lifted: boolean;
  number: number;
  title: string;
  when: string;
  where: string;
  /** `began` = wo der Finger aufgesetzt hat. */
  onStart: (y: Animated.Value, finger: number, began: number) => void;
  onMove: (finger: number) => void;
  onEnd: (dropped: boolean) => void;
  onNudge: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const theme = useTheme();
  const [value] = useState(() => new Animated.Value(startY ?? y));
  const [lift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!lifted) spring(value, y).start();
  }, [value, y, lifted]);
  useEffect(() => spring(lift, lifted ? 1 : 0).start(), [lift, lifted]);

  // Bis die Geste erkannt ist, ist der Finger schon ein Stück gewandert. Gezählt wird ab dem Aufsetzen.
  const began = useRef(0);
  const begin = (finger: number) => {
    began.current = finger;
  };
  const start = (finger: number) => onStart(value, finger, began.current);
  // Überall auf der Zeile nach kurzem Halten, am Griff sofort. So lässt sich die Liste weiter normal rollen.
  const row = usePanGesture(gesture({ activateAfterLongPress: 220 }, begin, start, onMove, onEnd));
  const handle = usePanGesture(gesture({ minDistance: 2 }, begin, start, onMove, onEnd));

  return (
    <Animated.View
      style={[
        styles.item,
        lifted && styles.lifted,
        { transform: [{ translateY: value }, { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) }] },
      ]}>
      <GestureDetector gesture={row}>
        <View style={[styles.row, { backgroundColor: theme.card }]}>
          <View
            accessible
            accessibilityLabel={`${title}, ${where}, Nummer ${number}`}
            accessibilityHint="Mit den Aktionen verschiebt ihr die Challenge."
            accessibilityActions={[
              { name: 'up', label: 'Nach oben' },
              { name: 'down', label: 'Nach unten' },
            ]}
            onAccessibilityAction={(e) => onNudge(e.nativeEvent.actionName === 'up' ? -1 : 1)}
            style={styles.main}>
            <Stop state="open" size={36} number={number} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.headline, { color: theme.text }]}>
                {title}
              </Text>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[type.footnote, { color: theme.secondary }]}>
                {when}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${where}: entfernen`}
            onPress={onRemove}
            style={({ pressed }) => [styles.icon, pressed && { opacity: 0.4 }]}>
            <Symbol name="minus.circle.fill" size={21} color={theme.thread} />
          </Pressable>
          <GestureDetector gesture={handle}>
            <View accessible={false} testID={`handle ${where} ${title}`} style={styles.icon}>
              <Symbol name="line.3.horizontal" size={20} color={theme.secondary} />
            </View>
          </GestureDetector>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: 22, borderCurve: 'continuous' },
  day: { paddingHorizontal: 16, paddingTop: 16 },
  item: { position: 'absolute', left: 0, right: 0, top: 0 },
  lifted: { zIndex: 10, boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)', borderRadius: 18 },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center', paddingRight: 4, borderRadius: 18, borderCurve: 'continuous' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 14 },
  icon: { width: 46, height: 52, alignItems: 'center', justifyContent: 'center' },
  add: { height: ADD, justifyContent: 'center', borderRadius: 18, overflow: 'hidden' },
  lead: { width: 36, alignItems: 'center' },
});
