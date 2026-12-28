import { useState } from 'react';
import { View } from 'react-native';

import { playerName } from '../game/game';
import { themeInfo } from '../game/themes';
import { useGame } from '../store';
import { Card, PlayerPicker } from '../ui/components';
import { haptic } from '../ui/haptics';
import { TERMS } from './content';
import { deckOf } from './logic';
import { Again, Big, GameButton, GameSheet, Panel, Pass, useHideOnLeave, type PlayProps } from './ui';

const draw = deckOf(TERMS);
const pick = (list: number[]) => list[Math.floor(Math.random() * list.length)];
type Phase = 'deal' | 'talk' | 'vote' | 'guess' | 'end';

/** Imposter: Einer kennt das Wort nicht und darf nicht auffliegen. */
export function Imposter({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const deal = () => ({ word: draw(theme), imposter: pick(players), first: pick(players), at: 0, phase: 'deal' as Phase, suspect: undefined as number | undefined, won: false });
  const [s, set] = useState(deal);
  const [shown, setShown] = useState(false);
  useHideOnLeave(() => setShown(false));
  const name = (p: number) => playerName(state, p);
  const topic = themeInfo(s.word.theme).title;

  if (s.phase === 'deal') {
    const player = players[s.at];
    if (!shown) return <Pass game={game} player={player} text="Schau dir deine Karte allein an." onReady={() => setShown(true)} />;
    return (
      <GameSheet
        game={game}
        footer={
          <GameButton
            color={game.color}
            label="Verstecken"
            onPress={() => {
              setShown(false);
              set(s.at + 1 < players.length ? { ...s, at: s.at + 1 } : { ...s, phase: 'talk' });
            }}
          />
        }>
        {player === s.imposter ? (
          <Panel color={game.color} small={`Thema: ${topic}`} note="Lass dir nichts anmerken und finde das Wort heraus.">Du bist der Imposter!</Panel>
        ) : (
          <Panel color={game.color} small={`Thema: ${topic}`} note="Einer von euch kennt dieses Wort nicht.">{s.word.item}</Panel>
        )}
      </GameSheet>
    );
  }
  if (s.phase === 'talk') {
    return (
      <GameSheet game={game} footer={<GameButton color={game.color} label="Zur Abstimmung" onPress={() => set({ ...s, phase: 'vote' })} />}>
        <Panel color={game.color} small={`Thema: ${topic}`} note="Sagt reihum je einen Hinweis, am besten zwei Runden lang.">{`${name(s.first)} beginnt`}</Panel>
      </GameSheet>
    );
  }
  if (s.phase === 'vote') {
    const caught = s.suspect === s.imposter;
    return (
      <GameSheet
        game={game}
        footer={
          <GameButton
            color={game.color}
            label="Auflösen"
            disabled={s.suspect === undefined}
            onPress={() => {
              (caught ? haptic.success : haptic.error)();
              set({ ...s, phase: caught ? 'guess' : 'end', won: !caught });
            }}
          />
        }>
        <Big sub="Zeigt auf drei gleichzeitig. Tippt die Person mit den meisten Stimmen an.">Wer ist der Imposter?</Big>
        <Card>
          <PlayerPicker only={players} selected={s.suspect === undefined ? [] : [s.suspect]} onToggle={(p) => set({ ...s, suspect: p })} />
        </Card>
      </GameSheet>
    );
  }
  if (s.phase === 'guess') {
    return (
      <GameSheet game={game}>
        <Panel color={game.color} small="Erwischt!" note="Du hast einen Versuch. Sag laut, welches Wort es war.">{`${name(s.imposter)} ist der Imposter`}</Panel>
        <Big sub={`Alle anderen wissen es: Stimmt die Antwort?`}>Wort erraten?</Big>
        <View style={{ gap: 10 }}>
          <GameButton color={game.color} label="Ja, erraten" onPress={() => set({ ...s, phase: 'end', won: true })} />
          <GameButton color="#2C2C2E" label="Nein" onPress={() => set({ ...s, phase: 'end', won: false })} />
        </View>
      </GameSheet>
    );
  }
  return (
    <GameSheet game={game} footer={<Again game={game} theme={theme} setTheme={setTheme} onPress={() => set(deal())} />}>
      <Panel color={game.color} small={s.won ? 'Der Imposter gewinnt' : 'Die Gruppe gewinnt'} note={`Imposter war ${name(s.imposter)}.`}>{s.word.item}</Panel>
    </GameSheet>
  );
}
