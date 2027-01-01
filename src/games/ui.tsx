// Bausteine der Mini-Games. Oben eine Farbfläche für das Spiel, unten eine Ablage mit den Knöpfen der App.
import { Stack } from 'expo-router';
import { createContext, use, useEffect, useRef, useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import { AppState, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colorOf, playerName } from '../game/game';
import type { ThemeId } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Button, dismiss, HowTo } from '../ui/components';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { ThemeStrip } from '../ui/ThemePicker';
import { GUTTER, type, useTheme } from '../ui/theme';
import { WHITE } from './art';
import type { GameInfo } from './logic';
import { sound, useSoundOn } from './sound';

/** Was jedes Spiel nach dem Start bekommt. */
export type PlayProps = { game: GameInfo; players: number[]; theme: ThemeId; setTheme: (theme: ThemeId) => void };

/** Farbe der Fläche und der Schrift darauf. */
export type Paint = { color: string; on: string };
const PaintContext = createContext<Paint>({ color: '#000000', on: WHITE });
export const usePaint = () => use(PaintContext);
export const gamePaint = (game: GameInfo): Paint => ({ color: game.color, on: WHITE });
/** Ist jemand dran, trägt der Bildschirm die Farbe dieser Person, wie die Karte der aktuellen Quest. */
export function usePlayerPaint() {
  const { state } = useGame();
  return (player: number): Paint => colorOf(state, player);
}

/** Setzt sich ohne Nachschwingen. Bei reduzierter Bewegung springt Reanimated von selbst ans Ziel. */
export const SETTLE = { duration: 420, dampingRatio: 1 } as const;
/** Mit Schwung, nur für seltene große Momente. */
export const POP = { duration: 520, dampingRatio: 0.62 } as const;

function Round({ name, label, onPress }: { name: ComponentProps<typeof Symbol>['name']; label: string; onPress: () => void }) {
  const { on } = usePaint();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.round, pressed && { opacity: 0.5, transform: [{ scale: 0.94 }] }]}>
      <Symbol name={name} size={17} color={on} />
    </Pressable>
  );
}

/** Ganzer Bildschirm eines Spiels. */
export function Stage({ game, paint = gamePaint(game), hud, tray, under, scroll, bare, untitled, children }: PropsWithChildren<{
  game: GameInfo;
  paint?: Paint;
  hud?: ReactNode;
  /** Ablage am Fuß mit allem, was man antippt. */
  tray?: ReactNode;
  /** Liegt auf der Farbfläche, aber unter Leiste und Ablage. */
  under?: ReactNode;
  scroll?: boolean;
  /** Nur Fläche und „Beenden“. */
  bare?: boolean;
  /** Ohne Namen in der Leiste, weil er schon groß darunter steht. */
  untitled?: boolean;
}>) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const audible = useSoundOn();
  const [help, setHelp] = useState(false);
  const top = insets.top + 4;
  return (
    <PaintContext value={paint}>
      <Stack.Screen options={{ statusBarStyle: paint.on === WHITE ? 'light' : 'dark' }} />
      <Animated.View style={[styles.stage, RECOLOR, { backgroundColor: paint.color }]}>
        {under}
        <KeyboardAvoidingView pointerEvents="box-none" behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <View pointerEvents="box-none" style={{ paddingTop: top + 52, paddingHorizontal: 20 }}>{hud}</View>
          {scroll ? (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          ) : (
            <View pointerEvents="box-none" style={[styles.body, !tray && { paddingBottom: insets.bottom + 16 }]}>{children}</View>
          )}
          {tray && <View style={[styles.tray, { backgroundColor: theme.card, paddingBottom: Math.max(insets.bottom, 16) + 4 }]}>{tray}</View>}
        </KeyboardAvoidingView>
        <View pointerEvents="box-none" style={[styles.bar, { top }]}>
          <Round name="xmark" label="Beenden" onPress={dismiss} />
          {!bare && (
            <>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[type.headline, { color: paint.on, flex: 1, textAlign: 'center', paddingLeft: 52 }]}>{untitled ? '' : game.title}</Text>
              <Round name={audible ? 'speaker.wave.2.fill' : 'speaker.slash.fill'} label={audible ? 'Ton ausschalten' : 'Ton einschalten'} onPress={sound.toggle} />
              <Round name="questionmark" label="So geht’s" onPress={() => setHelp(true)} />
            </>
          )}
        </View>
        {help && <Help game={game} onClose={() => setHelp(false)} />}
      </Animated.View>
    </PaintContext>
  );
}

/** Anleitung als Blatt von unten. Antippen daneben schließt sie. */
function Help({ game, onClose }: { game: GameInfo; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const reduced = useReducedMotion();
  const show = useSharedValue(0);
  useEffect(() => {
    show.set(withSpring(1, SETTLE));
  }, [show]);
  const dim = useAnimatedStyle(() => ({ opacity: show.get() }));
  const rise = useAnimatedStyle(() => (reduced ? { opacity: show.get() } : { transform: [{ translateY: (1 - show.get()) * 500 }] }));
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#00000073' }, dim]}>
        <Pressable accessibilityLabel="Schließen" accessibilityRole="button" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.tray, { maxHeight: '82%', backgroundColor: theme.card, paddingTop: 24, paddingBottom: Math.max(insets.bottom, 16) + 4 }, rise]}>
        <Text accessibilityRole="header" style={[type.title, { color: theme.text, paddingHorizontal: 4 }]}>So geht’s</Text>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1, marginHorizontal: -12 }}>
          <HowTo steps={game.how} />
        </ScrollView>
        <Button label="Verstanden" onPress={onClose} />
      </Animated.View>
    </View>
  );
}

/** Überschrift auf der Farbfläche. */
export function Title({ children, size = 34, sub, lines = 3 }: { children: string; size?: number; sub?: string; lines?: number }) {
  const { on } = usePaint();
  return (
    <View style={{ gap: 6, alignSelf: 'stretch' }}>
      <Text accessibilityRole="header" adjustsFontSizeToFit numberOfLines={lines} maxFontSizeMultiplier={1.2} style={[display(size), { color: on }]}>
        {children}
      </Text>
      {sub && <Text maxFontSizeMultiplier={1.4} style={[type.body, { color: on }]}>{sub}</Text>}
    </View>
  );
}

/** Große Schrift: je größer, desto enger. */
export const display = (fontSize: number) => ({ fontSize, lineHeight: Math.round(fontSize * 1.12), fontWeight: '800', letterSpacing: -fontSize * 0.022 }) as const;

type PlayersProps = { players: readonly number[]; active?: number; values?: Record<number, number>; selected?: readonly number[]; onPress?: (player: number) => void };

/** Mitspieler in einer Reihe: Wer ist dran, wer ist gewählt, und wie steht es? Mit `onPress` für die Ablage, sonst für die Farbfläche. */
export function Players({ players, active, values, onPress, selected }: PlayersProps) {
  const { state } = useGame();
  const theme = useTheme();
  const paint = usePaint();
  const ink = onPress ? { color: theme.text, badge: theme.accent, onBadge: theme.onAccent, back: theme.card } : { color: paint.on, badge: paint.on, onBadge: paint.color, back: paint.color };
  return (
    <View style={styles.players}>
      {players.map((player) => {
        const on = player === active || !!selected?.includes(player);
        const value = values?.[player] ?? 0;
        const name = playerName(state, player);
        const dim = (active !== undefined || selected?.length) && !on;
        const content = (
          <>
            <View style={[styles.ring, { borderColor: on ? ink.color : 'transparent' }, !!dim && { opacity: 0.5 }]}>
              <Avatar player={player} size={42} />
            </View>
            {value > 0 && (
              <View style={[styles.badge, { backgroundColor: ink.badge, borderColor: ink.back }]}>
                <Text allowFontScaling={false} style={[type.caption, { fontWeight: '700', fontVariant: ['tabular-nums'], color: ink.onBadge }]}>{value}</Text>
              </View>
            )}
            <Text allowFontScaling={false} numberOfLines={1} style={[type.caption, { fontWeight: on ? '700' : '500', color: ink.color }]}>{name}</Text>
          </>
        );
        const label = values ? `${name}, ${value}` : name;
        return onPress ? (
          <Pressable
            key={player}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              haptic.select();
              onPress(player);
            }}
            style={({ pressed }) => [styles.player, pressed && { transform: [{ scale: 0.94 }] }]}>
            {content}
          </Pressable>
        ) : (
          <View key={player} accessible accessibilityLabel={label} style={styles.player}>
            {content}
          </View>
        );
      })}
    </View>
  );
}

/** Beschriftung in der Ablage. */
export function Label({ children, detail }: { children: string; detail?: string }) {
  const theme = useTheme();
  return (
    <View style={{ paddingHorizontal: 4, gap: 1 }}>
      <Text style={[type.headline, { color: theme.text }]}>{children}</Text>
      {detail && <Text style={[type.footnote, { color: theme.secondary }]}>{detail}</Text>}
    </View>
  );
}

/** Mehrere Knöpfe nebeneinander. */
export const ButtonRow = ({ children }: PropsWithChildren) => <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;

/** Zwischenseite: Das Handy wechselt, bevor etwas Geheimes erscheint. */
export function Pass({ game, player, text, hud, onReady }: { game: GameInfo; player: number; text: string; hud?: ReactNode; onReady: () => void }) {
  const { state } = useGame();
  const paint = usePlayerPaint()(player);
  const name = playerName(state, player);
  return (
    <Stage game={game} paint={paint} hud={hud} tray={<Button label={`Ich bin ${name}`} onPress={onReady} />}>
      <Title sub={text}>{`Gebt das Handy an ${name}`}</Title>
      {/* key: Die Figur springt bei jeder Person neu ins Bild. */}
      <Fit>{(_, height) => <Figure key={player} player={player} height={Math.min(height, 480)} />}</Fit>
    </Stage>
  );
}

/** Nach einer Runde: Thema wechseln und weiterspielen. */
export function Again({ theme, setTheme, label = 'Nächste Runde', disabled, onPress }: Pick<PlayProps, 'theme' | 'setTheme'> & { label?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <>
      <ThemeStrip value={theme} onChange={setTheme} />
      <Button label={label} disabled={disabled} onPress={onPress} />
    </>
  );
}

/** Karte in den Farben der App, auf der Farbfläche. */
export function Sheet({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const theme = useTheme();
  return <View style={[styles.sheet, { backgroundColor: theme.card }, style]}>{children}</View>;
}

/** Karte, die sich umdreht. */
export function Flip({ open, width, height, back, front }: { open: boolean; width: number; height: number; back: ReactNode; front: ReactNode }) {
  const reduced = useReducedMotion();
  const turn = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    turn.set(withSpring(open ? 1 : 0, SETTLE));
  }, [open, turn]);
  // Bewusst flach statt mit rotateY: iOS rechnet Drehungen räumlich, dann schneidet die Karte durch den Stapel darunter.
  const face = (front: boolean) => () => {
    'worklet';
    const t = Math.min(1, Math.max(0, turn.get()));
    const side = Math.cos(Math.PI * t) * (front ? -1 : 1);
    const lift = 1 + 0.08 * Math.sin(Math.PI * t);
    return {
      opacity: side > 0 ? 1 : 0,
      transform: reduced ? [] : [{ scaleX: Math.max(0.01, side) * lift }, { scaleY: lift }],
    };
  };
  const backStyle = useAnimatedStyle(face(false));
  const frontStyle = useAnimatedStyle(face(true));
  return (
    <View style={{ width, height }}>
      <Animated.View style={[StyleSheet.absoluteFill, backStyle]}>{back}</Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, frontStyle]}>{front}</Animated.View>
    </View>
  );
}

/** Lässt den Inhalt sanft an seinen Platz gleiten. */
export function Enter({ children, delay = 0, from = 16, style }: PropsWithChildren<{ delay?: number; from?: number; style?: StyleProp<ViewStyle> }>) {
  const reduced = useReducedMotion();
  const show = useSharedValue(0);
  useEffect(() => {
    show.set(withDelay(delay, withTiming(1, { duration: 280 })));
  }, [show, delay]);
  const animated = useAnimatedStyle(() => ({ opacity: show.get(), transform: [{ translateY: reduced ? 0 : (1 - show.get()) * from }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Gibt dem Inhalt genau den Platz, der übrig bleibt. */
export function Fit({ children }: { children: (width: number, height: number) => ReactNode }) {
  const [box, setBox] = useState<{ width: number; height: number }>();
  return (
    <View
      pointerEvents="box-none"
      style={styles.fit}
      onLayout={({ nativeEvent: { layout } }) => setBox((old) => (old?.width === layout.width && old.height === layout.height ? old : { width: layout.width, height: layout.height }))}>
      {box && <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>{children(box.width, box.height)}</View>}
    </View>
  );
}

/** Schriftgröße, bei der auch das längste Wort in eine Zeile passt. */
export const fitWord = (text: string, width: number, max: number) => display(Math.min(max, Math.floor(width / (Math.max(...text.split(/[\s-]/).map((w) => w.length)) * 0.7))));

/** Ruft `hide` auf, sobald die App in den Hintergrund geht. So steht nichts Geheimes im App-Umschalter. */
export function useHideOnLeave(hide: () => void) {
  const latest = useRef(hide);
  useEffect(() => {
    latest.current = hide;
  });
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => status !== 'active' && latest.current());
    return () => sub.remove();
  }, []);
}

/** Zählt bis zu einem festen Zeitpunkt herunter. Gibt die restlichen Millisekunden zurück. */
export function useCountdown(until: number | undefined, onEnd: () => void) {
  const [left, setLeft] = useState(0);
  const latest = useRef(onEnd);
  useEffect(() => {
    latest.current = onEnd;
  });
  useEffect(() => {
    if (until === undefined) return;
    const tick = () => {
      const rest = Math.max(0, until - Date.now());
      setLeft(rest);
      if (rest > 0) return;
      clearInterval(timer);
      latest.current();
    };
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [until]);
  return left;
}

/** Wechselt die Person, fließt die Farbe weich über. */
const RECOLOR = { transitionProperty: 'backgroundColor', transitionDuration: 260, transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1) } as const;

const styles = StyleSheet.create({
  stage: { flex: 1, overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, gap: 16 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 16 },
  fit: { flex: 1, alignSelf: 'stretch' },
  tray: { borderTopLeftRadius: 32, borderTopRightRadius: 32, borderCurve: 'continuous', paddingHorizontal: GUTTER, paddingTop: 18, gap: 14 },
  bar: { position: 'absolute', left: GUTTER, right: GUTTER, flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000024' },
  players: { flexDirection: 'row', justifyContent: 'center' },
  player: { flex: 1, maxWidth: 72, minHeight: 44, alignItems: 'center', gap: 3 },
  ring: { borderWidth: 3, borderRadius: 27, padding: 2 },
  badge: { position: 'absolute', top: -5, left: '50%', marginLeft: 8, minWidth: 24, height: 24, paddingHorizontal: 5, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  sheet: { alignSelf: 'stretch', borderRadius: 24, borderCurve: 'continuous', padding: 18, gap: 4 },
});
