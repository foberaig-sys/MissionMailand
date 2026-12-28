import { Children, useEffect, useRef, useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, AppState, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Rect } from 'react-native-svg';

import { playerName } from '../game/game';
import type { ThemeId } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { dismiss } from '../ui/components';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';
import { FONT } from './fonts';
import { Fade } from './icons';
import type { GameId, GameInfo } from './logic';
import { Scene } from './scenes';
import { sound, useSoundOn } from './sound';

/** Was jedes Spiel nach dem Start bekommt. */
export type PlayProps = { game: GameInfo; players: number[]; theme: ThemeId; setTheme: (theme: ThemeId) => void };

export const native = { useNativeDriver: Platform.OS !== 'web' };
/** Text auf den Spielwelten. Der Schatten hält ihn auf jedem Untergrund lesbar. */
export const INK = '#FFFFFF';
export const SOFT = '#FFFFFFD9';
const lift: TextStyle = { textShadowColor: '#00000099', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 };

type Look = { font: string; button: readonly [top: string, bottom: string, edge: string, text: string] };
const GOLD = ['#FFE08A', '#E9A420', '#8A5A08', '#2A1A00'] as const;
export const LOOK: Record<GameId, Look> = {
  bus: { font: FONT.serif, button: GOLD },
  imposter: { font: FONT.typewriter, button: ['#E8364E', '#A8152B', '#5C0715', '#FFFFFF'] },
  forehead: { font: FONT.marker, button: ['#FFF3A0', '#FFCF33', '#9C7400', '#2B1D00'] },
  bomb: { font: FONT.heavy, button: ['#FFC04A', '#FF7A1A', '#8F3203', '#2B0C00'] },
  scale: { font: FONT.gauge, button: GOLD },
  bluff: { font: FONT.didot, button: GOLD },
  finger: { font: FONT.round, button: ['#FFFFFF', '#A6E6FF', '#2D7FB0', '#06264F'] },
};

export type Tone = 'main' | 'dark' | 'red' | 'green';
const TONES: Record<Exclude<Tone, 'main'>, Look['button']> = {
  dark: ['#4A4E57', '#24272D', '#0B0C0F', '#FFFFFF'],
  red: ['#DE2F38', '#A0121B', '#56060B', '#FFFFFF'],
  green: ['#2F8F55', '#146036', '#07301A', '#FFFFFF'],
};

/** Plastische Taste, die sich beim Drücken senkt. */
export function GameButton({ game, label, onPress, disabled, tone = 'main', icon, height = 58 }: {
  game: GameInfo;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: Tone;
  icon?: ReactNode;
  height?: number;
}) {
  const [top, bottom, edge, text] = tone === 'main' ? LOOK[game.id].button : TONES[tone];
  const id = `button-${tone === 'main' ? game.id : tone}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={[styles.button, { backgroundColor: edge }, disabled && { opacity: 0.45 }]}>
      {({ pressed }) => (
        <View style={[styles.cap, { minHeight: height }, pressed && { transform: [{ translateY: 4 }] }]}>
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
            <Defs>
              <Fade id={id} list={[[0, top], [1, bottom]]} />
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${id})`} />
          </Svg>
          <View style={styles.gloss} />
          {icon && <View>{icon}</View>}
          <Text style={[type.headline, { color: text, fontWeight: '700', textAlign: 'center', flexShrink: 1 }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Mehrere Tasten nebeneinander. */
export const ButtonRow = ({ children }: PropsWithChildren) => <View style={styles.row}>{Children.map(children, (child) => child && <View style={{ flex: 1 }}>{child}</View>)}</View>;

function Round({ name, label, onPress }: { name: ComponentProps<typeof Symbol>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={({ pressed }) => [styles.round, pressed && { opacity: 0.6 }]}>
      <Symbol name={name} size={17} color={INK} />
    </Pressable>
  );
}

/** Ganzer Bildschirm: Spielwelt, oben Leiste und Stand, in der Mitte das Spiel, am Fuß die Tasten. */
export function Stage({ game, hud, footer, scroll, bare, untitled, overlay, children }: PropsWithChildren<{
  game: GameInfo;
  hud?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  /** Nur Spielwelt und „Beenden“, etwa wenn das Handy quer liegt. */
  bare?: boolean;
  /** Ohne Namen in der Leiste, weil er schon groß darunter steht. */
  untitled?: boolean;
  overlay?: ReactNode;
}>) {
  const insets = useSafeAreaInsets();
  const audible = useSoundOn();
  const [help, setHelp] = useState(false);
  const top = insets.top + 6;
  return (
    <View style={styles.stage}>
      <Scene id={game.id} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {!bare && (
          <View style={{ paddingTop: top + 48, paddingHorizontal: 16 }}>{hud}</View>
        )}
        {scroll ? (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={styles.body}>{children}</View>
        )}
        {footer && <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) + 2 }]}>{footer}</View>}
      </KeyboardAvoidingView>
      {overlay}
      <View pointerEvents="box-none" style={[styles.bar, { top }]}>
        <Round name="xmark" label="Beenden" onPress={dismiss} />
        {!bare && (
          <>
            <Text accessibilityRole="header" numberOfLines={1} style={[styles.barTitle, lift, { fontFamily: LOOK[game.id].font }]}>{untitled ? '' : game.title}</Text>
            <Round name={audible ? 'speaker.wave.2.fill' : 'speaker.slash.fill'} label={audible ? 'Ton ausschalten' : 'Ton einschalten'} onPress={sound.toggle} />
            <Round name="questionmark" label="So geht’s" onPress={() => setHelp(true)} />
          </>
        )}
      </View>
      {help && <Help game={game} onClose={() => setHelp(false)} />}
    </View>
  );
}

function Help({ game, onClose }: { game: GameInfo; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.help, { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 22, flexGrow: 1, justifyContent: 'center', paddingVertical: 12 }}>
        <Title game={game}>So geht’s</Title>
        {game.how.map((text, i) => (
          <View key={text} style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <View style={[styles.step, { backgroundColor: LOOK[game.id].button[1] }]}>
              <Text allowFontScaling={false} style={{ fontSize: 18, fontWeight: '800', color: LOOK[game.id].button[3] }}>{i + 1}</Text>
            </View>
            <Text style={[type.body, { color: INK, flex: 1 }]}>{text}</Text>
          </View>
        ))}
      </ScrollView>
      <GameButton game={game} label="Verstanden" onPress={onClose} />
    </View>
  );
}

export function Title({ game, children, size = 32, sub }: { game: GameInfo; children: string; size?: number; sub?: string }) {
  return (
    <View style={{ gap: 6, alignSelf: 'stretch' }}>
      <Text accessibilityRole="header" adjustsFontSizeToFit numberOfLines={3} style={[styles.title, lift, { fontFamily: LOOK[game.id].font, fontSize: size, lineHeight: size * 1.2 }]}>
        {children}
      </Text>
      {sub && <Text style={[type.body, lift, { color: SOFT, textAlign: 'center' }]}>{sub}</Text>}
    </View>
  );
}

/** Dunkle Glasfläche für Stand und Hinweise. */
export const Plate = ({ children, style }: PropsWithChildren<{ style?: ComponentProps<typeof View>['style'] }>) => <View style={[styles.plate, style]}>{children}</View>;

/** Mitspieler in einer Reihe: Wer ist dran, und wie steht es? */
export function Players({ players, active, values, onPress, selected }: {
  players: readonly number[];
  active?: number;
  values?: Record<number, number>;
  onPress?: (player: number) => void;
  selected?: readonly number[];
}) {
  const { state } = useGame();
  return (
    <Plate style={styles.players}>
      {players.map((player) => {
        const on = player === active || !!selected?.includes(player);
        const value = values && (values[player] ?? 0);
        const name = playerName(state, player);
        const content = (
          <>
            <View style={[styles.halo, { borderColor: on ? '#FFD45C' : 'transparent' }]}>
              <Avatar player={player} size={42} />
              {!!value && (
                <View style={styles.count}>
                  <Text allowFontScaling={false} style={{ fontSize: 13, fontWeight: '800', color: '#1A1200' }}>{value}</Text>
                </View>
              )}
            </View>
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: 11, fontWeight: on ? '700' : '500', color: INK }}>{name}</Text>
          </>
        );
        const dim = active !== undefined && !on ? 0.6 : selected && !on ? 0.45 : 1;
        return onPress ? (
          <Pressable
            key={player}
            accessibilityRole="button"
            accessibilityLabel={value === undefined ? name : `${name}, ${value}`}
            accessibilityState={{ selected: on }}
            onPress={() => {
              haptic.select();
              onPress(player);
            }}
            style={({ pressed }) => [styles.player, { opacity: dim }, pressed && { transform: [{ scale: 0.92 }] }]}>
            {content}
          </Pressable>
        ) : (
          <View key={player} accessible accessibilityLabel={value === undefined ? name : `${name}, ${value}`} style={[styles.player, { opacity: dim }]}>
            {content}
          </View>
        );
      })}
    </Plate>
  );
}

/** Zwischenseite: Das Handy wechselt, bevor etwas Geheimes erscheint. */
export function Pass({ game, player, players, text, onReady }: { game: GameInfo; player: number; players: number[]; text: string; onReady: () => void }) {
  const { state } = useGame();
  const { height } = useWindowDimensions();
  const name = playerName(state, player);
  return (
    <Stage game={game} hud={<Players players={players} active={player} />} footer={<GameButton game={game} label={`Ich bin ${name}`} onPress={onReady} />}>
      <Title game={game} sub={text}>{`Gebt das Handy an ${name}`}</Title>
      {/* key: Die Figur springt bei jeder Person neu ins Bild. */}
      <Figure key={player} player={player} height={Math.min(height * 0.39, 440)} />
    </Stage>
  );
}

/** Unten nach einer Runde: Thema wechseln und weiterspielen. */
export function Again({ game, theme, setTheme, label = 'Nächste Runde', disabled, onPress }: Pick<PlayProps, 'game' | 'theme' | 'setTheme'> & { label?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <>
      <ThemeStrip value={theme} onChange={setTheme} />
      <GameButton game={game} label={label} disabled={disabled} onPress={onPress} />
    </>
  );
}

/** Anzeigetafel am Ende. Platz eins leuchtet golden. */
export function Scores({ game, scores, unit }: { game: GameInfo; scores: Record<number, number>; unit: (n: number) => string }) {
  const { state } = useGame();
  const list = Object.entries(scores)
    .map(([player, points]) => ({ player: Number(player), points }))
    .sort((a, b) => b.points - a.points || a.player - b.player);
  return (
    <Plate style={{ paddingVertical: 4 }}>
      {list.map(({ player, points }, i) => {
        const color = points > 0 && points === list[0].points ? '#FFD45C' : INK;
        return (
          <View key={player} accessible style={[styles.score, i > 0 && styles.scoreLine]}>
            <Avatar player={player} size={38} />
            <Text numberOfLines={1} style={[type.headline, { color, flex: 1 }]}>{playerName(state, player)}</Text>
            <Text style={{ fontFamily: LOOK[game.id].font, fontSize: 22, lineHeight: 28, fontWeight: '700', color }}>{unit(points)}</Text>
          </View>
        );
      })}
    </Plate>
  );
}

/** Stempel, der auf das Papier knallt. */
export function Stamp({ children, color = '#C4161F', size = 30, tilt = -12 }: { children: string; color?: string; size?: number; tilt?: number }) {
  const [hit] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([Animated.delay(350), Animated.spring(hit, { toValue: 1, stiffness: 420, damping: 24, mass: 1, ...native })]).start();
    const timer = setTimeout(haptic.open, 430);
    return () => clearTimeout(timer);
  }, [hit]);
  return (
    <Animated.View pointerEvents="none" style={[styles.stamp, { borderColor: color, opacity: hit, transform: [{ rotate: `${tilt}deg` }, { scale: hit.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }] }]}>
      <Text allowFontScaling={false} style={{ fontFamily: FONT.typewriter, fontSize: size, lineHeight: size * 1.2, fontWeight: '700', letterSpacing: 2, color }}>{children}</Text>
    </Animated.View>
  );
}

/** Lässt den Inhalt federnd erscheinen. */
export function Enter({ children, delay = 0, from = 30, style }: PropsWithChildren<{ delay?: number; from?: number; style?: ComponentProps<typeof View>['style'] }>) {
  const [show] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([Animated.delay(delay), Animated.spring(show, { toValue: 1, stiffness: 190, damping: 19, mass: 1, ...native })]).start();
  }, [show, delay]);
  return <Animated.View style={[style, { opacity: show, transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>{children}</Animated.View>;
}

/** Schriftgröße, bei der auch das längste Wort in eine Zeile passt. */
export const fitWord = (text: string, width: number, max: number, em = 0.62) => {
  const fontSize = Math.min(max, Math.floor(width / (Math.max(...text.split(/[\s-]/).map((w) => w.length)) * em)));
  return { fontSize, lineHeight: Math.round(fontSize * 1.18) };
};

/** Höhe, die für das Spielgerät in der Mitte bleibt, wenn Leiste, Texte und Tasten `used` Punkte brauchen. */
export function useRoom(used: number) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return Math.max(130, height - insets.top - insets.bottom - used);
}

export function useReduced() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
  }, []);
  return reduced;
}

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

const styles = StyleSheet.create({
  stage: { flex: 1, backgroundColor: '#000000', overflow: 'hidden' },
  body: { flex: 1, paddingHorizontal: 20, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', gap: 14 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 14, justifyContent: 'center', gap: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 12 },
  bar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  barTitle: { flex: 1, color: INK, fontSize: 20, lineHeight: 26, fontWeight: '700', paddingLeft: 4 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000066', borderWidth: 1, borderColor: '#FFFFFF33' },
  button: { borderRadius: 20, borderCurve: 'continuous', paddingBottom: 5, boxShadow: '0 6px 14px rgba(0,0,0,0.4)' },
  cap: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden', flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  gloss: { position: 'absolute', top: 2, left: 10, right: 10, height: 2, borderRadius: 1, backgroundColor: '#FFFFFF', opacity: 0.5 },
  row: { flexDirection: 'row', gap: 12 },
  title: { color: INK, fontWeight: '700', textAlign: 'center' },
  plate: { borderRadius: 22, borderCurve: 'continuous', backgroundColor: '#0000008C', borderWidth: 1, borderColor: '#FFFFFF2E', paddingHorizontal: 14, paddingVertical: 12 },
  players: { flexDirection: 'row', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 8 },
  player: { flex: 1, maxWidth: 76, alignItems: 'center', gap: 3 },
  halo: { borderWidth: 3, borderRadius: 27, padding: 2 },
  count: { position: 'absolute', right: -5, top: -4, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, backgroundColor: '#FFD45C', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.5)' },
  score: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  scoreLine: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#FFFFFF40' },
  stamp: { alignSelf: 'center', borderWidth: 4, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 4 },
  help: { backgroundColor: '#000000E8', paddingHorizontal: 24 },
  step: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
