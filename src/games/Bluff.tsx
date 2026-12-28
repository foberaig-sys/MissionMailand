import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/components';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';
import { FACTS } from './content';
import { answerKey, bluffPoints, deckOf, shuffle } from './logic';
import { sound } from './sound';
import { Again, Enter, Pass, Players, Sheet, Stage, Title, useHideOnLeave, usePlayerPaint, type PlayProps } from './ui';

const draw = deckOf(FACTS);
/** Verfasser einer Antwort, null = die echte. */
type Author = number | null;

/** Bluff: falsche Antworten erfinden, die echte finden. */
export function Bluff({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const colors = useTheme();
  const paintOf = usePlayerPaint();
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
      if (!key) return;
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
      <Stage scroll game={game} paint={paintOf(writer)} tray={<Button label="Abgeben" disabled={!answerKey(text)} onPress={submit} />}>
        <Title size={30} lines={6}>{s.fact.question}</Title>
        <Sheet>
          <Text style={[type.subhead, { color: colors.secondary }]}>Deine erfundene Antwort</Text>
          <TextInput
            accessibilityLabel="Deine erfundene Antwort"
            autoComplete="off"
            autoCorrect={false}
            autoFocus
            maxLength={60}
            onChangeText={(value) => {
              setText(value);
              setProblem('');
            }}
            onSubmitEditing={submit}
            placeholder="Hier schreiben"
            placeholderTextColor={colors.secondary}
            returnKeyType="done"
            style={[styles.input, { color: colors.text }]}
            value={text}
          />
          {problem ? <Text accessibilityLiveRegion="polite" style={[type.subhead, { color: colors.thread, fontWeight: '600' }]}>{problem}</Text> : null}
        </Sheet>
      </Stage>
    );
  }

  if (voter !== undefined) {
    if (!open) return <Pass game={game} player={voter} text="Such heimlich die echte Antwort." onReady={() => setOpen(true)} />;
    return (
      <Stage
        scroll
        game={game}
        paint={paintOf(voter)}
        tray={
          <Button
            label={choice === undefined ? 'Antwort antippen' : 'Das ist die echte'}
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
        <Title size={24} lines={6}>{s.fact.question}</Title>
        <View style={{ gap: 8 }}>
          {s.order.map((author) => {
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
                style={({ pressed }) => [styles.answer, { backgroundColor: selected ? colors.accent : colors.card }, own && { opacity: 0.6 }, pressed && { transform: [{ scale: 0.98 }] }]}>
                <Text style={[type.headline, { flex: 1, color: selected ? colors.onAccent : colors.text }]}>{textOf(author)}</Text>
                {own && <Text style={[type.subhead, { color: colors.secondary }]}>Deine</Text>}
              </Pressable>
            );
          })}
        </View>
      </Stage>
    );
  }

  const fans = (author: Author) => players.filter((p) => s.votes[p] === author);
  const names = (list: number[]) => list.map((p) => playerName(state, p)).join(', ');
  return (
    <Stage scroll game={game} hud={<Players players={players} values={scores} />} tray={<Again theme={theme} setTheme={setTheme} label="Nächste Frage" onPress={() => set(deal())} />}>
      <Enter>
        <Text style={[type.headline, { color: '#FFFFFF', marginBottom: 6 }]}>{s.fact.question}</Text>
        <Title size={40} sub={fans(null).length ? `Gefunden von ${names(fans(null))}` : 'Niemand hat die Wahrheit gefunden.'}>{s.fact.answer}</Title>
      </Enter>
      <View style={{ gap: 8 }}>
        {players.map((p, i) => (
          <Enter key={p} delay={350 + i * 60} style={[styles.answer, { backgroundColor: colors.card }]}>
            <Avatar player={p} size={40} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[type.headline, { color: colors.text }]}>{s.lies[p]}</Text>
              <Text style={[type.footnote, { color: colors.secondary }]}>{fans(p).length ? `Hereingefallen: ${names(fans(p))}` : `Erfunden von ${playerName(state, p)}`}</Text>
            </View>
            {fans(p).length > 0 && <Text style={[type.number, { color: colors.text }]}>{`+${fans(p).length}`}</Text>}
          </Enter>
        ))}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 16, paddingVertical: 10 },
});
