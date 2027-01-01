import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { emptyBallot, originText, playerOf, turnOf } from '../game/ballot';
import { DAYS, kindOf, slotKey, type Slot } from '../game/content';
import { isOpen, playerName, PLAYER_COUNT, pointsLabel, standings, type GameState, type StepResult } from '../game/game';
import { CHALLENGES, challengeProgress, challengeSkipped, challengeTitle, mostViolations, openMissions, partSteps, slotWhen, stepPosition, stepsOf, stepWhen, stepTitle, type Part, type Step } from '../game/plan';
import { teamName } from '../race/race';
import { setupOf, useRace } from '../race/store';
import { ideaOf } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { confirm } from '../ui/confirm';
import { useNow } from '../ui/clock';
import { Button, Card, dismiss, Footnote, HowTo, Row, SectionTitle, Sheet, TextButton } from '../ui/components';
import { haptic } from '../ui/haptics';
import { PlayerPager } from '../ui/PlayerPager';
import { Players } from '../games/ui';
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
      if (step.part === 'tour') return `Beste Stadtführung: ${names[0] ?? 'niemand'}`;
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
  const openMission = () => router.push({ pathname: '/mission', params: { day, slot, player } });
  const info = CHALLENGES[kind];
  const steps = stepsOf(day, slot);
  const [tour] = partSteps(day, slot, 'tour');
  const [chosen, setChosen] = useState<string | undefined>(params.step);

  const active = steps.find((s) => s.id === chosen) ?? steps.find((s) => !state.done[s.id]) ?? steps[0];
  const result = state.done[active.id];
  const finished = result !== undefined && !result.skipped;
  // Bei Geheimmissionen hat jede Person ihren eigenen Schritt, sonst blättert man nur durch die Personen.
  const personal = active.player !== undefined;
  const turn = turnOf(state, day, slot);
  // Ist beim Tabuwort die nächste Person dran, springt die Ansicht zu ihr.
  const moment = `${active.id}/${turn.round}/${turn.player}`;
  const [browsed, setBrowsed] = useState<{ moment: string; player: number }>();
  const player = active.player ?? (browsed?.moment === moment ? browsed.player : ((finished ? (active.part === 'tour' ? result.players?.[0] : undefined) : playerOf(state, active)) ?? 0));
  const show = (p: number) => (personal ? setChosen(partSteps(day, slot, active.part)[p].id) : setBrowsed({ moment, player: p }));
  // Am Abend sind die mit den meisten gezählten Verstößen schon ausgewählt.
  const [marked, setMarked] = useState<{ step: string; players: number[] }>();
  const guilty = marked?.step === active.id ? marked.players : kind === 'word' && active.part === 'end' ? mostViolations(state, slotKey(day, slot)) : [];
  const [picked, setPicked] = useState<Picked>({});
  const setup = setupOf(useRace(), `${day}/${slot}`);
  const open = planned && isOpen(state, day, now);
  const skipped = challengeSkipped(state, day, slot);

  // Haben alle gezogen, schließt sich die Seite. Aufgelöst wird erst am Abend.
  const focused = useIsFocused();
  const drawing = useRef(false);
  const allDrawn = kind === 'mission' && partSteps(day, slot, 'draw').every((s) => state.done[s.id]);
  const drawn = state.done[active.id] !== undefined;
  useEffect(() => {
    if (!focused || !drawing.current) return;
    drawing.current = false;
    if (allDrawn) dismiss();
    // Hat die Person gezogen, ist von selbst die nächste dran.
    else if (drawn) setChosen(undefined);
  }, [focused, allDrawn, drawn]);

  const finish = (outcome: StepResult) => {
    completeStep(active, outcome);
    haptic.success();
    const next = partSteps(day, slot, active.part).find((s) => s.id !== active.id && !state.done[s.id]);
    if (next) setChosen(next.id);
    // Nach dem Rennen geht es gleich mit der Abstimmung weiter.
    else if (kind === 'race' && active.part === 'all' && !state.done[tour.id]) setChosen(tour.id);
    else dismiss();
  };

  // Das Rennen ist gespielt, offen ist nur noch die Abstimmung.
  const onlyVote = kind === 'race' && state.done[steps[0].id] !== undefined;
  const skipAll = () =>
    confirm(
      `${onlyVote ? 'Abstimmung' : title} überspringen?`,
      'Seid ihr euch alle einig? Für alles, was noch offen ist, gibt es keine Punkte. Ihr könnt es später zurücknehmen.',
      'Gemeinsam überspringen',
      () => {
        skipChallenge(day, slot);
        dismiss();
      },
    );

  /** Was bei jeder Person unter dem Namen steht. */
  const status = (p: number): string => {
    const own = personal ? partSteps(day, slot, active.part)[p] : active;
    const outcome = state.done[own.id];
    if (personal) return outcome ? resultText(state, own, outcome) : active.part === 'draw' ? 'Zieht eine Mission' : 'Löst die Mission auf';
    if (finished) {
      const place = result.players?.indexOf(p) ?? -1;
      if (place < 0) return '';
      return kind === 'race' ? (active.part === 'tour' ? 'Beste Stadtführung, +1 Punkt' : 'Schneller') : kind === 'final' ? ['Sieg', 'Nimmt das Objekt mit'][place] : 'Minuspunkte';
    }
    switch (kind) {
      case 'race': {
        if (active.part === 'tour') return '';
        const team = setup.teams.findIndex((t) => t.players.includes(p));
        return team < 0 ? 'Noch in keinem Team' : teamName(setup, team);
      }
      case 'word': {
        if (active.part === 'start') {
          if (state.ballots[slotKey(day, slot)] && votedOrWritten(state, slotKey(day, slot), turn.round, p)) return turn.round === 'write' ? 'Wort abgegeben' : 'Abgestimmt';
          return p === turn.player ? (turn.round === 'write' ? 'Schreibt ein Wort' : 'Stimmt ab') : 'Kommt noch dran';
        }
        const count = state.words[slotKey(day, slot)]?.counts[p] ?? 0;
        return `${count} ${count === 1 ? 'Verstoß' : 'Verstöße'}${guilty.includes(p) ? ', bekommt Minuspunkte' : ''}`;
      }
      case 'final': {
        const { winner, last } = finalists(state, picked);
        const points = pointsLabel(standings(state.log).find((r) => r.player === p)!.total);
        return p === winner ? `Sieg mit ${points}` : p === last ? `Nimmt das Objekt mit, ${points}` : points;
      }
      default:
        return '';
    }
  };
  const check = (p: number): boolean => {
    if (personal) return state.done[partSteps(day, slot, active.part)[p].id] !== undefined;
    if (finished) return !!result.players?.includes(p);
    if (kind === 'word') return active.part === 'end' ? guilty.includes(p) : votedOrWritten(state, slotKey(day, slot), turn.round, p);
    if (kind === 'final') return Object.values(finalists(state, picked)).includes(p);
    return false;
  };

  const ideas = kind === 'object' || kind === 'final';
  const idea = ideas && (
    <Card>
      <Row
        title={ideaOf(kind, state.ideas[kind])?.title ?? (kind === 'object' ? 'Objekt aussuchen' : 'Siegerehrung aussuchen')}
        subtitle={ideaOf(kind, state.ideas[kind])?.text ?? 'Vorschläge nach Themen'}
        leading={<Symbol name="lightbulb.fill" size={22} color={theme.accent} />}
        chevron
        onPress={() => router.push({ pathname: '/ideas', params: { topic: kind } })}
      />
    </Card>
  );
  const heading = (
    <View style={styles.head}>
      <Symbol name={info.symbol} size={30} color={theme.accent} />
      <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
        {title}
      </Text>
      <Text style={[type.subhead, { color: theme.secondary }]}>
        {planned ? `${slotWhen(state.plan, day, slot)} · ` : ''}{info.points}
      </Text>
    </View>
  );

  /** Füllt den Bildschirm: worum es geht und die Personen zum Wischen. Die Anleitung beginnt darunter. */
  const top = (showMore: () => void) => (
    <View style={styles.top}>
      <View style={styles.bar}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[type.title, { color: theme.text }]}>
            {title}
          </Text>
          <Text style={[type.subhead, { color: theme.secondary }]}>
            {finished && !personal ? resultText(state, active, result) : ideas && ideaOf(kind, state.ideas[kind]) ? ideaOf(kind, state.ideas[kind])!.title : personal ? stepPosition(state.plan, active).split(' · ')[0] : stepTitle(state, active)}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Anleitung ansehen" onPress={showMore} style={({ pressed }) => [styles.more, { backgroundColor: theme.card }, pressed && { opacity: 0.5 }]}>
          <Text style={[type.subhead, { color: theme.text, fontWeight: '600' }]}>So geht’s</Text>
          <Symbol name="chevron.down" size={12} color={theme.secondary} />
        </Pressable>
      </View>
      <PlayerPager player={player} onChange={show} status={status} marked={check} />
    </View>
  );

  const swipe = open && !skipped;
  const footer = swipe ? (
    <>
      {finished ? (
        active.part === 'draw' ? (
          <Button label={`Mission von ${playerName(state, player)} ansehen`} onPress={openMission} />
        ) : (
          <Button label="Rückgängig machen" kind="secondary" onPress={() => undoStep(active.id)} />
        )
      ) : (
        // key: Auswahl nie in den nächsten Schritt mitnehmen
        <Action
          key={active.id}
          step={active}
          player={player}
          guilty={guilty}
          onGuilty={(players) => setMarked({ step: active.id, players })}
          picked={picked}
          onPick={setPicked}
          onDone={finish}
          onDraw={() => (drawing.current = true)}
        />
      )}
      {kind === 'race' && active.part === 'all' && finished && <Button label="The Race öffnen" kind="secondary" onPress={openRace} />}
      {(ideas || kind === 'race' || !challengeProgress(state, day, slot).complete) && (
        <View style={styles.skips}>
          {active.part === 'reveal' && openMissions(state).some((m) => m.day === day && m.slot === slot && m.players.includes(player)) && <TextButton label="Mission ansehen" onPress={openMission} />}
          {ideas && <TextButton label={`${kind === 'object' ? 'Objekt' : 'Siegerehrung'} ${ideaOf(kind, state.ideas[kind]) ? 'ändern' : 'aussuchen'}`} onPress={() => router.push({ pathname: '/ideas', params: { topic: kind } })} />}
          {kind === 'race' && <TextButton label={active.part === 'tour' ? 'Zum Rennen' : 'Zur Abstimmung'} onPress={() => setChosen(active.part === 'tour' ? steps[0].id : tour.id)} />}
          {kind === 'race' && active.part === 'all' && !result && <TextButton label="Unentschieden" onPress={() => finish({ players: [] })} />}
          {!result && active.player !== undefined && <TextButton label={`Nur ${playerName(state, active.player)} überspringen`} onPress={() => finish({ skipped: true })} />}
          {!challengeProgress(state, day, slot).complete && <TextButton label={onlyVote ? 'Abstimmung überspringen' : 'Alle überspringen'} onPress={skipAll} />}
        </View>
      )}
    </>
  ) : undefined;

  return (
    <Sheet title={DAYS[day].label} first={swipe ? top : undefined} footer={footer}>
      {!swipe && (
        <View style={{ gap: 18 }}>
          {heading}
          {idea}
          {open ? (
            <Card>
              <View style={styles.action}>
                <Text style={[type.headline, styles.centerText, { color: theme.text }]}>Ihr habt diese Challenge übersprungen.</Text>
                <Button label="Doch spielen" kind="secondary" onPress={() => resumeChallenge(day, slot)} />
              </View>
            </Card>
          ) : (
            <View>
              <Footnote>
                {planned ? `Diese Challenge öffnet am ${DAYS[day].label} um Mitternacht.` : `Diese Challenge steht am ${DAYS[day].label} nicht im roten Faden.`}
              </Footnote>
              {kind === 'race' && <Button label="The Race ausprobieren" kind="secondary" style={{ marginTop: 14 }} onPress={openRace} />}
            </View>
          )}
        </View>
      )}

      <SectionTitle>So geht’s</SectionTitle>
      <Card>
        <HowTo steps={info.how} />
      </Card>
      {swipe && idea && <View style={{ marginTop: 12 }}>{idea}</View>}
      {open && kind === 'word' && <Tally id={slotKey(day, slot)} />}

      {kind === 'mission' &&
        (['draw', 'reveal'] as const).map((part) => <Order key={part} day={day} slot={slot} part={part} active={open ? active.id : undefined} onChoose={setChosen} />)}
    </Sheet>
  );
}

/** Ob die Person in dieser Runde der Auslosung schon fertig ist. */
function votedOrWritten(state: GameState, id: string, round: 'write' | 'vote', player: number): boolean {
  const { words, votes } = state.ballots[id] ?? emptyBallot();
  return (round === 'write' ? words : votes)[player] !== null;
}

type Picked = { winner?: number; last?: number };

/** Sieger und Letzter. Nur bei Gleichstand muss jemand gewählt werden. */
function finalists(state: GameState, picked: Picked) {
  const rows = standings(state.log);
  const top = rows.filter((r) => r.total === rows[0].total).map((r) => r.player);
  const winner = top.length === 1 ? top[0] : picked.winner;
  const bottom = rows.filter((r) => r.total === rows[rows.length - 1].total && r.player !== winner).map((r) => r.player);
  // Wer Letzter ist, steht erst fest, wenn der Sieg vergeben ist.
  const last = winner === undefined ? undefined : bottom.length === 1 ? bottom[0] : picked.last === winner ? undefined : picked.last;
  return { winner, last };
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

/** Plus oder Minus für einen gezählten Verstoß. */
function CountButton({ id, player, by }: { id: string; player: number; by: 1 | -1 }) {
  const { state, countViolation } = useGame();
  const theme = useTheme();
  const none = by < 0 && !state.words[id]?.counts[player];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${playerName(state, player)}: ${by > 0 ? 'Verstoß zählen' : 'Verstoß abziehen'}`}
      disabled={none}
      onPress={() => {
        countViolation(id, player, by);
        haptic.select();
      }}
      style={({ pressed }) => [styles.count, { backgroundColor: by > 0 ? theme.accent : theme.fill }, none && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}>
      <Symbol name={by > 0 ? 'plus' : 'minus'} size={18} color={by > 0 ? theme.onAccent : theme.text} />
    </Pressable>
  );
}

/** Strichliste fürs Tabuwort. Lässt sich jederzeit nebenbei führen. */
function Tally({ id }: { id: string }) {
  const { state } = useGame();
  const theme = useTheme();
  const entry = state.words[id];
  if (!entry) return null;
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
                <CountButton id={id} player={player} by={-1} />
                <Text style={[type.number, styles.countText, { color: theme.text }]}>{count}</Text>
                <CountButton id={id} player={player} by={1} />
              </View>
            }
          />
        ))}
      </Card>
    </>
  );
}

/** Die Knöpfe, die der Schritt braucht. `player` ist die Person, die gerade groß zu sehen ist. */
function Action({ step, player, guilty, onGuilty, picked, onPick, onDone, onDraw }: {
  step: Step;
  player: number;
  guilty: number[];
  onGuilty: (players: number[]) => void;
  picked: Picked;
  onPick: (picked: Picked) => void;
  onDone: (result: StepResult) => void;
  onDraw: () => void;
}) {
  const { state } = useGame();
  const id = `${step.day}/${step.slot}`;
  const setup = setupOf(useRace(), id);
  const theme = useTheme();
  const [exposed, setExposed] = useState(false);
  const [finder, setFinder] = useState<number>();
  const turn = turnOf(state, step.day, step.slot);
  const name = playerName(state, player);
  const hint = (text: string) => <Text style={[type.subhead, styles.centerText, { color: theme.secondary }]}>{text}</Text>;
  const half = { flex: 1, paddingHorizontal: 10 };

  switch (step.kind) {
    case 'mission':
      if (step.part === 'draw') {
        return (
          <Button
            label={`Handy an ${name} geben`}
            onPress={() => {
              onDraw();
              router.push({ pathname: '/mission', params: { day: step.day, slot: step.slot, player: step.player } });
            }}
          />
        );
      }
      return exposed ? (
        <>
          {hint(`Wer hat die Mission von ${name} aufgedeckt?`)}
          <Players players={everyone.filter((p) => p !== player)} selected={finder === undefined ? [] : [finder]} onPress={setFinder} />
          <View style={styles.pair}>
            <Button label="Zurück" kind="secondary" style={half} onPress={() => setExposed(false)} />
            <Button label="Eintragen" style={half} disabled={finder === undefined} onPress={() => onDone({ outcome: 'exposed', players: [finder!] })} />
          </View>
        </>
      ) : (
        <>
          <Button label="Geschafft" onPress={() => onDone({ outcome: 'done' })} />
          <View style={styles.pair}>
            <Button label="Nicht geschafft" kind="secondary" style={half} onPress={() => onDone({ outcome: 'failed' })} />
            <Button label="Enttarnt" kind="secondary" style={half} onPress={() => setExposed(true)} />
          </View>
        </>
      );

    case 'race':
      if (step.part === 'tour') {
        return (
          <>
            {hint('Jeder wählt heimlich die beste falsche Stadtführung. Sie bringt 1 Punkt.')}
            <Button label="Abstimmung starten" onPress={() => router.push({ pathname: '/tour', params: { day: step.day, slot: step.slot } })} />
          </>
        );
      }
      return (
        <>
          <Button label="The Race öffnen" onPress={() => router.push({ pathname: '/race', params: { race: id } })} />
          {hint('Nach dem Rennen: Welches Team war schneller?')}
          <View style={styles.pair}>
            {setup.teams.map((team, i) => (
              <Button key={i} kind="secondary" style={half} label={teamName(setup, i)} disabled={team.players.length !== 3} onPress={() => onDone({ players: team.players })} />
            ))}
          </View>
        </>
      );

    case 'word': {
      if (step.part === 'start') {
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
      }
      const key = slotKey(step.day, step.slot);
      const chosen = guilty.includes(player);
      return (
        <>
          {state.words[key] && (
            <View style={styles.tally}>
              <CountButton id={key} player={player} by={-1} />
              <Text numberOfLines={2} style={[type.headline, styles.centerText, { flex: 1, color: theme.text }]}>„{state.words[key].word}“ gesagt</Text>
              <CountButton id={key} player={player} by={1} />
            </View>
          )}
          <Button
            kind="secondary"
            label={chosen ? `Keine Minuspunkte für ${name}` : `Minuspunkte für ${name}`}
            onPress={() => {
              haptic.select();
              onGuilty(chosen ? guilty.filter((p) => p !== player) : [...guilty, player]);
            }}
          />
          <Button label={guilty.length ? `Eintragen für ${guilty.length} ${guilty.length === 1 ? 'Person' : 'Personen'}` : 'Niemand bekommt Minuspunkte'} onPress={() => onDone({ players: guilty })} />
        </>
      );
    }

    case 'object':
      return (
        <>
          <Button label={`${name} hat das Objekt`} onPress={() => onDone({ players: [player] })} />
          <Button label="Niemand" kind="secondary" onPress={() => onDone({ players: [] })} />
        </>
      );

    case 'final': {
      const { winner, last } = finalists(state, picked);
      const rows = standings(state.log);
      const total = rows.find((r) => r.player === player)!.total;
      if (winner === undefined || last === undefined) {
        const sieg = winner === undefined;
        const allowed = player !== winner && total === rows[sieg ? 0 : rows.length - 1].total;
        return (
          <>
            {hint(`Gleichstand ${sieg ? 'beim Sieg' : 'am Ende der Liste'}. Lasst einen Fremden entscheiden.`)}
            <Button
              label={sieg ? `${name} gewinnt` : `${name} nimmt das Objekt mit`}
              disabled={!allowed}
              onPress={() => {
                haptic.select();
                onPick(sieg ? { winner: player } : { ...picked, last: player });
              }}
            />
          </>
        );
      }
      return (
        <>
          <Button label="Reise abschließen" onPress={() => onDone({ players: [winner, last] })} />
          {(picked.winner !== undefined || picked.last !== undefined) && <Button label="Neu wählen" kind="secondary" onPress={() => onPick({})} />}
        </>
      );
    }
  }
}

const everyone = Array.from({ length: PLAYER_COUNT }, (_, i) => i);

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 4, paddingTop: 8 },
  top: { flexGrow: 1, gap: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22 },
  action: { padding: 16, gap: 10 },
  pair: { flexDirection: 'row', gap: 8 },
  skips: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', columnGap: 12 },
  tally: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  centerText: { textAlign: 'center' },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  countText: { minWidth: 30, textAlign: 'center' },
});
