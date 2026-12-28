import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, TextInput, View } from 'react-native';

import { choicesFor, originText, sameWordKey, turnOf, WORD_LENGTH } from '../game/ballot';
import { DAYS } from '../game/content';
import { isOpen, playerName, PLAYER_COUNT } from '../game/game';
import { partSteps, PLAN } from '../game/plan';
import { useGame } from '../store';
import { useNow } from '../ui/clock';
import { Button, Card, dismiss, Footnote, Row, Sheet, TextButton } from '../ui/components';
import { confirm } from '../ui/confirm';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

/** Auslosung des verbotenen Worts. Das Handy geht reihum, dazwischen ist nie ein Wort zu sehen. */
export default function WordScreen() {
  const { state, submitWord, castVote, restartBallot } = useGame();
  const theme = useTheme();
  const now = useNow();
  const params = useLocalSearchParams<{ day: string }>();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(params.day) || 0));
  const [ready, setReady] = useState(false);
  const hide = useCallback(() => setReady(false), []);

  // Beim Verlassen der App verdecken, damit kein Wort im App-Umschalter steht.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => status === 'background' && hide());
    return () => sub.remove();
  }, [hide]);
  useEffect(hide, [state.phase, hide]);

  const text = (value: string) => <Text style={[type.body, styles.text, { color: theme.secondary }]}>{value}</Text>;
  const title = (value: string) => (
    <Text accessibilityRole="header" style={[type.title2, styles.text, { color: theme.text }]}>
      {value}
    </Text>
  );

  if (!PLAN[day].includes('word') || !isOpen(state, day, now)) {
    return (
      <Sheet title="Verbotenes Wort">
        <View style={styles.center}>
          {title('Noch gesperrt')}
          {text(`Die Auslosung öffnet am ${DAYS[day].label} um Mitternacht.`)}
        </View>
      </Sheet>
    );
  }

  const chosen = state.words[day];
  const result = state.done[partSteps(day, 'word', 'start')[0].id];
  if (result && !result.skipped && chosen) {
    return (
      <Sheet title={`Verbotenes Wort · ${DAYS[day].label}`} footer={<Button label="Fertig" onPress={dismiss} />} close="Schließen">
        <View accessible accessibilityLiveRegion="polite" style={[styles.result, { backgroundColor: theme.sun }]}>
          <Symbol name="exclamationmark.bubble.fill" size={44} color={theme.onSun} />
          <Text style={[type.headline, { color: theme.onSun }]}>Heute verboten</Text>
          <Text adjustsFontSizeToFit numberOfLines={2} style={[type.largeTitle, styles.text, { color: theme.onSun }]}>
            {chosen.word}
          </Text>
          {chosen.origin && <Text style={[type.subhead, styles.text, { color: theme.onSun }]}>{originText(chosen.origin)}</Text>}
        </View>
        <Footnote>Ab jetzt zählt jeder Verstoß. Tragt ihn unter „Verbotenes Wort“ ein.</Footnote>
      </Sheet>
    );
  }

  const { round, player } = turnOf(state, day);
  const name = playerName(state, player);
  const writing = round === 'write';
  const started = state.ballots[day] !== undefined;
  const next = () => {
    haptic.success();
    hide();
  };

  return (
    <Sheet
      title={`${writing ? 'Wort schreiben' : 'Abstimmen'} · ${player + 1} von ${PLAYER_COUNT}`}
      close="Schließen"
      footer={ready ? undefined : <Button label={`Ich bin ${name}`} onPress={() => setReady(true)} />}>
      {ready ? (
        writing ? (
          <Write
            onSubmit={(word) => {
              submitWord(day, player, word);
              next();
            }}
          />
        ) : (
          <Vote
            choices={choicesFor(state, day, player)}
            onSubmit={(choice) => {
              castVote(day, player, choice);
              next();
            }}
          />
        )
      ) : (
        <View style={styles.center}>
          {/* key: Die Figur springt bei jeder Person neu ins Bild. */}
          <Figure key={`${round}${player}`} player={player} />
          {title(`Gebt das Handy an ${name}`)}
          {text(
            writing
              ? 'Schreib heimlich ein Wort auf, das heute verboten sein soll.'
              : player === 0
                ? 'Kein Wort war doppelt. Jetzt stimmt jeder heimlich für ein fremdes Wort ab.'
                : 'Stimm heimlich für ein fremdes Wort ab.',
          )}
          {started && (
            <TextButton
              label="Neu beginnen"
              onPress={() =>
                confirm('Auslosung neu beginnen?', 'Alle Wörter und Stimmen werden gelöscht.', 'Neu beginnen', () => restartBallot(day))
              }
            />
          )}
        </View>
      )}
    </Sheet>
  );
}

function Write({ onSubmit }: { onSubmit: (word: string) => void }) {
  const theme = useTheme();
  const [word, setWord] = useState('');
  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={[type.title2, styles.text, { color: theme.text }]}>
        Welches Wort soll verboten sein?
      </Text>
      <TextInput
        accessibilityLabel="Dein Wort"
        autoComplete="off"
        autoCorrect={false}
        autoFocus
        maxLength={WORD_LENGTH}
        onChangeText={setWord}
        placeholder="Dein Wort"
        placeholderTextColor={theme.secondary}
        returnKeyType="done"
        spellCheck={false}
        style={[type.title2, styles.input, { color: theme.text, backgroundColor: theme.card }]}
        value={word}
      />
      <Button label="Abgeben" disabled={!sameWordKey(word)} onPress={() => onSubmit(word)} />
      <Footnote>Niemand erfährt, welches Wort von dir ist. Schreibt jemand dasselbe, ist es sofort das verbotene Wort.</Footnote>
    </View>
  );
}

function Vote({ choices, onSubmit }: { choices: { word: string; id: number }[]; onSubmit: (choice: number) => void }) {
  const theme = useTheme();
  const [choice, setChoice] = useState<number>();
  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={[type.title2, styles.text, { color: theme.text }]}>
        Welches Wort soll es werden?
      </Text>
      <Card>
        {choices.map(({ word, id }) => (
          <Row
            key={id}
            title={word}
            selected={id === choice}
            trailing={id === choice && <Symbol name="checkmark" size={16} color={theme.thread} />}
            onPress={() => {
              haptic.select();
              setChoice(id);
            }}
          />
        ))}
      </Card>
      <Button label="Abstimmen" disabled={choice === undefined} onPress={() => onSubmit(choice!)} />
      <Footnote>Dein eigenes Wort fehlt in der Liste, weil du nicht dafür stimmen kannst.</Footnote>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingTop: 12 },
  text: { textAlign: 'center', maxWidth: 320, alignSelf: 'center' },
  form: { gap: 14, paddingTop: 20 },
  input: { minHeight: 60, borderRadius: 18, borderCurve: 'continuous', paddingHorizontal: 16, textAlign: 'center' },
  result: { alignItems: 'center', gap: 10, marginTop: 12, paddingHorizontal: 20, paddingVertical: 44, borderRadius: 28, borderCurve: 'continuous' },
});
