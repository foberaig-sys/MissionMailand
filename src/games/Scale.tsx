import { useRef, useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';
import { SCALES } from './content';
import { deckOf, scalePoints } from './logic';
import { Again, Big, GameButton, GameSheet, Panel, Pass, useHideOnLeave, type PlayProps } from './ui';

const draw = deckOf(SCALES);
/** Nicht ganz am Rand, damit alle Punktezonen sichtbar sind. */
const target = () => 8 + Math.round(Math.random() * 84);

/** Skala: Hinweis geben, Regler stellen, Punkt treffen. */
export function Scale({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const deal = (at: number, total: number) => ({ at, total, pair: draw(theme).item, target: target(), value: 50, phase: 'pass' as 'pass' | 'peek' | 'guess' | 'show' | 'end' });
  const [s, set] = useState(() => deal(0, 0));
  useHideOnLeave(() => set((x) => (x.phase === 'peek' ? { ...x, phase: 'pass' } : x)));
  const giver = players[s.at];
  const name = playerName(state, giver);
  const points = scalePoints(Math.abs(s.value - s.target));

  switch (s.phase) {
    case 'pass':
      return <Pass game={game} player={giver} text="Du siehst gleich den geheimen Punkt und gibst den Hinweis." onReady={() => set({ ...s, phase: 'peek' })} />;
    case 'peek':
      return (
        <GameSheet game={game} footer={<GameButton color={game.color} label="Verstecken" onPress={() => set({ ...s, phase: 'guess' })} />}>
          <Big sub="Nenn etwas, das genau beim markierten Punkt liegt. Keine Zahlen!">Denk dir einen Hinweis aus</Big>
          <Gauge color={game.color} pair={s.pair} target={s.target} />
        </GameSheet>
      );
    case 'guess':
      return (
        <GameSheet
          game={game}
          footer={
            <GameButton
              color={game.color}
              label="Auflösen"
              onPress={() => {
                (points > 0 ? haptic.success : haptic.error)();
                set({ ...s, phase: 'show', total: s.total + points });
              }}
            />
          }>
          <Big sub="Einigt euch und zieht den Regler dorthin.">{`${name} sagt den Hinweis`}</Big>
          <Gauge color={game.color} pair={s.pair} value={s.value} onChange={(value) => set((x) => ({ ...x, value }))} />
        </GameSheet>
      );
    case 'show': {
      const last = s.at + 1 >= players.length;
      return (
        <GameSheet
          game={game}
          footer={
            last ? (
              <GameButton color={game.color} label="Zum Ergebnis" onPress={() => set({ ...s, phase: 'end' })} />
            ) : (
              <Again game={game} theme={theme} setTheme={setTheme} onPress={() => set(deal(s.at + 1, s.total))} />
            )
          }>
          <Big sub={`Gemeinsam habt ihr ${s.total} von ${(s.at + 1) * 4} Punkten.`}>{points === 4 ? 'Volltreffer! 4 Punkte' : points ? `${points} ${points === 1 ? 'Punkt' : 'Punkte'}` : 'Knapp vorbei ist auch vorbei'}</Big>
          <Gauge color={game.color} pair={s.pair} target={s.target} value={s.value} />
        </GameSheet>
      );
    }
    default: {
      const share = s.total / (players.length * 4);
      return (
        <GameSheet game={game} footer={<Again game={game} theme={theme} setTheme={setTheme} label="Noch einmal" onPress={() => set(deal(0, 0))} />}>
          <Panel color={game.color} small="Euer Ergebnis" note={share >= 0.75 ? 'Ihr denkt wie eine Person.' : share >= 0.45 ? 'Ihr kennt euch ziemlich gut.' : 'Da ist noch Luft nach oben.'}>
            {`${s.total} von ${players.length * 4} Punkten`}
          </Panel>
        </GameSheet>
      );
    }
  }
}

/** Skala zwischen zwei Gegensätzen, mit Regler und auf Wunsch den Punktezonen. */
function Gauge({ color, pair, target, value, onChange }: { color: string; pair: readonly [string, string]; target?: number; value?: number; onChange?: (value: number) => void }) {
  const theme = useTheme();
  const bar = useRef<React.ComponentRef<typeof View>>(null);
  const box = useRef({ x: 0, width: 1 });
  const move = (e: GestureResponderEvent) => onChange?.(Math.max(0, Math.min(100, Math.round(((e.nativeEvent.pageX - box.current.x) / box.current.width) * 100))));
  const step = (by: number) => onChange?.(Math.max(0, Math.min(100, (value ?? 50) + by)));
  return (
    <View style={{ gap: 12, marginTop: 20 }}>
      <View
        ref={bar}
        onLayout={() => bar.current?.measureInWindow((x, _y, width) => (box.current = { x, width: width || 1 }))}
        accessible
        accessibilityRole={onChange ? 'adjustable' : undefined}
        accessibilityLabel={`Skala von ${pair[0]} bis ${pair[1]}`}
        accessibilityValue={value === undefined ? undefined : { min: 0, max: 100, now: value }}
        accessibilityActions={onChange ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 5 : -5)}
        onStartShouldSetResponder={() => !!onChange}
        onMoveShouldSetResponder={() => !!onChange}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          haptic.select();
          move(e);
        }}
        onResponderMove={move}
        style={[styles.bar, { backgroundColor: theme.fill }]}>
        <View style={styles.zones} pointerEvents="none">
          {target !== undefined &&
            [[26, '33'], [18, '66'], [10, 'AA'], [4, 'FF']].map(([half, alpha]) => (
              <View key={alpha} style={[styles.zone, { left: `${target - Number(half)}%`, width: `${Number(half) * 2}%`, backgroundColor: `${color}${alpha}` }]} />
            ))}
        </View>
        {value !== undefined && (
          <View pointerEvents="none" style={[styles.knob, { left: `${value}%`, backgroundColor: theme.accent, borderColor: theme.background }]} />
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 24 }}>
        {pair.map((label, i) => (
          <Text key={label} style={[type.headline, { flex: 1, color: theme.text, textAlign: i ? 'right' : 'left' }]}>{label}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 96, borderRadius: 24, borderCurve: 'continuous' },
  zones: { ...StyleSheet.absoluteFill, borderRadius: 24, borderCurve: 'continuous', overflow: 'hidden' },
  zone: { position: 'absolute', top: 0, bottom: 0 },
  knob: { position: 'absolute', top: -8, bottom: -8, width: 14, marginLeft: -7, borderRadius: 7, borderWidth: 2 },
});
