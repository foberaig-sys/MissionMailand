import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, Path } from 'react-native-svg';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { haptic } from '../ui/haptics';
import { type } from '../ui/theme';
import { FACTS } from './content';
import { FONT } from './fonts';
import { Glow } from './icons';
import { answerKey, bluffPoints, deckOf, shuffle } from './logic';
import { sound } from './sound';
import { Again, Enter, GameButton, Pass, Players, Stage, Stamp, useHideOnLeave, type PlayProps } from './ui';

const draw = deckOf(FACTS);
/** Verfasser einer Antwort, null = die echte. */
type Author = number | null;

/** Bluff: falsche Antworten erfinden, die echte finden. */
export function Bluff({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const deal = () => ({
    fact: draw(theme).item,
    lies: {} as Record<number, string>,
    order: shuffle<Author>([null, ...players]),
    votes: {} as Record<number, Author>,
  });
  const [s, set] = useState(deal);
  const [scores, setScores] = useState<Record<number, number>>(() => Object.fromEntries(players.map((p) => [p, 0])));
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [choice, setChoice] = useState<Author>();
  useHideOnLeave(() => setOpen(false));
  const textOf = (author: Author) => (author === null ? s.fact.answer : s.lies[author]);

  const writer = players.find((p) => s.lies[p] === undefined);
  const voter = players.find((p) => s.votes[p] === undefined);

  if (writer !== undefined) {
    if (!open) return <Pass game={game} player={writer} players={players} text="Erfinde heimlich eine Antwort, die echt klingt." onReady={() => setOpen(true)} />;
    const submit = () => {
      const key = answerKey(text);
      if ([s.fact.answer, ...Object.values(s.lies)].some((other) => answerKey(other) === key)) {
        haptic.error();
        sound.play('wrong');
        setProblem('Diese Antwort gibt es schon. Erfinde eine andere.');
        return;
      }
      sound.play('card');
      set({ ...s, lies: { ...s.lies, [writer]: text.trim() } });
      setText('');
      setProblem('');
      setOpen(false);
    };
    return (
      <Stage scroll game={game} hud={<Players players={players} active={writer} values={scores} />} footer={<GameButton game={game} label="Abgeben" disabled={!answerKey(text)} onPress={submit} />}>
        <Question text={s.fact.question} />
        <View style={styles.slip}>
          <Text style={styles.small}>DEINE ERFUNDENE ANTWORT</Text>
          <TextInput
            accessibilityLabel="Deine erfundene Antwort"
            autoComplete="off"
            autoCorrect={false}
            maxLength={60}
            onChangeText={(value) => {
              setText(value);
              setProblem('');
            }}
            placeholder="Hier schreiben"
            placeholderTextColor="#7C6A57"
            returnKeyType="done"
            style={styles.input}
            value={text}
          />
          {problem ? <Text accessibilityLiveRegion="polite" style={[type.subhead, { color: '#A8101A', fontWeight: '600' }]}>{problem}</Text> : null}
        </View>
      </Stage>
    );
  }

  if (voter !== undefined) {
    if (!open) return <Pass game={game} player={voter} players={players} text="Such heimlich die echte Antwort." onReady={() => setOpen(true)} />;
    return (
      <Stage
        scroll
        game={game}
        hud={<Players players={players} active={voter} values={scores} />}
        footer={
          <GameButton
            game={game}
            label="Das ist die echte"
            disabled={choice === undefined}
            onPress={() => {
              const votes = { ...s.votes, [voter]: choice! };
              set({ ...s, votes });
              setChoice(undefined);
              setOpen(false);
              if (Object.keys(votes).length < players.length) return;
              const won = bluffPoints(players, votes);
              setScores((all) => Object.fromEntries(players.map((p) => [p, all[p] + won[p]])));
              sound.play('win');
              haptic.success();
            }}
          />
        }>
        <Question text={s.fact.question} small />
        <View style={{ gap: 9 }}>
          {s.order.map((author, i) => {
            const own = author === voter;
            const selected = choice !== undefined && choice === author;
            return (
              <Pressable
                key={`${author}`}
                accessibilityRole="button"
                accessibilityLabel={textOf(author)}
                accessibilityState={{ selected, disabled: own }}
                disabled={own}
                onPress={() => {
                  haptic.select();
                  setChoice(author);
                }}
                style={({ pressed }) => [styles.answer, selected && styles.chosen, own && { opacity: 0.55 }, pressed && { transform: [{ scale: 0.98 }] }]}>
                <Medal letter={'ABCDEFG'[i]} />
                <Text style={styles.answerText}>{textOf(author)}</Text>
                {own && <Text style={styles.small}>DEINE</Text>}
              </Pressable>
            );
          })}
        </View>
      </Stage>
    );
  }

  const fans = (author: Author) => players.filter((p) => s.votes[p] === author).map((p) => playerName(state, p));
  return (
    <Stage scroll game={game} hud={<Players players={players} values={scores} />} footer={<Again game={game} theme={theme} setTheme={setTheme} label="Nächste Frage" onPress={() => set(deal())} />}>
      <Question text={s.fact.question} small answer={s.fact.answer} note={fans(null).length ? `Gefunden von ${fans(null).join(', ')}` : 'Niemand hat sie gefunden.'} />
      <View style={{ gap: 9 }}>
        {players.map((p, i) => (
          <Enter key={p} delay={500 + i * 90} style={styles.answer}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.answerText}>{s.lies[p]}</Text>
              <Text style={[type.footnote, { color: '#5D4C3B' }]}>{`Von ${playerName(state, p)}${fans(p).length ? ` · hereingefallen: ${fans(p).join(', ')}` : ''}`}</Text>
            </View>
            {fans(p).length > 0 && <Text style={styles.plus}>{`+${fans(p).length}`}</Text>}
          </Enter>
        ))}
      </View>
    </Stage>
  );
}

/** Quizkarte mit Goldrand. */
function Question({ text, small, answer, note }: { text: string; small?: boolean; answer?: string; note?: string }) {
  return (
    <Enter style={styles.card}>
      <View style={[styles.frame, small && { paddingVertical: 14 }]}>
        <Text style={styles.ornament}>❖</Text>
        <Text style={[styles.question, small && { fontSize: 20, lineHeight: 26 }]}>{text}</Text>
        {answer && (
          <>
            <Text adjustsFontSizeToFit numberOfLines={2} style={styles.truth}>{answer}</Text>
            <Stamp size={18} tilt={-5} color="#1E7A46">DIE WAHRHEIT</Stamp>
            <Text style={[type.subhead, { color: '#5D4C3B', textAlign: 'center' }]}>{note}</Text>
          </>
        )}
      </View>
    </Enter>
  );
}

/** Goldene Plakette mit Buchstabe. */
function Medal({ letter }: { letter: string }) {
  return (
    <View style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 38 38">
        <Defs>
          <Glow id="medal" cx={0.35} cy={0.28} r={0.9} list={[[0, '#FFF6CF'], [0.5, '#F0BE45'], [1, '#9A5F0C']]} />
        </Defs>
        <Circle cx={19} cy={19} r={18} fill="url(#medal)" />
        <Circle cx={19} cy={19} r={14.5} fill="none" stroke="#7A4A08" strokeOpacity={0.6} />
        <Path d="M8 13q4-7 12-8" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.8} />
      </Svg>
      <Text allowFontScaling={false} style={{ fontFamily: FONT.didot, fontWeight: '700', fontSize: 19, color: '#3A2100' }}>{letter}</Text>
    </View>
  );
}

const IVORY = '#FFF8E6';
const styles = StyleSheet.create({
  card: { backgroundColor: IVORY, borderRadius: 18, borderCurve: 'continuous', padding: 8, boxShadow: '0 12px 26px rgba(0,0,0,0.5)' },
  frame: { borderWidth: 2, borderColor: '#C8962F', borderRadius: 12, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 22, alignItems: 'center', gap: 8 },
  ornament: { color: '#C8962F', fontSize: 20, lineHeight: 24 },
  question: { fontFamily: FONT.didot, fontWeight: '700', fontSize: 27, lineHeight: 35, color: '#2A1320', textAlign: 'center' },
  truth: { fontFamily: FONT.didot, fontWeight: '700', fontSize: 34, lineHeight: 42, color: '#A3123F', textAlign: 'center' },
  slip: { backgroundColor: IVORY, borderRadius: 14, borderCurve: 'continuous', padding: 16, gap: 6, boxShadow: '0 8px 18px rgba(0,0,0,0.45)' },
  small: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1.2, color: '#6E5638' },
  input: { minHeight: 48, fontSize: 21, fontWeight: '600', color: '#2A1320', borderBottomWidth: 2, borderColor: '#C8962F' },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 14, borderCurve: 'continuous', backgroundColor: IVORY, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 3, borderColor: IVORY, boxShadow: '0 4px 10px rgba(0,0,0,0.35)' },
  chosen: { borderColor: '#F0B52E', backgroundColor: '#FFE9AE' },
  answerText: { flex: 1, fontSize: 18, lineHeight: 23, fontWeight: '600', color: '#2A1320' },
  plus: { fontFamily: FONT.didot, fontWeight: '700', fontSize: 24, color: '#A3123F', paddingRight: 6 },
});
