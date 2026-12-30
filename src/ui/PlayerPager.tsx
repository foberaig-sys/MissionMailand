import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colorOf, playerName, PLAYER_COUNT } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { Figure } from './Figure';
import { haptic } from './haptics';
import { Symbol } from './Symbol';
import { type, useTheme } from './theme';

const PLAYERS = Array.from({ length: PLAYER_COUNT }, (_, i) => i);
/** Abstand zwischen zwei Karten beim Wischen. */
const GAP = 12;

/** Alle Personen groß nebeneinander, zum Wischen. Darunter kleine Bilder zum direkten Springen, mit Haken für `marked`. */
export function PlayerPager({ player, onChange, status, marked }: {
  player: number;
  onChange: (player: number) => void;
  /** Zeile unter dem Namen. */
  status: (player: number) => string;
  marked: (player: number) => boolean;
}) {
  const { state } = useGame();
  const theme = useTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  /** Seite, die gerade zu sehen ist. */
  const at = useRef(player);
  /** Ziel einer Fahrt, die nicht vom Finger kommt. Unterwegs zählt keine Seite als gewählt. */
  const target = useRef<number>(undefined);
  const page = box.width + GAP;
  // Bleibt gleich: Ein neuer Wert würde die Ansicht auf iOS mitten im Wischen versetzen.
  const [start] = useState(player);
  /** Breite, für die die Ansicht schon ausgerichtet ist. */
  const placed = useRef(0);

  const place = (to: number, animated: boolean) => {
    at.current = to;
    target.current = animated ? to : undefined;
    scroll.current?.scrollTo({ x: to * page, y: 0, animated });
  };
  useEffect(() => {
    if (box.width && at.current !== player) place(player, true);
  });

  return (
    <View style={styles.wrap}>
      <View
        style={styles.stage}
        onLayout={({ nativeEvent: { layout } }) => setBox((old) => (old.width === layout.width && old.height === layout.height ? old : { width: layout.width, height: layout.height }))}>
        {box.width > 0 && (
          <ScrollView
            // key: Ändert sich die Breite, beginnt die Ansicht wieder genau auf einer Seite.
            key={box.width}
            ref={scroll}
            testID="players"
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: start * page, y: 0 }}
            onContentSizeChange={() => {
              if (placed.current === box.width) return;
              placed.current = box.width;
              place(player, false);
            }}
            onScrollBeginDrag={() => (target.current = undefined)}
            scrollEventThrottle={16}
            onScroll={(e) => {
              const now = Math.max(0, Math.min(PLAYER_COUNT - 1, Math.round(e.nativeEvent.contentOffset.x / page)));
              if (target.current !== undefined) {
                if (now === target.current) target.current = undefined;
                return;
              }
              if (now === at.current) return;
              at.current = now;
              haptic.select();
              onChange(now);
            }}
            style={[StyleSheet.absoluteFill, { right: -GAP }]}>
            {PLAYERS.map((p) => {
              const { color, on } = colorOf(state, p);
              const shown = p === player;
              return (
                // Was gerade nicht zu sehen ist, soll auch VoiceOver nicht vorlesen.
                <View key={p} accessibilityElementsHidden={!shown} aria-hidden={!shown} style={[styles.page, { width: box.width, height: box.height, backgroundColor: color }]}>
                  <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[type.largeTitle, styles.name, { color: on }]}>
                    {playerName(state, p)}
                  </Text>
                  <Text numberOfLines={2} maxFontSizeMultiplier={1.3} style={[type.subhead, styles.status, { color: on }]}>
                    {status(p)}
                  </Text>
                  <View style={styles.figure}>
                    <Figure player={p} height={Math.max(120, box.height - TEXT)} waiting={!shown} />
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
      <View style={styles.strip}>
        {PLAYERS.map((p) => (
          <Pressable
            key={p}
            accessibilityRole="button"
            accessibilityLabel={`${playerName(state, p)}, ${status(p)}`}
            accessibilityState={{ selected: p === player }}
            onPress={() => {
              haptic.select();
              onChange(p);
            }}
            style={({ pressed }) => [styles.jump, pressed && { transform: [{ scale: 0.94 }] }]}>
            <View style={[styles.ring, { borderColor: p === player ? theme.accent : 'transparent' }]}>
              <Avatar player={p} size={34} />
            </View>
            {marked(p) && (
              <View style={[styles.mark, { backgroundColor: theme.accent, borderColor: theme.background }]}>
                <Symbol name="checkmark" size={8} color={theme.onAccent} />
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Platz für Name und Zeile darunter. */
const TEXT = 64;

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, gap: 6 },
  stage: { flexGrow: 1, minHeight: 170 },
  page: { marginRight: GAP, borderRadius: 28, borderCurve: 'continuous', paddingTop: 16, overflow: 'hidden' },
  name: { textAlign: 'center', paddingHorizontal: 16 },
  status: { fontWeight: '600', textAlign: 'center', paddingHorizontal: 16, marginTop: 2 },
  figure: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  strip: { flexDirection: 'row', justifyContent: 'center' },
  jump: { flex: 1, maxWidth: 56, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  ring: { borderWidth: 3, borderRadius: 22, padding: 2 },
  mark: { position: 'absolute', right: 2, bottom: 2, width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
