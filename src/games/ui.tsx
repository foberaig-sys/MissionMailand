import { useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playerName } from '../game/game';
import type { ThemeId } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Card, dismiss, Row, Sheet } from '../ui/components';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { ThemeStrip } from '../ui/ThemePicker';
import type { GameInfo } from './logic';

/** Was jedes Spiel nach dem Start bekommt. */
export type PlayProps = { game: GameInfo; players: number[]; theme: ThemeId; setTheme: (theme: ThemeId) => void };

export function GameButton({ label, color, onPress, disabled, big }: { label: string; color: string; onPress: () => void; disabled?: boolean; big?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, big && { minHeight: 64 }, { backgroundColor: color }, disabled && { opacity: 0.4 }, pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] }]}>
      <Text style={[type.headline, { color: '#FFFFFF', textAlign: 'center' }]}>{label}</Text>
    </Pressable>
  );
}

export function GameSheet({ game, footer, children }: PropsWithChildren<{ game: GameInfo; footer?: ReactNode }>) {
  return (
    <Sheet title={game.title} close="Beenden" fullScreen footer={footer}>
      {children}
    </Sheet>
  );
}

export function Big({ children, sub }: { children: string; sub?: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6, paddingVertical: 8 }}>
      <Text accessibilityRole="header" style={[type.title, { color: theme.text, textAlign: 'center' }]}>
        {children}
      </Text>
      {sub && <Text style={[type.body, { color: theme.secondary, textAlign: 'center' }]}>{sub}</Text>}
    </View>
  );
}

/** Farbige Fläche für das Wichtigste einer Runde. */
export function Panel({ color, small, children, note }: { color: string; small?: string; children: string; note?: string }) {
  return (
    <View accessible style={[styles.panel, { backgroundColor: color }]}>
      {small && <Text style={[type.subhead, styles.panelText, { fontWeight: '600' }]}>{small}</Text>}
      <Text adjustsFontSizeToFit numberOfLines={5} style={[type.largeTitle, styles.panelText]}>
        {children}
      </Text>
      {note && <Text style={[type.body, styles.panelText]}>{note}</Text>}
    </View>
  );
}

/** Zwischenseite: Das Handy wechselt, bevor etwas Geheimes erscheint. */
export function Pass({ game, player, text, onReady }: { game: GameInfo; player: number; text: string; onReady: () => void }) {
  const { state } = useGame();
  const name = playerName(state, player);
  return (
    <GameSheet game={game} footer={<GameButton color={game.color} label={`Ich bin ${name}`} onPress={onReady} />}>
      {/* key: Die Figur springt bei jeder Person neu ins Bild. */}
      <View style={{ alignItems: 'center' }}>
        <Figure key={player} player={player} />
      </View>
      <Big sub={text}>{`Gebt das Handy an ${name}`}</Big>
    </GameSheet>
  );
}

/** Unten nach einer Runde: Thema wechseln und weiterspielen. */
export function Again({ game, theme, setTheme, label = 'Nächste Runde', disabled, onPress }: Pick<PlayProps, 'game' | 'theme' | 'setTheme'> & { label?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <>
      <ThemeStrip value={theme} onChange={setTheme} />
      <GameButton color={game.color} label={label} disabled={disabled} onPress={onPress} />
    </>
  );
}

/** Rangliste einer Spielrunde. */
export function Scores({ scores, unit }: { scores: Record<number, number>; unit: (n: number) => string }) {
  const { state } = useGame();
  return (
    <Card inset={64}>
      {Object.entries(scores)
        .map(([player, points]) => ({ player: Number(player), points }))
        .sort((a, b) => b.points - a.points || a.player - b.player)
        .map(({ player, points }) => (
          <Row key={player} title={playerName(state, player)} leading={<Avatar player={player} size={36} />} trailing={<Value>{unit(points)}</Value>} />
        ))}
    </Card>
  );
}

function Value({ children }: { children: string }) {
  const theme = useTheme();
  return <Text style={[type.headline, { color: theme.text }]}>{children}</Text>;
}

/** Ganzer Bildschirm in der Farbe des Spiels, mit „Beenden“ oben rechts. */
export function Stage({ color, children }: PropsWithChildren<{ color: string }>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color }}>
      {children}
      <Pressable accessibilityRole="button" accessibilityLabel="Beenden" hitSlop={8} onPress={dismiss} style={({ pressed }) => [styles.close, { top: insets.top + 8 }, pressed && { opacity: 0.6 }]}>
        <Symbol name="xmark" size={18} color="#FFFFFF" />
      </Pressable>
    </View>
  );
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

/** Avatare mit Zähler, etwa zum Verteilen von Schlücken. */
export function CountPicker({ players, counts, onPress }: { players: number[]; counts: Record<number, number>; onPress: (player: number) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  return (
    <View style={styles.picker}>
      {players.map((player) => (
        <Pressable
          key={player}
          accessibilityRole="button"
          accessibilityLabel={`${playerName(state, player)}, ${counts[player] ?? 0}`}
          onPress={() => {
            haptic.select();
            onPress(player);
          }}
          style={({ pressed }) => [styles.pick, pressed && { transform: [{ scale: 0.94 }] }]}>
          <View>
            <Avatar player={player} size={60} />
            {(counts[player] ?? 0) > 0 && (
              <View style={[styles.badge, { backgroundColor: theme.accent, borderColor: theme.background }]}>
                <Text allowFontScaling={false} style={[type.subhead, { fontWeight: '700', color: theme.onAccent }]}>{counts[player]}</Text>
              </View>
            )}
          </View>
          <Text numberOfLines={1} style={[type.footnote, { color: theme.text }]}>{playerName(state, player)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderRadius: 26, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: 28, borderCurve: 'continuous', paddingHorizontal: 22, paddingVertical: 36, gap: 10, marginVertical: 12 },
  panelText: { color: '#FFFFFF', textAlign: 'center' },
  close: { position: 'absolute', right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: '#00000040', alignItems: 'center', justifyContent: 'center' },
  picker: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 14 },
  pick: { width: '33.33%', alignItems: 'center', gap: 6 },
  badge: { position: 'absolute', right: -8, top: -6, minWidth: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
