import { useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { toHex, toHsv, type Hsv } from '../game/color';
import { TextButton } from './components';
import { haptic } from './haptics';
import { type, useTheme } from './theme';

const FIELD = 156;
const BAR = 32;
const KNOB = 30;
/** Mindestabstand zwischen zwei Änderungen am Spielstand, während der Finger zieht. */
const PAUSE = 60;
const HUES = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Farbpalette: oben Sättigung und Helligkeit, darunter der Farbton. Jede Bewegung gilt sofort. */
export function ColorPicker({ color, note, onChange, onClose }: { color: string; /** Hinweis unter der Palette. */ note?: string; onChange: (hex: string) => void; onClose: () => void }) {
  const theme = useTheme();
  // Eigener Zustand: Bei Grau und Schwarz ginge der Farbton sonst verloren.
  const [hsv, setHsv] = useState(() => toHsv(color));
  const current = useRef(hsv);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const send = useRef(onChange);
  useEffect(() => {
    send.current = onChange;
  });
  const flush = () => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    send.current(toHex(current.current));
  };
  // Schließt sich die Palette mitten im Ziehen, zählt der letzte Stand.
  useEffect(() => flush, []);

  const change = (part: Partial<Hsv>) => {
    current.current = { ...current.current, ...part };
    setHsv(current.current);
    timer.current ??= setTimeout(flush, PAUSE);
  };
  const step = (part: Partial<Hsv>) => {
    haptic.select();
    change(part);
  };

  const hue = toHex({ h: hsv.h, s: 1, v: 1 });
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={[type.headline, { color: theme.text }]}>Eigene Farbe</Text>
        <TextButton label="Alle Farben" onPress={onClose} />
      </View>
      <GestureHandlerRootView style={{ gap: 14 }}>
        <Track
          testID="shade"
          height={FIELD}
          label="Helligkeit"
          value={`${Math.round(hsv.v * 100)} Prozent hell, ${Math.round(hsv.s * 100)} Prozent kräftig`}
          onStep={(by) => step({ v: clamp(hsv.v + by * 0.1) })}
          actions={[
            { name: 'more', label: 'Kräftiger', run: () => step({ s: clamp(hsv.s + 0.1) }) },
            { name: 'less', label: 'Blasser', run: () => step({ s: clamp(hsv.s - 0.1) }) },
          ]}
          x={hsv.s}
          y={1 - hsv.v}
          knob={toHex(hsv)}
          onMove={(x, y) => change({ s: x, v: 1 - y })}
          onEnd={flush}
          layers={[
            { stops: [['#FFFFFF', 1], [hue, 1]] },
            { stops: [['#000000', 0], ['#000000', 1]], down: true },
          ]}
        />
        <Track
          testID="hue"
          height={BAR}
          label="Farbton"
          value={`${Math.round(hsv.h)} Grad`}
          onStep={(by) => step({ h: (hsv.h + by * 15 + 360) % 360 })}
          x={hsv.h / 360}
          y={0.5}
          knob={hue}
          // 360 Grad wäre wieder Rot am Anfang; so bleibt der Griff unter dem Finger.
          onMove={(x) => change({ h: x * 359.9 })}
          onEnd={flush}
          layers={[{ stops: HUES.map((c) => [c, 1]) }]}
        />
      </GestureHandlerRootView>
      {note && (
        <Text accessibilityLiveRegion="polite" style={[type.footnote, styles.note, { color: theme.secondary }]}>
          {note}
        </Text>
      )}
    </View>
  );
}

type Layer = { stops: [color: string, opacity: number][]; /** Von oben nach unten statt von links nach rechts. */ down?: boolean };

/** Farbfläche mit Griff. `x` und `y` laufen von 0 bis 1. */
function Track({ testID, height, label, value, onStep, actions = [], x, y, knob, onMove, onEnd, layers }: {
  testID: string;
  height: number;
  label: string;
  value: string;
  onStep: (by: -1 | 1) => void;
  actions?: { name: string; label: string; run: () => void }[];
  x: number;
  y: number;
  knob: string;
  onMove: (x: number, y: number) => void;
  onEnd: () => void;
  layers: Layer[];
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [width, setWidth] = useState(0);
  // Der Griff bleibt ganz in der Fläche; die Ränder des Wegs liegen deshalb eine halbe Griffbreite innen.
  const inset = KNOB / 2 + 1;
  const [spanX, spanY] = [Math.max(1, width - 2 * inset), Math.max(1, height - 2 * inset)];
  const at = (e: { x: number; y: number }) => onMove(clamp((e.x - inset) / spanX), clamp((e.y - inset) / spanY));
  const pan = usePanGesture({
    // Gilt ab dem Aufsetzen, damit auch ein Tipp reicht und die Seite nicht mitrollt.
    minDistance: 0,
    runOnJS: true,
    disableReanimated: true,
    onBegin: (e: { x: number; y: number }) => {
      haptic.select();
      at(e);
    },
    onUpdate: at,
    onFinalize: onEnd,
  });
  return (
    <GestureDetector gesture={pan}>
      <View
        testID={testID}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, ...actions.map(({ name, label: text }) => ({ name, label: text }))]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment') onStep(1);
          else if (actionName === 'decrement') onStep(-1);
          else actions.find((a) => a.name === actionName)?.run();
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.track, { height, borderRadius: Math.min(16, height / 2) }]}>
        {width > 0 && (
          <Svg width={width} height={height} pointerEvents="none">
            <Defs>
              {layers.map(({ stops, down }, i) => (
                <LinearGradient key={i} id={`${id}${i}`} gradientUnits="userSpaceOnUse" x1={down ? 0 : inset} y1={down ? inset : 0} x2={down ? 0 : width - inset} y2={down ? height - inset : 0}>
                  {stops.map(([color, opacity], n) => (
                    <Stop key={n} offset={n / (stops.length - 1)} stopColor={color} stopOpacity={opacity} />
                  ))}
                </LinearGradient>
              ))}
            </Defs>
            {layers.map((_, i) => (
              <Rect key={i} width={width} height={height} fill={`url(#${id}${i})`} />
            ))}
          </Svg>
        )}
        {width > 0 && (
          <View pointerEvents="none" style={[styles.knob, { backgroundColor: knob, transform: [{ translateX: inset + x * spanX - KNOB / 2 }, { translateY: inset + y * spanY - KNOB / 2 }] }]} />
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 16, paddingBottom: 16 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  track: { overflow: 'hidden', borderCurve: 'continuous' },
  knob: { position: 'absolute', left: 0, top: 0, width: KNOB, height: KNOB, borderRadius: KNOB / 2, borderWidth: 3, borderColor: '#FFFFFF', boxShadow: '0 1px 4px rgba(0,0,0,0.45)' },
  note: { marginTop: 12 },
});
