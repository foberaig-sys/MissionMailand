import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Path } from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { haptic } from '../ui/haptics';
import { type } from '../ui/theme';
import { CardBack, CardFace, SuitSign } from './cards';
import { FONT } from './fonts';
import { Fade, GameIcon } from './icons';
import { BUS_ROUNDS, fullDeck, guessRight, shuffle, sips, type Guess, type PlayingCard } from './logic';
import { sound } from './sound';
import { ButtonRow, Enter, GameButton, INK, native, Plate, Players, Scores, SOFT, Stage, Title, useRoom, type PlayProps, type Tone } from './ui';

/** Erst wenn die Karte offen liegt, steht das Ergebnis da. */
const FLIP_MS = 520;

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
  const { width } = useWindowDimensions();
  const room = useRoom(495);
  const [s, set] = useState(() => start(players));
  const [open, setOpen] = useState(false);
  const { drawn } = s;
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
    return (
      <Stage scroll game={game} footer={<GameButton game={game} label="Noch einmal" onPress={() => set(start(players))} />}>
        <DrivingBus drivers={drivers} />
        <Title game={game} sub="Die meisten Schlücke des Spiels.">{`${drivers.map((p) => playerName(state, p)).join(' und ')} ${drivers.length > 1 ? 'fahren' : 'fährt'} heute Bus!`}</Title>
        <Scores game={game} scores={s.drunk} unit={sips} />
      </Stage>
    );
  }

  const name = playerName(state, player);
  const hand = s.hands[player];
  const amount = round + 1;
  const { question, options } = BUS_ROUNDS[round];
  const left = amount - Object.values(s.given).reduce((a, b) => a + b, 0);
  const card = Math.min(width * 0.46, room / 1.4);

  const guess = (id: Guess) => {
    if (drawn) return;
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
      hud={
        <Plate style={{ gap: 12 }}>
          <View style={styles.head}>
            <Avatar player={player} size={46} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[type.title2, { color: INK }]}>{name}</Text>
              <Text style={[type.subhead, { color: SOFT }]}>Runde {amount} von 4</Text>
            </View>
            <Glasses count={amount} />
          </View>
          <View style={styles.slots}>
            {BUS_ROUNDS.map((_, i) => (
              <Slot key={i} card={hand[i]} now={i === hand.length} compared={!open && ((round === 1 && i === 0) || (round === 2 && i < 2))} width={(Math.min(width, 480) - 32 - 30 - 36) / 4} />
            ))}
          </View>
        </Plate>
      }
      footer={
        !drawn || !open ? (
          <View style={{ gap: 10, opacity: drawn ? 0.45 : 1 }}>
            {[options.slice(0, 2), options.slice(2)].filter((row) => row.length).map((row, i) => (
              <ButtonRow key={i}>
                {row.map(({ id, label, suit }) => (
                  <GameButton key={id} game={game} label={label} tone={toneOf(id)} icon={suit && <SuitSign suit={suit} size={22} color="#FFFFFF" />} onPress={() => guess(id)} />
                ))}
              </ButtonRow>
            ))}
          </View>
        ) : drawn.right ? (
          <>
            <Players players={players.filter((p) => p !== player)} values={s.given} onPress={(p) => left > 0 && set({ ...s, given: { ...s.given, [p]: (s.given[p] ?? 0) + 1 } })} />
            <ButtonRow>
              {left < amount && <GameButton game={game} tone="dark" label="Neu verteilen" onPress={() => set({ ...s, given: {} })} />}
              <GameButton game={game} label="Weiter" disabled={left > 0} onPress={next} />
            </ButtonRow>
          </>
        ) : (
          <GameButton game={game} label="Weiter" onPress={next} />
        )
      }>
      {drawn && open ? (
        <Enter key="result" from={-14}>
          <Title game={game} sub={!drawn.right ? `${name} trinkt ${sips(amount)}.` : left ? `Verteile noch ${sips(left)}.` : 'Alles verteilt. Prost!'}>{drawn.right ? 'Richtig!' : 'Falsch!'}</Title>
        </Enter>
      ) : (
        <Title game={game} sub={`Es geht um ${sips(amount)}.`}>{question}</Title>
      )}
      <Deck key={s.turn} width={card} card={drawn?.card} glow={open ? (drawn?.right ? '#5BE38E' : '#FF5A4F') : undefined} />
    </Stage>
  );
}

const toneOf = (id: Guess): Tone => (id === 'red' || id === 'hearts' || id === 'diamonds' ? 'red' : id === 'black' || id === 'spades' || id === 'clubs' ? 'dark' : 'main');

/** Kartenstapel. Die oberste Karte hebt sich und dreht sich um. */
function Deck({ width, card, glow }: { width: number; card?: PlayingCard; glow?: string }) {
  const [flip] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (card) Animated.timing(flip, { toValue: 1, duration: FLIP_MS, easing: Easing.inOut(Easing.cubic), ...native }).start();
  }, [card, flip]);
  const side = (from: number) => ({
    backfaceVisibility: 'hidden' as const,
    transform: [
      { perspective: 900 },
      { translateY: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -26, 0] }) },
      { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${from + 180}deg`] }) },
      { scale: flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.12, 1.04] }) },
    ],
  });
  return (
    <View style={{ width, height: width * 1.4 }}>
      {[3, 2, 1].map((i) => <CardBack key={i} width={width} style={[styles.card, { position: 'absolute', left: i * 2.5, top: i * 3 }]} />)}
      <Animated.View style={[StyleSheet.absoluteFill, side(0)]}>
        <CardBack width={width} style={styles.card} />
      </Animated.View>
      {card && (
        <Animated.View style={[StyleSheet.absoluteFill, side(180)]}>
          <CardFace card={card} width={width} style={[styles.card, glow ? { boxShadow: `0 0 34px 6px ${glow}` } : null]} />
        </Animated.View>
      )}
    </View>
  );
}

/** Platz für eine gesammelte Karte. Golden umrandet sind die Karten, um die es gerade geht. */
function Slot({ card, width, now, compared }: { card?: PlayingCard; width: number; now: boolean; compared: boolean }) {
  // Ab etwa 100 Punkten Breite zeigt die Karte lauter kleine Zeichen. Hier soll sie auf einen Blick lesbar sein.
  const size = Math.min(width, 66);
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      {card ? (
        <Enter from={18} style={[styles.slotCard, compared && styles.compared]}>
          <CardFace card={card} width={size} />
        </Enter>
      ) : (
        <View style={[styles.empty, { width: size, height: size * 1.4 }, now && { borderColor: '#FFD45C', borderStyle: 'solid', backgroundColor: '#FFD45C22' }]}>
          <Text allowFontScaling={false} style={{ color: now ? '#FFD45C' : '#FFFFFF66', fontFamily: FONT.serif, fontSize: 24, fontWeight: '700' }}>{now ? '?' : ''}</Text>
        </View>
      )}
    </View>
  );
}

/** Je Schluck ein volles Glas. */
function Glasses({ count }: { count: number }) {
  return (
    <View accessible accessibilityLabel={sips(count)} style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: count }, (_, i) => (
        <Svg key={i} width={24} height={32} viewBox="0 0 24 32">
          <Defs>
            <Fade id="drink" list={[[0, '#FFD977'], [1, '#E08A12']]} />
          </Defs>
          <Path d="M4.4 10h15.200l-1.3 17q-.2 1.6-1.8 1.600h-9q-1.6 0-1.8-1.600z" fill="url(#drink)" />
          <Path d="M2.5 2.500h19L19.4 28q-.2 2.3-2.5 2.300H7.100q-2.3 0-2.5-2.300z" fill="#FFFFFF" fillOpacity={0.14} stroke="#FFFFFF" strokeWidth={1.7} strokeLinejoin="round" />
          <Path d="M7 7l1 17" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.75} />
        </Svg>
      ))}
    </View>
  );
}

/** Der Bus rollt herein, am Steuer sitzt, wer verloren hat. */
function DrivingBus({ drivers }: { drivers: number[] }) {
  const { height } = useWindowDimensions();
  const [drive] = useState(() => new Animated.Value(0));
  const size = Math.min(height * 0.28, 240);
  useEffect(() => {
    sound.play('win');
    Animated.spring(drive, { toValue: 1, stiffness: 60, damping: 11, mass: 1, ...native }).start();
  }, [drive]);
  const face = size * (drivers.length > 1 ? 0.2 : 0.25);
  return (
    <Animated.View style={{ alignSelf: 'center', transform: [{ translateX: drive.interpolate({ inputRange: [0, 1], outputRange: [-420, 0] }) }, { rotate: drive.interpolate({ inputRange: [0, 0.7, 1], outputRange: ['-3deg', '2deg', '0deg'] }) }] }}>
      <GameIcon id="bus" size={size} />
      <View style={{ position: 'absolute', left: size * 0.23, width: size * 0.54, top: size * 0.335, height: size * 0.25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        {drivers.slice(0, 2).map((p) => <Avatar key={p} player={p} size={face} />)}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  slots: { flexDirection: 'row', gap: 12 },
  slotCard: { borderRadius: 8, padding: 3, margin: -3, borderWidth: 0, boxShadow: '0 3px 8px rgba(0,0,0,0.4)' },
  compared: { backgroundColor: '#FFD45C' },
  empty: { borderRadius: 7, borderWidth: 1.5, borderColor: '#FFFFFF40', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  card: { boxShadow: '0 8px 18px rgba(0,0,0,0.45)' },
});
