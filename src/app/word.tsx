import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { choicesFor, originText, sameWordKey, turnOf, WORD_LENGTH } from '../game/ballot';
import { DAYS, kindOf, slotKey, type Slot } from '../game/content';
import { isOpen, playerName, PLAYER_COUNT } from '../game/game';
import { challengeTitle, partSteps } from '../game/plan';
import { themeFor, wordsFor, type ThemeId } from '../game/themes';
import { useGame } from '../store';
import { useNow } from '../ui/clock';
import { Button, dismiss, Footnote, Sheet, TextButton } from '../ui/components';
import { confirm } from '../ui/confirm';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { ThemeStrip } from '../ui/ThemePicker';
import { type, useTheme } from '../ui/theme';

/** Auslosung des Tabuworts. Das Handy geht reihum, dazwischen ist nie ein Wort zu sehen. */
export default function WordScreen() {
  const { state, submitWord, castVote, restartBallot } = useGame();
  const theme = useTheme();
  const now = useNow();
  const params = useLocalSearchParams<{ day: string; slot?: Slot }>();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(params.day) || 0));
  const slot: Slot = params.slot && kindOf(params.slot) === 'word' ? params.slot : 'word';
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

  if (!state.plan[day].includes(slot) || !isOpen(state, day, now)) {
    return (
      <Sheet title="Tabu">
        <View style={styles.center}>
          {title('Noch gesperrt')}
          {text(`Die Auslosung öffnet am ${DAYS[day].label} um Mitternacht.`)}
        </View>
      </Sheet>
    );
  }

  const chosen = state.words[slotKey(day, slot)];
  const result = state.done[partSteps(day, slot, 'start')[0].id];
  if (result && !result.skipped && chosen) {
    return (
      <Sheet title={`${challengeTitle(state.plan, day, slot)} · ${DAYS[day].label}`} footer={<Button label="Fertig" onPress={dismiss} />} close="Schließen">
        <View accessible accessibilityLiveRegion="polite" style={[styles.result, { backgroundColor: theme.accent }]}>
          <Symbol name="exclamationmark.bubble.fill" size={44} color={theme.onAccent} />
          <Text style={[type.headline, { color: theme.onAccent }]}>Heute verboten</Text>
          <Text adjustsFontSizeToFit numberOfLines={2} style={[type.largeTitle, styles.text, { color: theme.onAccent }]}>
            {chosen.word}
          </Text>
          {chosen.origin && <Text style={[type.subhead, styles.text, { color: theme.onAccent }]}>{originText(chosen.origin)}</Text>}
        </View>
        <Footnote>Ab jetzt zählt jeder Verstoß. Tragt ihn unter „Tabu“ ein.</Footnote>
      </Sheet>
    );
  }

  const { round, player } = turnOf(state, day, slot);
  const name = playerName(state, player);
  const writing = round === 'write';
  const started = state.ballots[slotKey(day, slot)] !== undefined;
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
            player={player}
            day={day}
            onSubmit={(word) => {
              submitWord(day, slot, player, word);
              next();
            }}
          />
        ) : (
          <Vote
            choices={choicesFor(state, day, player, slot)}
            onSubmit={(choice) => {
              castVote(day, slot, player, choice);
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
                confirm('Auslosung neu beginnen?', 'Alle Wörter und Stimmen werden gelöscht.', 'Neu beginnen', () => restartBallot(day, slot))
              }
            />
          )}
        </View>
      )}
    </Sheet>
  );
}

function Write({ player, day, onSubmit }: { player: number; day: number; onSubmit: (word: string) => void }) {
  const theme = useTheme();
  const [word, setWord] = useState('');
  const { themes, seed } = useGame().state;
  const fixed = themeFor(themes, 'word');
  const [own, setOwn] = useState<ThemeId>('mix');
  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={[type.title2, styles.text, { color: theme.text }]}>
        Welches Wort soll verboten sein?
      </Text>
      <TextInput
        accessibilityLabel="Dein Wort"
        autoComplete="off"
        autoCorrect={false}
        maxLength={WORD_LENGTH}
        onChangeText={setWord}
        placeholder="Dein Wort"
        placeholderTextColor={theme.secondary}
        returnKeyType="done"
        spellCheck={false}
        style={[type.title2, styles.input, { color: theme.text, backgroundColor: theme.card }]}
        value={word}
      />
      <Text style={[type.subhead, styles.text, { color: theme.secondary }]}>Keine Idee? Drei Vorschläge nur für dich:</Text>
      {!fixed && <ThemeStrip value={own} onChange={setOwn} />}
      <View style={styles.ideas}>
        {wordsFor(fixed ?? own, player, day, seed).map((idea) => (
          <Pressable
            key={idea}
            accessibilityRole="button"
            accessibilityLabel={`Vorschlag: ${idea}`}
            onPress={() => {
              haptic.select();
              setWord(idea);
            }}
            style={({ pressed }) => [styles.idea, { backgroundColor: theme.card }, pressed && { opacity: 0.6 }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[type.headline, { color: theme.text }]}>{idea}</Text>
          </Pressable>
        ))}
      </View>
      <Button label="Abgeben" disabled={!sameWordKey(word)} onPress={() => onSubmit(word)} />
      <Footnote>Niemand erfährt, welches Wort von dir ist. Schreibt jemand dasselbe, ist es sofort das Tabuwort.</Footnote>
    </View>
  );
}

function Vote({ choices, onSubmit }: { choices: { word: string; id: number; own: boolean }[]; onSubmit: (choice: number) => void }) {
  const theme = useTheme();
  const [choice, setChoice] = useState<number>();
  return (
    <View style={styles.form}>
      <Text accessibilityRole="header" style={[type.title2, styles.text, { color: theme.text }]}>
        Welches Wort soll es werden?
      </Text>
      <View style={styles.cards}>
        {choices.map(({ word, id, own }) => {
          const selected = id === choice;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={own ? `${word}, dein Wort` : word}
              accessibilityState={{ selected, disabled: own }}
              disabled={own}
              onPress={() => {
                haptic.select();
                setChoice(id);
              }}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: selected ? theme.accent : theme.card, borderColor: selected ? theme.accent : 'transparent' },
                own && { opacity: 0.5 },
                pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <View style={[styles.cardHead, { borderBottomColor: selected ? theme.onAccent : theme.separator }]}>
                {own && <Text style={[type.caption, { color: theme.text }]}>Dein Wort</Text>}
                {selected && <Symbol name="checkmark" size={16} color={theme.onAccent} />}
              </View>
              <View style={styles.cardBody}>
                <Text adjustsFontSizeToFit numberOfLines={2} style={[type.title2, { color: selected ? theme.onAccent : theme.text, textAlign: 'center' }]}>
                  {word}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Button label="Abstimmen" disabled={choice === undefined} onPress={() => onSubmit(choice!)} />
      <Footnote>Für dein eigenes Wort kannst du nicht stimmen. Von wem die anderen sind, verrät die App nicht.</Footnote>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingTop: 12 },
  text: { textAlign: 'center', maxWidth: 320, alignSelf: 'center' },
  form: { gap: 14, paddingTop: 20 },
  input: { minHeight: 60, borderRadius: 18, borderCurve: 'continuous', paddingHorizontal: 16, textAlign: 'center' },
  ideas: { flexDirection: 'row', gap: 8 },
  idea: { flex: 1, minHeight: 48, borderRadius: 14, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48.3%', minHeight: 118, borderRadius: 16, borderCurve: 'continuous', borderWidth: 3, overflow: 'hidden' },
  cardHead: { height: 30, marginHorizontal: 12, borderBottomWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  cardBody: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 10 },
  result: { alignItems: 'center', gap: 10, marginTop: 12, paddingHorizontal: 20, paddingVertical: 44, borderRadius: 28, borderCurve: 'continuous' },
});
