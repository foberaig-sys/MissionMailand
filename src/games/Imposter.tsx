import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Path, Rect } from 'react-native-svg';

import { playerName } from '../game/game';
import { themeInfo } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { haptic } from '../ui/haptics';
import { TERMS } from './content';
import { FONT } from './fonts';
import { Fade, GameIcon } from './icons';
import { deckOf } from './logic';
import { sound } from './sound';
import { Again, ButtonRow, Enter, fitWord, GameButton, native, Pass, Players, Stage, Stamp, Title, useHideOnLeave, type PlayProps } from './ui';

const draw = deckOf(TERMS);
const pick = (list: number[]) => list[Math.floor(Math.random() * list.length)];
type Phase = 'deal' | 'talk' | 'vote' | 'guess' | 'end';

/** Imposter: Einer kennt das Wort nicht und darf nicht auffliegen. */
export function Imposter({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const { width, height } = useWindowDimensions();
  const deal = () => ({ word: draw(theme), imposter: pick(players), first: pick(players), at: 0, phase: 'deal' as Phase, suspect: undefined as number | undefined, won: false });
  const [s, set] = useState(deal);
  const [shown, setShown] = useState(false);
  useHideOnLeave(() => setShown(false));
  const name = (p: number) => playerName(state, p);
  const topic = themeInfo(s.word.theme).title;
  const photo = Math.min(width * 0.52, height * 0.26);

  if (s.phase === 'deal') {
    const player = players[s.at];
    if (!shown) return <Pass game={game} player={player} players={players} text="Öffne deine Akte allein." onReady={() => setShown(true)} />;
    return (
      <Stage
        game={game}
        hud={<Players players={players} active={player} />}
        footer={
          <GameButton
            game={game}
            label="Akte schließen"
            onPress={() => {
              setShown(false);
              set(s.at + 1 < players.length ? { ...s, at: s.at + 1 } : { ...s, phase: 'talk' });
            }}
          />
        }>
        <Dossier key={player} player={player} topic={topic} word={player === s.imposter ? undefined : s.word.item} />
      </Stage>
    );
  }
  if (s.phase === 'talk') {
    const from = players.indexOf(s.first);
    return (
      <Stage game={game} hud={<Players players={[...players.slice(from), ...players.slice(0, from)]} active={s.first} />} footer={<GameButton game={game} label="Zur Abstimmung" onPress={() => set({ ...s, phase: 'vote' })} />}>
        <Title game={game} sub={`Thema: ${topic}`}>{`${name(s.first)} beginnt`}</Title>
        <Enter>
          <Mugshot player={s.first} size={photo} />
        </Enter>
        <Title game={game} size={20}>Sagt reihum je einen Hinweis, am besten zwei Runden lang.</Title>
      </Stage>
    );
  }
  if (s.phase === 'vote') {
    const caught = s.suspect === s.imposter;
    const card = Math.min((width - 40 - 24) / 3, height * 0.17);
    return (
      <Stage
        game={game}
        footer={
          <GameButton
            game={game}
            label="Auflösen"
            disabled={s.suspect === undefined}
            onPress={() => {
              sound.play(caught ? 'right' : 'wrong');
              (caught ? haptic.success : haptic.error)();
              set({ ...s, phase: caught ? 'guess' : 'end', won: !caught });
            }}
          />
        }>
        <Title game={game} sub="Zeigt auf drei gleichzeitig. Tippt die Person mit den meisten Stimmen an.">Wer ist der Imposter?</Title>
        <View style={styles.lineup}>
          {players.map((p, i) => (
            <Pressable
              key={p}
              accessibilityRole="button"
              accessibilityLabel={name(p)}
              accessibilityState={{ selected: s.suspect === p }}
              onPress={() => {
                haptic.select();
                set({ ...s, suspect: p });
              }}
              style={{ transform: [{ rotate: `${[-3, 2, -1.5, 2.5, -2, 1.5][i % 6]}deg` }] }}>
              <Mugshot player={p} size={card} marked={s.suspect === p} />
            </Pressable>
          ))}
        </View>
      </Stage>
    );
  }
  if (s.phase === 'guess') {
    return (
      <Stage
        game={game}
        footer={
          <ButtonRow>
            <GameButton game={game} tone="dark" label="Falsch geraten" onPress={() => set({ ...s, phase: 'end', won: false })} />
            <GameButton game={game} label="Wort erraten" onPress={() => set({ ...s, phase: 'end', won: true })} />
          </ButtonRow>
        }>
        <Title game={game}>{`${name(s.imposter)} ist der Imposter`}</Title>
        <Mugshot player={s.imposter} size={photo} stamp="ERWISCHT" />
        <Title game={game} size={20} sub="Sag laut, welches Wort es war. Die anderen entscheiden, ob es stimmt.">Eine letzte Chance</Title>
      </Stage>
    );
  }
  return (
    <Stage game={game} footer={<Again game={game} theme={theme} setTheme={setTheme} onPress={() => set(deal())} />}>
      <Title game={game} sub={`Imposter war ${name(s.imposter)}.`}>{s.won ? 'Der Imposter gewinnt' : 'Die Gruppe gewinnt'}</Title>
      <Mugshot player={s.imposter} size={photo} stamp={s.won ? 'ENTKOMMEN' : 'ÜBERFÜHRT'} />
      <Enter delay={300} style={styles.strip}>
        <Text style={styles.label}>DAS GEHEIME WORT</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.word}>{s.word.item}</Text>
      </Enter>
    </Stage>
  );
}

/** Aktenmappe, die aufklappt. Ohne Wort steckt darin die Nachricht an den Imposter. */
function Dossier({ player, topic, word }: { player: number; topic: string; word?: string }) {
  const { state } = useGame();
  const { width, height } = useWindowDimensions();
  const [open] = useState(() => new Animated.Value(0));
  const w = Math.min(width - 56, height * 0.42);
  const h = w * 1.18;
  useEffect(() => {
    const run = Animated.sequence([Animated.delay(450), Animated.timing(open, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.cubic), ...native })]);
    run.start();
    const timer = setTimeout(() => sound.play('card'), 500);
    return () => {
      run.stop();
      clearTimeout(timer);
    };
  }, [open]);
  return (
    <View style={{ width: w, height: h + 18 }}>
      <Folder width={w} height={h + 18} tab />
      <View style={[styles.paper, { position: 'absolute', left: 12, right: 12, top: 30, bottom: 12 }]}>
        <Text style={styles.label}>THEMA</Text>
        <Text style={styles.topic}>{topic}</Text>
        <View style={styles.rule} />
        {word ? (
          <>
            <Text style={styles.label}>DAS GEHEIME WORT</Text>
            <Text adjustsFontSizeToFit numberOfLines={2} style={[styles.word, fitWord(word, w - 60, 34, 0.66)]}>{word}</Text>
            <View style={styles.rule} />
            <Text style={styles.note}>Eine Person in der Runde kennt dieses Wort nicht.</Text>
          </>
        ) : (
          <>
            <GameIcon id="imposter" size={h * 0.32} />
            <Text adjustsFontSizeToFit numberOfLines={2} style={[styles.word, { fontSize: 27, lineHeight: 33, color: '#B5121B' }]}>Du bist der Imposter!</Text>
            <Text style={styles.note}>Lass dir nichts anmerken und finde das Wort heraus.</Text>
          </>
        )}
      </View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 18,
          width: w,
          height: h,
          transformOrigin: 'left center',
          opacity: open.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
          transform: [{ perspective: 1100 }, { rotateY: open.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-112deg'] }) }],
        }}>
        <Folder width={w} height={h} />
        <View style={styles.coverFace}>
          <View style={styles.coverLabel}>
            <Avatar player={player} size={44} />
            <View>
              <Text style={styles.label}>AKTE</Text>
              <Text style={[styles.topic, { textAlign: 'left' }]}>{playerName(state, player)}</Text>
            </View>
          </View>
          <View style={styles.secret}>
            <Text allowFontScaling={false} style={styles.secretText}>STRENG{'\n'}GEHEIM</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

function Folder({ width, height, tab }: { width: number; height: number; tab?: boolean }) {
  const top = tab ? 18 : 1;
  return (
    <Svg width={width} height={height} style={{ position: 'absolute' }}>
      <Defs>
        <Fade id={tab ? 'folder-back' : 'folder'} list={tab ? [[0, '#C99A52'], [1, '#A87A38']] : [[0, '#F0CB86'], [1, '#D2A254']]} />
      </Defs>
      {tab && <Path d={`M14 20V8q0-7 7-7h${width * 0.34}q6 0 9 5l8 14z`} fill="#C99A52" />}
      <Rect x={1} y={top} width={width - 2} height={height - top - 1} rx={10} fill={`url(#${tab ? 'folder-back' : 'folder'})`} stroke="#7A5318" strokeOpacity={0.6} strokeWidth={1.4} />
      {!tab && <Path d={`M12 8V${height - 8}`} stroke="#7A5318" strokeOpacity={0.35} strokeWidth={2} />}
    </Svg>
  );
}

/** Fahndungsfoto vor der Messlatte. */
function Mugshot({ player, size, marked, stamp }: { player: number; size: number; marked?: boolean; stamp?: string }) {
  const { state } = useGame();
  return (
    <View style={[styles.photo, { width: size, padding: size * 0.06, paddingBottom: size * 0.04 }]}>
      <View style={{ height: size * 0.82, alignItems: 'center', justifyContent: 'center', backgroundColor: '#C9CFD6', overflow: 'hidden' }}>
        {[0.14, 0.32, 0.5, 0.68, 0.86].map((y, i) => <View key={y} style={{ position: 'absolute', left: 0, right: 0, top: `${y * 100}%`, height: i % 2 ? 1 : 2, backgroundColor: '#6B7580', opacity: 0.55 }} />)}
        <Avatar player={player} size={size * 0.7} />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: FONT.typewriter, fontWeight: '700', fontSize: Math.max(14, size * 0.12), lineHeight: Math.max(20, size * 0.17), color: '#1A1A1D', textAlign: 'center', marginTop: size * 0.03 }}>
        {playerName(state, player)}
      </Text>
      {marked && (
        <Svg pointerEvents="none" style={{ position: 'absolute', left: -size * 0.08, top: -size * 0.1, transform: [{ rotate: '-6deg' }] }} width={size * 1.16} height={size * 1.16} viewBox="0 0 100 100">
          <Path d="M60 6C28 1 5 22 6 50c1 29 25 45 50 42 26-3 41-25 38-49C91 19 70 8 38 13" stroke="#D5131F" strokeWidth={5} strokeLinecap="round" fill="none" />
        </Svg>
      )}
      {stamp && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: 'center', left: -40, right: -40 }]}>
          <Stamp size={Math.min(34, size * 0.17)}>{stamp}</Stamp>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lineup: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, rowGap: 16 },
  photo: { backgroundColor: '#FBFAF6', borderRadius: 3, boxShadow: '0 8px 18px rgba(0,0,0,0.5)' },
  paper: { backgroundColor: '#FBF7EC', borderRadius: 4, paddingHorizontal: 16, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', gap: 6 },
  strip: { alignSelf: 'stretch', backgroundColor: '#FBF7EC', borderRadius: 6, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', boxShadow: '0 8px 18px rgba(0,0,0,0.5)' },
  label: { fontFamily: FONT.typewriter, fontSize: 12, lineHeight: 16, letterSpacing: 1.5, color: '#6A6252' },
  topic: { fontFamily: FONT.typewriter, fontWeight: '700', fontSize: 18, lineHeight: 24, color: '#1A1A1D', textAlign: 'center' },
  word: { fontFamily: FONT.typewriter, fontWeight: '700', fontSize: 34, lineHeight: 42, color: '#1A1A1D', textAlign: 'center' },
  note: { fontFamily: FONT.typewriter, fontSize: 14, lineHeight: 20, color: '#4B4538', textAlign: 'center' },
  rule: { alignSelf: 'stretch', height: 1, backgroundColor: '#1A1A1D33', marginVertical: 8 },
  coverFace: { flex: 1, padding: 26, justifyContent: 'space-between' },
  coverLabel: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#FBF7EC', borderRadius: 4, padding: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.35)' },
  secret: { alignSelf: 'center', borderWidth: 5, borderColor: '#B5121B', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 6, transform: [{ rotate: '-11deg' }], marginBottom: 40, opacity: 0.88 },
  secretText: { fontFamily: FONT.typewriter, fontWeight: '700', fontSize: 34, lineHeight: 40, letterSpacing: 3, color: '#B5121B', textAlign: 'center' },
});
