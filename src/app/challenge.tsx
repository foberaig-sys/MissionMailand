import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { originText, playerOf, turnOf } from '../game/ballot';
import { DAYS, kindOf, slotKey, type Slot } from '../game/content';
import { colorOf, isOpen, playerName, PLAYER_COUNT, pointsLabel, standings, type GameState, type StepResult } from '../game/game';
import { CHALLENGES, challengeProgress, challengeSkipped, challengeTitle, mostViolations, partSteps, slotWhen, stepPosition, stepsOf, stepTitle, stepWhen, type Part, type Step } from '../game/plan';
import { teamName } from '../race/race';
import { setupOf, useRace } from '../race/store';
import { ideaOf } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { confirm } from '../ui/confirm';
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
      if (step.part === 'start') {
        const chosen = state.words[slotKey(step.day, step.slot)];
        return `Das Wort: „${chosen?.word ?? '?'}“${chosen?.origin ? `\n${originText(chosen.origin)}` : ''}`;
      }
      return names.join(', ') || 'Niemand';
    case 'final':
      return `Sieg: ${names[0] ?? '?'}. Objekt: ${names[1] ?? '?'}`;
    default:
      return names.join(', ') || 'Niemand';
  }
}

/** Eine Challenge: Anleitung, der aktuelle Schritt und alle Schritte im Überblick. */
export default function ChallengeScreen() {
  const { state, completeStep, undoStep, skipChallenge, resumeChallenge } = useGame();
  const theme = useTheme();
  const now = useNow();
  const params = useLocalSearchParams<{ day: string; /** Platz im Tag, zum Beispiel „race“ oder „race~2“. */ kind: Slot; step?: string }>();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(params.day) || 0));
  const slot: Slot = kindOf(params.kind ?? '') in CHALLENGES ? params.kind : 'mission';
  const kind = kindOf(slot);
  const planned = state.plan[day].includes(slot);
  const title = planned ? challengeTitle(state.plan, day, slot) : CHALLENGES[kind].title;
  const openRace = () => router.push({ pathname: '/race', params: { race: `${day}/${slot}` } });
  const info = CHALLENGES[kind];
  const steps = stepsOf(day, slot);
  const [chosen, setChosen] = useState<string | undefined>(params.step);

  const active = steps.find((s) => s.id === chosen) ?? steps.find((s) => !state.done[s.id]) ?? steps[0];
  const result = state.done[active.id];
  const player = result && !result.skipped ? active.player : playerOf(state, active);
  const turn = player === undefined ? { color: theme.accent, on: theme.onAccent } : colorOf(state, player);
  const open = planned && isOpen(state, day, now);
  const skipped = challengeSkipped(state, day, slot);

  // Haben alle gezogen, schließt sich die Seite. Aufgelöst wird erst am Abend.
  const focused = useIsFocused();
  const drawing = useRef(false);
  const allDrawn = kind === 'mission' && partSteps(day, slot, 'draw').every((s) => state.done[s.id]);
  useEffect(() => {
    if (!focused || !drawing.current) return;
    drawing.current = false;
    if (allDrawn) dismiss();
  }, [focused, allDrawn]);

  const finish = (outcome: StepResult) => {
    completeStep(active, outcome);
    haptic.success();
    const next = partSteps(day, slot, active.part).find((s) => s.id !== active.id && !state.done[s.id]);
    if (next) setChosen(next.id);
    else dismiss();
  };

  const skipAll = () =>
    confirm(
      `${title} überspringen?`,
      'Seid ihr euch alle einig? Für alles, was noch offen ist, gibt es keine Punkte. Ihr könnt es später zurücknehmen.',
      'Gemeinsam überspringen',
      () => {
        skipChallenge(day, slot);
        dismiss();
      },
    );

  /** Unten in der Karte: gemeinsam überspringen und der Weg zur Anleitung, die erst unter dem Bildschirmrand beginnt. */
  const foot = (showMore?: () => void) => (
    <View style={styles.foot}>
      {!challengeProgress(state, day, slot).complete && <Button label="Challenge gemeinsam überspringen" kind="secondary" onPress={skipAll} />}
      <Pressable accessibilityRole="button" accessibilityLabel="Anleitung ansehen" onPress={showMore} style={({ pressed }) => [styles.more, pressed && { opacity: 0.5 }]}>
        <Text style={[type.subhead, { color: theme.secondary }]}>So geht’s</Text>
        <Symbol name="chevron.down" size={13} color={theme.secondary} />
      </Pressable>
    </View>
  );

  const top = (showMore?: () => void) => (
    <>
      <View style={styles.head}>
        <Symbol name={info.symbol} size={30} color={theme.accent} />
        <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
          {title}
        </Text>
        <Text style={[type.subhead, { color: theme.secondary }]}>
          {planned ? `${slotWhen(state.plan, day, slot)} · ` : ''}{info.points}
        </Text>
      </View>

      {open && !skipped && kind === 'race' && (
        <Button label="The Race öffnen" style={{ marginTop: 18 }} onPress={openRace} />
      )}
      {(kind === 'object' || kind === 'final') && (
        <Card style={{ marginTop: 18 }}>
          <Row
            title={ideaOf(kind, state.ideas[kind])?.title ?? (kind === 'object' ? 'Objekt aussuchen' : 'Siegerehrung aussuchen')}
            subtitle={ideaOf(kind, state.ideas[kind])?.text ?? 'Vorschläge nach Themen'}
            leading={<Symbol name="lightbulb.fill" size={22} color={theme.accent} />}
            chevron
            onPress={() => router.push({ pathname: '/ideas', params: { topic: kind } })}
          />
        </Card>
      )}
      {open && kind === 'word' && <Tally id={slotKey(day, slot)} />}
      {open && skipped ? (
        <Card style={styles.fill}>
          <View style={styles.body}>
            <View style={styles.action}>
              <Text style={[type.headline, styles.centerText, { color: theme.text }]}>Ihr habt diese Challenge übersprungen.</Text>
              <Button label="Doch spielen" kind="secondary" onPress={() => resumeChallenge(day, slot)} />
            </View>
            {foot(showMore)}
          </View>
        </Card>
      ) : open ? (
        <Card style={styles.fill}>
          <View accessible style={[styles.active, { backgroundColor: turn.color }]}>
            {player !== undefined && <Avatar player={player} size={52} ring />}
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[type.footnote, { color: turn.on }]}>{stepPosition(state.plan, active)}</Text>
              <Text style={[type.headline, { color: turn.on }]}>{stepTitle(state, active)}</Text>
            </View>
          </View>
          <View style={styles.body}>
            {result && !result.skipped ? (
              <View style={styles.action}>
                <Text style={[type.headline, styles.centerText, { color: theme.text }]}>{resultText(state, active, result)}</Text>
                {active.part === 'draw' ? (
                  <Button label="Mission noch einmal ansehen" kind="secondary" onPress={() => router.push({ pathname: '/mission', params: { day, slot, player: active.player } })} />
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
                {!result && active.player !== undefined && (
                  <View style={styles.skip}>
                    <TextButton label={`Nur ${playerName(state, active.player)} überspringen`} onPress={() => finish({ skipped: true })} />
                  </View>
                )}
              </View>
            )}
            {foot(showMore)}
          </View>
        </Card>
      ) : (
        <>
          <Footnote>
            {planned ? `Diese Challenge öffnet am ${DAYS[day].label} um Mitternacht.` : `Diese Challenge steht am ${DAYS[day].label} nicht im roten Faden.`}
          </Footnote>
          {kind === 'race' && <Button label="The Race ausprobieren" kind="secondary" style={{ marginTop: 14 }} onPress={openRace} />}
        </>
      )}
    </>
  );

  return (
    <Sheet title={DAYS[day].label} first={open ? top : undefined}>
      {!open && top()}

      <SectionTitle>So geht’s</SectionTitle>
      <Card>
        <HowTo steps={info.how} />
      </Card>

      {kind === 'mission' &&
        (['draw', 'reveal'] as const).map((part) => <Order key={part} day={day} slot={slot} part={part} active={open ? active.id : undefined} onChoose={setChosen} />)}
    </Sheet>
  );
}

/** Wer beim Ziehen oder Auflösen schon dran war. */
function Order({ day, slot, part, active, onChoose }: { day: number; slot: Slot; part: Part; active?: string; onChoose: (id: string) => void }) {
  const { state } = useGame();
  const theme = useTheme();
  const steps = partSteps(day, slot, part);
  return (
    <>
      <SectionTitle detail={`${stepWhen(state.plan, steps[0])} · ${steps.filter((s) => state.done[s.id]).length} von ${steps.length}`}>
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
              trailing={done && <Symbol name="checkmark" size={16} color={theme.accent} />}
              onPress={active ? () => onChoose(step.id) : undefined}
            />
          );
        })}
      </Card>
    </>
  );
}

/** Strichliste fürs Tabuwort. Lässt sich jederzeit nebenbei führen. */
function Tally({ id }: { id: string }) {
  const { state, countViolation } = useGame();
  const theme = useTheme();
  const entry = state.words[id];
  if (!entry) return null;
  const change = (player: number, by: number) => {
    countViolation(id, player, by);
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
        { backgroundColor: by > 0 ? theme.accent : theme.fill },
        by < 0 && entry.counts[player] === 0 && { opacity: 0.35 },
        pressed && { opacity: 0.6 },
      ]}>
      <Symbol name={by > 0 ? 'plus' : 'minus'} size={18} color={by > 0 ? theme.onAccent : theme.text} />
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
  const { state } = useGame();
  const setup = setupOf(useRace(), `${step.day}/${step.slot}`);
  const theme = useTheme();
  // Am Abend sind die mit den meisten gezählten Verstößen schon ausgewählt.
  const [players, setPlayers] = useState<number[]>(() => (step.kind === 'word' && step.part === 'end' ? mostViolations(state, slotKey(step.day, step.slot)) : []));
  const [exposed, setExposed] = useState(false);
  const turn = turnOf(state, step.day, step.slot);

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
              router.push({ pathname: '/mission', params: { day: step.day, slot: step.slot, player: step.player } });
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
          {hint(
            turn.round === 'write'
              ? `Runde 1: Jeder schreibt heimlich ein Wort. ${turn.player} von ${PLAYER_COUNT} fertig.`
              : `Runde 2: Jeder stimmt für ein fremdes Wort. ${turn.player} von ${PLAYER_COUNT} fertig.`,
          )}
          <Button
            label={`Handy an ${playerName(state, turn.player)} geben`}
            onPress={() => router.push({ pathname: '/word', params: { day: step.day, slot: step.slot } })}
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
  /** Die Karte reicht bis zum unteren Bildschirmrand. */
  fill: { marginTop: 18, flexGrow: 1 },
  body: { flexGrow: 1, justifyContent: 'space-between' },
  foot: { paddingHorizontal: 16, paddingBottom: 4, gap: 4 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44 },
  skip: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  result: { alignItems: 'center', gap: 4, paddingVertical: 8 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  countText: { minWidth: 30, textAlign: 'center' },
});
