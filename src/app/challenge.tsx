import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { DAYS } from '../game/content';
import { isOpen, playerName, PLAYER_COUNT, pointsLabel, standings, type GameState, type StepResult } from '../game/game';
import { CHALLENGES, challengeWhen, mostViolations, partSteps, PLAN, stepPosition, stepsOf, stepTitle, stepWhen, type Kind, type Part, type Step } from '../game/plan';
import { teamName } from '../race/race';
import { useRace } from '../race/store';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { useNow } from '../ui/clock';
import { Button, Card, dismiss, Footnote, HowTo, PlayerPicker, Row, SectionTitle, Sheet, TextButton } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

function resultText(state: GameState, step: Step, result: StepResult): string {
  if (result.skipped) return 'Übersprungen';
  const names = (result.players ?? []).map((p) => playerName(state, p));
  switch (step.kind) {
    case 'mission':
      if (step.part === 'draw') return 'Gezogen';
      return result.outcome === 'done' ? 'Geschafft' : result.outcome === 'exposed' ? `Enttarnt von ${names[0] ?? '?'}` : 'Nicht geschafft';
    case 'race':
      return names.length ? `Schneller: ${names.join(', ')}` : 'Unentschieden';
    case 'word':
      if (step.part === 'start') return `Das Wort: „${state.words[step.day]?.word ?? '?'}“`;
      return names.join(', ') || 'Niemand';
    case 'final':
      return `Sieg: ${names[0] ?? '?'}. Objekt: ${names[1] ?? '?'}`;
    default:
      return names.join(', ') || 'Niemand';
  }
}

/** Eine Challenge: Anleitung, der aktuelle Schritt und alle Schritte im Überblick. */
export default function ChallengeScreen() {
  const { state, completeStep, undoStep } = useGame();
  const theme = useTheme();
  const now = useNow();
  const params = useLocalSearchParams<{ day: string; kind: Kind; step?: string }>();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(params.day) || 0));
  const kind = PLAN[day].includes(params.kind) ? params.kind : PLAN[day][0];
  const info = CHALLENGES[kind];
  const steps = stepsOf(day, kind);
  const [chosen, setChosen] = useState<string | undefined>(params.step);

  const active = steps.find((s) => s.id === chosen) ?? steps.find((s) => !state.done[s.id]) ?? steps[0];
  const result = state.done[active.id];
  const open = isOpen(state, day, now);

  // Haben alle gezogen, schließt sich die Seite. Aufgelöst wird erst am Abend.
  const focused = useIsFocused();
  const drawing = useRef(false);
  const allDrawn = kind === 'mission' && partSteps(day, kind, 'draw').every((s) => state.done[s.id]);
  useEffect(() => {
    if (!focused || !drawing.current) return;
    drawing.current = false;
    if (allDrawn) dismiss();
  }, [focused, allDrawn]);

  const finish = (outcome: StepResult) => {
    completeStep(active, outcome);
    haptic.success();
    const next = partSteps(day, kind, active.part).find((s) => s.id !== active.id && !state.done[s.id]);
    if (next) setChosen(next.id);
    else dismiss();
  };

  return (
    <Sheet title={DAYS[day].label}>
      <View style={styles.head}>
        <Symbol name={info.symbol} size={30} color={theme.thread} />
        <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
          {info.title}
        </Text>
        <Text style={[type.subhead, { color: theme.secondary }]}>
          {challengeWhen(kind)} · {info.points}
        </Text>
      </View>

      {open && kind === 'race' && (
        <Button label="The Race öffnen" style={{ marginTop: 18 }} onPress={() => router.push('/race')} />
      )}
      {open && kind === 'word' && <Tally day={day} />}
      {open ? (
        <Card style={{ marginTop: 18 }}>
          <View accessible style={[styles.active, { backgroundColor: theme.sun }]}>
            {active.player !== undefined && <Avatar player={active.player} size={48} />}
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[type.footnote, { color: theme.onSun }]}>{stepPosition(active)}</Text>
              <Text style={[type.headline, { color: theme.onSun }]}>{stepTitle(state, active)}</Text>
            </View>
          </View>
          {result && !result.skipped ? (
            <View style={styles.action}>
              <Text style={[type.headline, styles.centerText, { color: theme.text }]}>{resultText(state, active, result)}</Text>
              {active.part === 'draw' ? (
                <Button label="Mission noch einmal ansehen" kind="secondary" onPress={() => router.push({ pathname: '/mission', params: { day, player: active.player } })} />
              ) : (
                <Button label="Rückgängig machen" kind="secondary" onPress={() => undoStep(active.id)} />
              )}
            </View>
          ) : (
            <View style={styles.action}>
              {/* key: Auswahl nie in den nächsten Schritt mitnehmen */}
              <Action key={active.id} step={active} onDone={finish} onDraw={() => {
                  drawing.current = true;
                  setChosen(undefined);
                }} />
              {!result && (
                <View style={styles.skip}>
                  <TextButton label="Überspringen" onPress={() => finish({ skipped: true })} />
                </View>
              )}
            </View>
          )}
        </Card>
      ) : (
        <>
          <Footnote>Diese Challenge öffnet am {DAYS[day].label} um Mitternacht.</Footnote>
          {kind === 'race' && <Button label="The Race ausprobieren" kind="secondary" style={{ marginTop: 14 }} onPress={() => router.push('/race')} />}
        </>
      )}

      <SectionTitle>So geht’s</SectionTitle>
      <Card>
        <HowTo steps={info.how} />
      </Card>

      {kind === 'mission' &&
        (['draw', 'reveal'] as const).map((part) => <Order key={part} day={day} part={part} active={open ? active.id : undefined} onChoose={setChosen} />)}
    </Sheet>
  );
}

/** Wer beim Ziehen oder Auflösen schon dran war. */
function Order({ day, part, active, onChoose }: { day: number; part: Part; active?: string; onChoose: (id: string) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const steps = partSteps(day, 'mission', part);
  return (
    <>
      <SectionTitle detail={`${stepWhen(steps[0])} · ${steps.filter((s) => state.done[s.id]).length} von ${steps.length}`}>
        {part === 'draw' ? 'Ziehen' : 'Auflösen'}
      </SectionTitle>
      <Card inset={64}>
        {steps.map((step) => {
          const done = state.done[step.id];
          return (
            <Row
              key={step.id}
              title={playerName(state, step.player!)}
              subtitle={done ? resultText(state, step, done) : undefined}
              selected={step.id === active}
              leading={<Avatar player={step.player!} size={36} />}
              trailing={done && <Symbol name="checkmark" size={16} color={theme.thread} />}
              onPress={active ? () => onChoose(step.id) : undefined}
            />
          );
        })}
      </Card>
    </>
  );
}

/** Strichliste fürs verbotene Wort. Lässt sich jederzeit nebenbei führen. */
function Tally({ day }: { day: number }) {
  const { state, countViolation } = useGame();
  const theme = useTheme();
  const entry = state.words[day];
  if (!entry) return null;
  const change = (player: number, by: number) => {
    countViolation(day, player, by);
    haptic.select();
  };
  const round = (player: number, by: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${playerName(state, player)}: ${by > 0 ? 'Verstoß zählen' : 'Verstoß abziehen'}`}
      disabled={by < 0 && entry.counts[player] === 0}
      onPress={() => change(player, by)}
      style={({ pressed }) => [
        styles.count,
        { backgroundColor: by > 0 ? theme.sun : theme.fill },
        by < 0 && entry.counts[player] === 0 && { opacity: 0.35 },
        pressed && { opacity: 0.6 },
      ]}>
      <Symbol name={by > 0 ? 'plus' : 'minus'} size={18} color={by > 0 ? theme.onSun : theme.text} />
    </Pressable>
  );
  return (
    <>
      <SectionTitle>Verstöße gegen „{entry.word}“</SectionTitle>
      <Card inset={64}>
        {entry.counts.map((count, player) => (
          <Row
            key={player}
            title={playerName(state, player)}
            leading={<Avatar player={player} size={36} />}
            trailing={
              <View style={styles.counter}>
                {round(player, -1)}
                <Text style={[type.number, styles.countText, { color: theme.text }]}>{count}</Text>
                {round(player, 1)}
              </View>
            }
          />
        ))}
      </Card>
    </>
  );
}

/** Die Eingabe, die der Schritt braucht. */
function Action({ step, onDone, onDraw }: { step: Step; onDone: (result: StepResult) => void; onDraw: () => void }) {
  const { state, setWord } = useGame();
  const { setup } = useRace();
  const theme = useTheme();
  // Am Abend sind die mit den meisten gezählten Verstößen schon ausgewählt.
  const [players, setPlayers] = useState<number[]>(() => (step.kind === 'word' && step.part === 'end' ? mostViolations(state, step.day) : []));
  const [exposed, setExposed] = useState(false);
  const [word, setWordText] = useState(state.words[step.day]?.word ?? '');

  const toggle = (max: number) => (player: number) =>
    setPlayers((list) => (list.includes(player) ? list.filter((p) => p !== player) : max === 1 ? [player] : list.length < max ? [...list, player] : list));
  const hint = (text: string) => <Text style={[type.subhead, styles.centerText, { color: theme.secondary }]}>{text}</Text>;
  const minus = (max: number) => (
    <>
      <PlayerPicker selected={players} onToggle={toggle(max)} />
      <Button label={players.length ? 'Minuspunkte eintragen' : 'Niemand'} onPress={() => onDone({ players })} />
    </>
  );

  switch (step.kind) {
    case 'mission':
      if (step.part === 'draw') {
        return (
          <Button
            label={`Handy an ${playerName(state, step.player!)} geben`}
            onPress={() => {
              router.push({ pathname: '/mission', params: { day: step.day, player: step.player } });
              // Nach dem Zurückkommen ist von selbst die nächste Person dran.
              onDraw();
            }}
          />
        );
      }
      return exposed ? (
        <>
          {hint('Wer hat die Mission aufgedeckt?')}
          <PlayerPicker selected={players} onToggle={toggle(1)} exclude={step.player} />
          <Button label="Eintragen" disabled={!players.length} onPress={() => onDone({ outcome: 'exposed', players })} />
          <Button label="Zurück" kind="secondary" onPress={() => setExposed(false)} />
        </>
      ) : (
        <>
          <Button label="Geschafft" onPress={() => onDone({ outcome: 'done' })} />
          <Button label="Nicht geschafft" kind="secondary" onPress={() => onDone({ outcome: 'failed' })} />
          <Button label="Wurde enttarnt" kind="secondary" onPress={() => setExposed(true)} />
        </>
      );

    case 'race':
      return (
        <>
          {hint('Vergleicht nach dem Rennen eure Zeiten. Welches Team war schneller?')}
          {setup.teams.map((team, i) => (
            <Button
              key={i}
              kind="secondary"
              label={`${teamName(setup, i)}: ${team.players.map((p) => playerName(state, p)).join(', ')}`}
              disabled={team.players.length !== 3}
              onPress={() => onDone({ players: team.players })}
            />
          ))}
          <Button label="Unentschieden" kind="secondary" onPress={() => onDone({ players: [] })} />
        </>
      );

    case 'word':
      if (step.part === 'end') return minus(PLAYER_COUNT);
      return (
        <>
          <TextInput
            accessibilityLabel="Verbotenes Wort"
            autoCorrect={false}
            maxLength={30}
            onChangeText={setWordText}
            placeholder="Welches Wort ist heute verboten?"
            placeholderTextColor={theme.secondary}
            returnKeyType="done"
            style={[type.headline, styles.input, { color: theme.text, backgroundColor: theme.fill }]}
            value={word}
          />
          <Button
            label="Wort festlegen"
            disabled={!word.trim()}
            onPress={() => {
              setWord(step.day, word);
              onDone({});
            }}
          />
        </>
      );

    case 'object':
      return minus(1);

    case 'final':
      return <Final onDone={onDone} />;
  }
}

/** Sieger und Letzter. Nur bei Gleichstand muss jemand gewählt werden. */
function Final({ onDone }: { onDone: (result: StepResult) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const rows = standings(state.log);
  const top = rows.filter((r) => r.total === rows[0].total).map((r) => r.player);
  const bottom = rows.filter((r) => r.total === rows[rows.length - 1].total).map((r) => r.player);
  const [picked, setPicked] = useState<{ winner?: number; last?: number }>({});
  const winner = top.length === 1 ? top[0] : picked.winner;
  const lastChoices = bottom.filter((p) => p !== winner);
  const last = lastChoices.length === 1 ? lastChoices[0] : picked.last === winner ? undefined : picked.last;

  const block = (title: string, choices: number[], value: number | undefined, choose: (p: number) => void) =>
    choices.length === 1 ? (
      <View style={styles.result}>
        <Avatar player={choices[0]} size={72} />
        <Text style={[type.headline, { color: theme.text }]}>{playerName(state, choices[0])}</Text>
        <Text style={[type.footnote, { color: theme.secondary }]}>
          {title} · {pointsLabel(rows.find((r) => r.player === choices[0])!.total)}
        </Text>
      </View>
    ) : (
      <View>
        <Text style={[type.subhead, styles.centerText, { color: theme.secondary }]}>{title}: Gleichstand. Lasst einen Fremden entscheiden.</Text>
        <PlayerPicker selected={value === undefined ? [] : [value]} onToggle={choose} only={choices} />
      </View>
    );

  return (
    <>
      {block('Sieg', top, winner, (p) => setPicked((s) => ({ ...s, winner: p })))}
      {block('Nimmt das Objekt mit', lastChoices, last, (p) => setPicked((s) => ({ ...s, last: p })))}
      <Button
        label="Reise abschließen"
        disabled={winner === undefined || last === undefined}
        onPress={() => onDone({ players: [winner!, last!] })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 4, paddingTop: 8 },
  active: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  action: { padding: 16, gap: 10 },
  skip: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  result: { alignItems: 'center', gap: 4, paddingVertical: 8 },
  input: { minHeight: 52, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16, textAlign: 'center' },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  countText: { minWidth: 30, textAlign: 'center' },
});
