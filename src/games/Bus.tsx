import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Button, Row } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';
import { BLACK, GameArt, WHITE } from './art';
import { CardBack, CardFace, RATIO, RED, SuitSign } from './cards';
import { BUS_ROUNDS, fullDeck, guessRight, shuffle, sips, type Guess, type PlayingCard } from './logic';
import { sound } from './sound';
import { ButtonRow, Enter, Flip, Label, Players, POP, Sheet, Stage, Title, usePaint, usePlayerPaint, type PlayProps } from './ui';

/** Erst wenn die Karte offen liegt, steht das Ergebnis da. */
const FLIP_MS = 420;

const start = (players: number[]) => ({
  deck: shuffle(fullDeck()),
  hands: Object.fromEntries(players.map((p) => [p, []])) as Record<number, PlayingCard[]>,
  drunk: Object.fromEntries(players.map((p) => [p, 0])) as Record<number, number>,
  /** Zählt alle Züge durch: erst Runde 1 für alle, dann Runde 2 … */
  turn: 0,
  drawn: undefined as { card: PlayingCard; right: boolean } | undefined,
  given: {} as Record<number, number>,
});

/** Busfahren: vier Karten sammeln, vor jedem Aufdecken tippen. */
export function Bus({ game, players, tieWins }: PlayProps & { tieWins: boolean }) {
  const { state } = useGame();
  const theme = useTheme();
  const paintOf = usePlayerPaint();
  const [s, set] = useState(() => start(players));
  const [open, setOpen] = useState(false);
  const { drawn } = s;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Richtet sich nach der höchsten Ablage, damit der Stapel beim Aufdecken nicht springt.
  const card = Math.max(90, Math.min(width * 0.54, (height - insets.top - insets.bottom - 490) / RATIO, 260));
  const round = Math.floor(s.turn / players.length);
  const player = players[s.turn % players.length];

  useEffect(() => {
    if (!drawn) return;
    sound.play('card');
    const timer = setTimeout(() => {
      setOpen(true);
      sound.play(drawn.right ? 'right' : 'wrong');
      (drawn.right ? haptic.success : haptic.error)();
    }, FLIP_MS);
    return () => clearTimeout(timer);
  }, [drawn]);

  if (round >= BUS_ROUNDS.length) {
    const most = Math.max(...Object.values(s.drunk));
    const drivers = players.filter((p) => s.drunk[p] === most);
    const ranking = [...players].sort((a, b) => s.drunk[b] - s.drunk[a] || a - b);
    return (
      <Stage scroll game={game} tray={<Button label="Noch einmal" onPress={() => set(start(players))} />}>
        <DrivingBus drivers={drivers} color={game.color} />
        <Title sub="Die meisten Schlücke des Spiels.">{`${drivers.map((p) => playerName(state, p)).join(' und ')} ${drivers.length > 1 ? 'fahren' : 'fährt'} heute Bus!`}</Title>
        <Sheet style={{ padding: 0, paddingVertical: 6, gap: 0 }}>
          {ranking.map((p) => (
            <Row key={p} title={playerName(state, p)} leading={<Avatar player={p} size={36} />} trailing={<Text style={[type.headline, { color: theme.text, fontVariant: ['tabular-nums'] }]}>{sips(s.drunk[p])}</Text>} />
          ))}
        </Sheet>
      </Stage>
    );
  }

  const name = playerName(state, player);
  const hand = s.hands[player];
  const amount = round + 1;
  const { question, options } = BUS_ROUNDS[round];
  const left = amount - Object.values(s.given).reduce((a, b) => a + b, 0);

  const guess = (id: Guess) => {
    if (drawn) return;
    haptic.select();
    const [next, ...deck] = s.deck;
    set({ ...s, deck, given: {}, drawn: { card: next, right: guessRight(id, next, hand, tieWins) } });
  };
  const next = () => {
    if (!drawn) return;
    const drunk = { ...s.drunk };
    if (drawn.right) for (const [p, n] of Object.entries(s.given)) drunk[Number(p)] += n;
    else drunk[player] += amount;
    setOpen(false);
    set({ ...s, drunk, turn: s.turn + 1, drawn: undefined, given: {}, hands: { ...s.hands, [player]: [...hand, drawn.card] } });
  };

  return (
    <Stage
      game={game}
      paint={paintOf(player)}
      hud={<Hand player={player} round={amount} cards={hand} compared={round === 1 ? 1 : round === 2 ? 2 : 0} />}
      tray={
        !drawn || !open ? (
          <View style={[styles.guesses, !!drawn && { opacity: 0.4 }]}>
            {options.map(({ id, label, suit }) => <Choice key={id} id={id} label={label} suit={suit} onPress={() => guess(id)} />)}
          </View>
        ) : drawn.right ? (
          <>
            <Label>{left ? `Verteile noch ${sips(left)}` : 'Alles verteilt. Prost!'}</Label>
            <Players players={players.filter((p) => p !== player)} values={s.given} onPress={(p) => left > 0 && set({ ...s, given: { ...s.given, [p]: (s.given[p] ?? 0) + 1 } })} />
            <ButtonRow>
              {left < amount && <Button style={{ flex: 1 }} kind="secondary" label="Neu verteilen" onPress={() => set({ ...s, given: {} })} />}
              <Button style={{ flex: 1 }} label="Weiter" disabled={left > 0} onPress={next} />
            </ButtonRow>
          </>
        ) : (
          <Button label="Weiter" onPress={next} />
        )
      }>
      <View style={{ minHeight: 122 }}>
        {drawn && open ? (
          <Enter key="result">
            <Title size={40} sub={drawn.right ? `${name} verteilt ${sips(amount)}.` : `${name} trinkt ${sips(amount)}.`}>{drawn.right ? 'Richtig!' : 'Falsch!'}</Title>
          </Enter>
        ) : (
          <Title size={40} sub={`Es geht um ${sips(amount)}.`}>{question}</Title>
        )}
      </View>
      <View style={{ alignItems: 'center' }}>
        <Deck key={s.turn} width={card} card={drawn?.card} />
      </View>
    </Stage>
  );
}

/** Tipp als große Taste. Farben und Zeichen sprechen für sich. */
function Choice({ id, label, suit, onPress }: { id: Guess; label: string; suit?: PlayingCard['suit']; onPress: () => void }) {
  const theme = useTheme();
  const red = id === 'red' || id === 'hearts' || id === 'diamonds';
  // Schwarz heißt hier immer Schwarz, auch im dunklen Modus. Dort hebt der Rand die Taste ab.
  const black = id === 'black' || id === 'spades' || id === 'clubs';
  const [back, ink] = red ? [RED, WHITE] : black ? [BLACK, WHITE] : [theme.accent, theme.onAccent];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, { backgroundColor: back, borderColor: black ? theme.outline : back }, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}>
      {suit && <SuitSign suit={suit} size={22} color={ink} />}
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[type.title2, { color: ink, flexShrink: 1 }]}>{label}</Text>
    </Pressable>
  );
}

/** Wer dran ist und welche Karten schon gesammelt sind. Umrandet sind die Karten, um die es gerade geht. */
function Hand({ player, round, cards, compared }: { player: number; round: number; cards: PlayingCard[]; compared: number }) {
  const { state } = useGame();
  const { on } = usePaint();
  return (
    <View style={styles.hand}>
      <Avatar player={player} size={44} ring />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[type.title2, { color: on }]}>{playerName(state, player)}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[type.subhead, { color: on }]}>Runde {round} von 4</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {BUS_ROUNDS.map((_, i) => (
          <View key={i} style={[styles.slot, { borderColor: i < compared ? on : 'transparent' }]}>
            {cards[i] ? <CardFace card={cards[i]} width={32} /> : <View style={[styles.empty, { backgroundColor: on, opacity: i === cards.length ? 0.45 : 0.18 }]} />}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Kartenstapel. Die oberste Karte dreht sich um. */
function Deck({ width, card }: { width: number; card?: PlayingCard }) {
  // Der Rand trennt die schwarzen Karten im Stapel voneinander.
  const edge = { borderWidth: 1, borderColor: '#FFFFFF40' };
  return (
    <View style={{ width, height: width * RATIO + 14 }}>
      {[2, 1].map((i) => <CardBack key={i} width={width} style={[edge, { position: 'absolute', top: i * 7, transform: [{ scaleX: 1 - i * 0.05 }] }]} />)}
      <Flip open={!!card} width={width} height={width * RATIO} back={<CardBack width={width} style={edge} />} front={card && <CardFace card={card} width={width} />} />
    </View>
  );
}

/** Der Bus rollt herein, am Steuer sitzt, wer verloren hat. */
function DrivingBus({ drivers, color }: { drivers: number[]; color: string }) {
  const drive = useSharedValue(0);
  const size = 200;
  useEffect(() => {
    sound.play('win');
    drive.set(withSpring(1, { ...POP, duration: 800 }));
  }, [drive]);
  const roll = useAnimatedStyle(() => ({ transform: [{ translateX: (drive.get() - 1) * 420 }] }));
  const face = size * (drivers.length > 1 ? 0.24 : 0.3);
  return (
    <Animated.View style={[{ width: size, height: size }, roll]}>
      <GameArt id="bus" color={color} size={size} />
      {/* Verdeckt die Karten im Fenster. */}
      <View style={[styles.window, { left: size * 0.235, width: size * 0.53, top: size * 0.27, height: size * 0.33 }]}>
        {drivers.slice(0, 2).map((p) => <Avatar key={p} player={p} size={face} />)}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  guesses: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { flexBasis: '45%', flexGrow: 1, minHeight: 64, borderRadius: 32, borderWidth: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  hand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  slot: { borderWidth: 2, borderRadius: 7, padding: 1.5 },
  empty: { width: 32, height: 32 * RATIO, borderRadius: 4 },
  window: { position: 'absolute', borderRadius: 14, backgroundColor: BLACK, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
});
