import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { TextButton } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { BUS_ROUNDS, fullDeck, guessRight, isRed, rankOf, shuffle, sips, SUITS, type Guess, type PlayingCard } from './logic';
import { Big, CountPicker, GameButton, GameSheet, Scores, type PlayProps } from './ui';

const start = (players: number[]) => ({
  deck: shuffle(fullDeck()),
  hands: Object.fromEntries(players.map((p) => [p, []])) as Record<number, PlayingCard[]>,
  drunk: Object.fromEntries(players.map((p) => [p, 0])) as Record<number, number>,
  /** Zählt alle Züge durch: erst Runde 1 für alle, dann Runde 2 … */
  turn: 0,
  right: undefined as boolean | undefined,
  given: {} as Record<number, number>,
});

/** Busfahren: vier Karten sammeln, vor jedem Aufdecken tippen. */
export function Bus({ game, players, tieWins }: PlayProps & { tieWins: boolean }) {
  const { state } = useGame();
  const theme = useTheme();
  const [s, set] = useState(() => start(players));
  const round = Math.floor(s.turn / players.length);

  if (round >= BUS_ROUNDS.length) {
    const most = Math.max(...Object.values(s.drunk));
    const drivers = players.filter((p) => s.drunk[p] === most).map((p) => playerName(state, p));
    return (
      <GameSheet game={game} footer={<GameButton color={game.color} label="Noch einmal" onPress={() => set(start(players))} />}>
        <Big sub="Die meisten Schlücke.">{`${drivers.join(' und ')} ${drivers.length > 1 ? 'fahren' : 'fährt'} heute Bus!`}</Big>
        <Scores scores={s.drunk} unit={sips} />
      </GameSheet>
    );
  }

  const player = players[s.turn % players.length];
  const name = playerName(state, player);
  const hand = s.hands[player];
  const amount = round + 1;
  const { question, options } = BUS_ROUNDS[round];
  const open = s.right !== undefined;
  const left = amount - Object.values(s.given).reduce((a, b) => a + b, 0);

  const guess = (id: Guess) => {
    const [card, ...deck] = s.deck;
    const right = guessRight(id, card, hand, tieWins);
    (right ? haptic.success : haptic.error)();
    set({ ...s, deck, right, given: {}, hands: { ...s.hands, [player]: [...hand, card] } });
  };
  const next = () => {
    const drunk = { ...s.drunk };
    if (s.right) for (const [p, n] of Object.entries(s.given)) drunk[Number(p)] += n;
    else drunk[player] += amount;
    set({ ...s, drunk, turn: s.turn + 1, right: undefined, given: {} });
  };

  return (
    <GameSheet game={game} footer={open ? <GameButton color={game.color} label="Weiter" disabled={s.right && left > 0} onPress={next} /> : undefined}>
      <View style={styles.head}>
        <Avatar player={player} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={[type.subhead, { color: theme.secondary }]}>Runde {amount} von 4 · {sips(amount)}</Text>
          <Text style={[type.title2, { color: theme.text }]}>{name}</Text>
        </View>
      </View>
      <View style={[styles.table, { backgroundColor: game.color }]}>
        {BUS_ROUNDS.map((_, i) => (hand[i] ? <Face key={`${player}/${i}`} card={hand[i]} /> : <Back key={`${player}/${i}`} next={i === hand.length} />))}
      </View>
      {!open ? (
        <>
          <Big>{question}</Big>
          <View style={styles.options}>
            {options.map(({ id, label }) => (
              <View key={id} style={{ width: '48.4%' }}>
                <GameButton big label={label} color={id === 'red' || id === 'hearts' || id === 'diamonds' ? RED : id === 'black' || id === 'spades' || id === 'clubs' ? '#2C2C2E' : game.color} onPress={() => guess(id)} />
              </View>
            ))}
          </View>
        </>
      ) : s.right ? (
        <>
          <Big sub={left ? `Noch ${sips(left)} zu verteilen. Tippt auf die Personen.` : 'Alles verteilt. Prost!'}>Richtig!</Big>
          <CountPicker players={players.filter((p) => p !== player)} counts={s.given} onPress={(p) => left > 0 && set({ ...s, given: { ...s.given, [p]: (s.given[p] ?? 0) + 1 } })} />
          {left < amount && (
            <View style={{ alignItems: 'center' }}>
              <TextButton label="Neu verteilen" onPress={() => set({ ...s, given: {} })} />
            </View>
          )}
        </>
      ) : (
        <Big sub={`${name} trinkt ${sips(amount)}.`}>Falsch!</Big>
      )}
    </GameSheet>
  );
}

const RED = '#C4261D';

/** Aufgedeckte Karte. Sie dreht sich beim Erscheinen um. */
function Face({ card }: { card: PlayingCard }) {
  const [flip] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(flip, { toValue: 1, stiffness: 160, damping: 16, mass: 1, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [flip]);
  const suit = SUITS.find((x) => x.id === card.suit)!;
  const color = isRed(card) ? RED : '#000000';
  return (
    <Animated.View accessible accessibilityLabel={`${suit.name} ${rankOf(card)}`} style={[styles.card, { backgroundColor: '#FFFFFF', transform: [{ scaleX: flip }] }]}>
      <Text allowFontScaling={false} style={[styles.rank, { color }]}>{rankOf(card)}</Text>
      <Text allowFontScaling={false} style={[styles.sign, { color }]}>{suit.sign}</Text>
    </Animated.View>
  );
}

function Back({ next }: { next: boolean }) {
  return (
    <View style={[styles.card, { backgroundColor: next ? '#FFFFFF38' : '#FFFFFF14', borderWidth: 2, borderColor: next ? '#FFFFFF' : 'transparent' }]}>
      {next && <Symbol name="questionmark" size={24} color="#FFFFFF" />}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  table: { flexDirection: 'row', gap: 8, padding: 14, borderRadius: 24, borderCurve: 'continuous', marginVertical: 8 },
  card: { flex: 1, aspectRatio: 0.7, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  rank: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  sign: { fontSize: 28, lineHeight: 34 },
  options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginTop: 8 },
});
