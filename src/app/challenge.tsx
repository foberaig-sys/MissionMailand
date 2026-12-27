import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DAYS } from '../game/content';
import { isOpen, playerName, PLAYER_COUNT, pointsLabel, standings, type GameState, type StepResult } from '../game/game';
import { CHALLENGES, PLAN, stepPosition, stepsOf, stepTitle, type Kind, type Step } from '../game/plan';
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
    case 'draw':
      return 'Gezogen';
    case 'reveal':
      return result.outcome === 'done' ? 'Geschafft' : result.outcome === 'exposed' ? `Enttarnt von ${names[0] ?? '?'}` : 'Nicht geschafft';
    case 'tour':
      return step.part === 'vote' ? names.map((name, i) => `${i + 1}. ${name}`).join(', ') : 'Erledigt';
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

  const finish = (outcome: StepResult) => {
    completeStep(active, outcome);
    haptic.success();
    const next = steps.find((s) => s.id !== active.id && !state.done[s.id]);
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
          {info.when} · {info.points}
        </Text>
      </View>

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
              {kind === 'draw' ? (
                <Button label="Mission noch einmal ansehen" kind="secondary" onPress={() => router.push({ pathname: '/mission', params: { day, player: active.player } })} />
              ) : (
                <Button label="Rückgängig machen" kind="secondary" onPress={() => undoStep(active.id)} />
              )}
            </View>
          ) : (
            <View style={styles.action}>
              {/* key: Auswahl nie in den nächsten Schritt mitnehmen */}
              <Action key={active.id} step={active} onDone={finish} onDraw={() => setChosen(undefined)} />
              {!result && (
                <View style={styles.skip}>
                  <TextButton label="Überspringen" onPress={() => finish({ skipped: true })} />
                </View>
              )}
            </View>
          )}
        </Card>
      ) : (
        <Footnote>Diese Challenge öffnet am {DAYS[day].label} um Mitternacht.</Footnote>
      )}

      <SectionTitle>So geht’s</SectionTitle>
      <Card>
        <HowTo steps={info.how} />
      </Card>

      {steps.length > 1 && (
        <>
          <SectionTitle detail={`${steps.filter((s) => state.done[s.id]).length} von ${steps.length}`}>Reihenfolge</SectionTitle>
          <Card inset={64}>
            {steps.map((step) => {
              const done = state.done[step.id];
              return (
                <Row
                  key={step.id}
                  title={step.player === undefined ? 'Abstimmung' : playerName(state, step.player)}
                  subtitle={done ? resultText(state, step, done) : undefined}
                  selected={open && step.id === active.id}
                  leading={
                    step.player === undefined ? (
                      <View style={styles.vote}>
                        <Symbol name="checklist" size={24} color={theme.thread} />
                      </View>
                    ) : (
                      <Avatar player={step.player} size={36} />
                    )
                  }
                  trailing={done && <Symbol name="checkmark" size={16} color={theme.thread} />}
                  onPress={open ? () => setChosen(step.id) : undefined}
                />
              );
            })}
          </Card>
        </>
      )}
    </Sheet>
  );
}

/** Die Eingabe, die der Schritt braucht. */
function Action({ step, onDone, onDraw }: { step: Step; onDone: (result: StepResult) => void; onDraw: () => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const [players, setPlayers] = useState<number[]>([]);
  const [exposed, setExposed] = useState(false);

  const pickOne = (player: number) => setPlayers([player]);
  const toggle = (max: number) => (player: number) =>
    setPlayers((list) => (list.includes(player) ? list.filter((p) => p !== player) : list.length < max ? [...list, player] : list));

  switch (step.kind) {
    case 'draw':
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

    case 'reveal':
      return exposed ? (
        <>
          <Text style={[type.subhead, styles.centerText, { color: theme.secondary }]}>Wer hat die Mission aufgedeckt?</Text>
          <PlayerPicker selected={players} onToggle={pickOne} exclude={step.player} />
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

    case 'tour':
      if (step.part !== 'vote') return <Button label="Führung beendet" onPress={() => onDone({})} />;
      return (
        <>
          <Text style={[type.subhead, styles.centerText, { color: theme.secondary }]}>Tippt der Reihe nach auf Platz 1, 2 und 3.</Text>
          <PlayerPicker selected={players} onToggle={toggle(3)} badges />
          <Button label="Punkte eintragen" disabled={players.length < 3} onPress={() => onDone({ players })} />
        </>
      );

    case 'word':
      return (
        <>
          <PlayerPicker selected={players} onToggle={toggle(PLAYER_COUNT)} />
          <Button label={players.length ? 'Minuspunkte eintragen' : 'Niemand'} onPress={() => onDone({ players })} />
        </>
      );

    case 'object':
    case 'midnight':
      return (
        <>
          <PlayerPicker selected={players} onToggle={toggle(1)} />
          <Button label={players.length ? 'Minuspunkte eintragen' : 'Niemand'} onPress={() => onDone({ players })} />
        </>
      );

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
  vote: { width: 36, alignItems: 'center' },
});
