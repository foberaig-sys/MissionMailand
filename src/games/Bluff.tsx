import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Card, Footnote, Row, SectionTitle } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { FACTS } from './content';
import { answerKey, bluffPoints, deckOf, shuffle } from './logic';
import { Again, GameButton, GameSheet, Panel, Pass, Scores, useHideOnLeave, type PlayProps } from './ui';

const draw = deckOf(FACTS);
/** Verfasser einer Antwort, null = die echte. */
type Author = number | null;

/** Bluff: falsche Antworten erfinden, die echte finden. */
export function Bluff({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const colors = useTheme();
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
    if (!open) return <Pass game={game} player={writer} text="Erfinde heimlich eine Antwort, die echt klingt." onReady={() => setOpen(true)} />;
    const submit = () => {
      const key = answerKey(text);
      if ([s.fact.answer, ...Object.values(s.lies)].some((other) => answerKey(other) === key)) {
        haptic.error();
        setProblem('Diese Antwort gibt es schon. Erfinde eine andere.');
        return;
      }
      set({ ...s, lies: { ...s.lies, [writer]: text.trim() } });
      setText('');
      setProblem('');
      setOpen(false);
    };
    return (
      <GameSheet game={game} footer={<GameButton color={game.color} label="Abgeben" disabled={!answerKey(text)} onPress={submit} />}>
        <Panel color={game.color}>{s.fact.question}</Panel>
        <TextInput
          accessibilityLabel="Deine erfundene Antwort"
          autoComplete="off"
          autoCorrect={false}
          maxLength={60}
          onChangeText={(value) => {
            setText(value);
            setProblem('');
          }}
          placeholder="Deine erfundene Antwort"
          placeholderTextColor={colors.secondary}
          returnKeyType="done"
          style={[type.headline, styles.input, { color: colors.text, backgroundColor: colors.card }]}
          value={text}
        />
        {problem ? <Footnote alert>{problem}</Footnote> : null}
      </GameSheet>
    );
  }

  if (voter !== undefined) {
    if (!open) return <Pass game={game} player={voter} text="Such heimlich die echte Antwort." onReady={() => setOpen(true)} />;
    return (
      <GameSheet
        game={game}
        footer={
          <GameButton
            color={game.color}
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
              haptic.success();
            }}
          />
        }>
        <Panel color={game.color}>{s.fact.question}</Panel>
        <View style={{ gap: 10 }}>
          {s.order.map((author) => {
            const own = author === voter;
            const selected = choice !== undefined && choice === author;
            return (
              <Pressable
                key={`${author}`}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: own }}
                disabled={own}
                onPress={() => {
                  haptic.select();
                  setChoice(author);
                }}
                style={[styles.answer, { backgroundColor: selected ? game.color : colors.card }, own && { opacity: 0.45 }]}>
                <Text style={[type.headline, { flex: 1, color: selected ? '#FFFFFF' : colors.text }]}>{textOf(author)}</Text>
                {own && <Text style={[type.footnote, { color: colors.secondary }]}>Deine</Text>}
              </Pressable>
            );
          })}
        </View>
      </GameSheet>
    );
  }

  const fans = (author: Author) => players.filter((p) => s.votes[p] === author).map((p) => playerName(state, p));
  return (
    <GameSheet game={game} footer={<Again game={game} theme={theme} setTheme={setTheme} label="Nächste Frage" onPress={() => set(deal())} />}>
      <Panel color={game.color} small={s.fact.question} note={fans(null).length ? `Gefunden von ${fans(null).join(', ')}` : 'Niemand hat sie gefunden.'}>{s.fact.answer}</Panel>
      <Card>
        {players.map((p) => (
          <Row key={p} title={s.lies[p]} subtitle={`Von ${playerName(state, p)}${fans(p).length ? ` · hereingefallen: ${fans(p).join(', ')}` : ''}`} trailing={fans(p).length > 0 && <Symbol name="eyes" size={18} color={colors.accent} />} />
        ))}
      </Card>
      <SectionTitle>Stand</SectionTitle>
      <Scores scores={scores} unit={(n) => `${n}`} />
    </GameSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 60, borderRadius: 18, borderCurve: 'continuous', paddingHorizontal: 16, textAlign: 'center' },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderRadius: 18, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 12 },
});
