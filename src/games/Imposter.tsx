import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { themeInfo } from '../game/themes';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/components';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';
import { BLACK, WHITE } from './art';
import { CardBack } from './cards';
import { TERMS } from './content';
import { deckOf } from './logic';
import { sound } from './sound';
import { Again, ButtonRow, Enter, Fit, fitWord, Flip, Label, Pass, Stage, Title, useHideOnLeave, usePaint, usePlayerPaint, type PlayProps } from './ui';

const draw = deckOf(TERMS);
const pick = (list: number[]) => list[Math.floor(Math.random() * list.length)];
type Phase = 'deal' | 'talk' | 'vote' | 'guess' | 'end';

/** Imposter: Einer kennt das Wort nicht und darf nicht auffliegen. */
export function Imposter({ game, players, theme, setTheme }: PlayProps) {
  const { state } = useGame();
  const colors = useTheme();
  const paintOf = usePlayerPaint();
  const deal = () => ({ word: draw(theme), imposter: pick(players), first: pick(players), at: 0, phase: 'deal' as Phase, suspect: undefined as number | undefined, won: false });
  const [s, set] = useState(deal);
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState(false);
  const name = (p: number) => playerName(state, p);
  const topic = themeInfo(s.word.theme).title;
  useHideOnLeave(() => setReady(false));

  if (s.phase === 'deal') {
    const player = players[s.at];
    if (!ready) return <Pass game={game} player={player} text="Nur du darfst gleich auf den Bildschirm schauen." onReady={() => setReady(true)} />;
    return (
      <Stage
        game={game}
        paint={paintOf(player)}
        tray={
          <Button
            label={seen ? 'Gemerkt, weitergeben' : 'Erst die Karte ansehen'}
            disabled={!seen}
            onPress={() => {
              setReady(false);
              setSeen(false);
              set(s.at + 1 < players.length ? { ...s, at: s.at + 1 } : { ...s, phase: 'talk' });
            }}
          />
        }>
        <Title sub="Loslassen verdeckt sie wieder.">Halte die Karte gedrückt</Title>
        <Fit>{(width, height) => <Secret key={player} width={Math.min(width, 360)} height={Math.min(height, 440)} topic={topic} word={player === s.imposter ? undefined : s.word.item} onSeen={() => setSeen(true)} />}</Fit>
      </Stage>
    );
  }
  if (s.phase === 'talk') {
    return (
      <Stage game={game} tray={<Button label="Zur Abstimmung" onPress={() => set({ ...s, phase: 'vote' })} />}>
        <Title sub="Sagt reihum je einen Hinweis, am besten zwei Runden lang.">{`${name(s.first)} beginnt`}</Title>
        <Fit>{(width, height) => <Table size={Math.min(width, height, 380)} players={players} first={s.first} topic={topic} />}</Fit>
      </Stage>
    );
  }
  if (s.phase === 'vote') {
    const caught = s.suspect === s.imposter;
    return (
      <Stage
        game={game}
        tray={
          <Button
            label={s.suspect === undefined ? 'Person antippen' : `${name(s.suspect)} überführen`}
            disabled={s.suspect === undefined}
            onPress={() => {
              sound.play(caught ? 'right' : 'wrong');
              (caught ? haptic.success : haptic.error)();
              set({ ...s, phase: caught ? 'guess' : 'end', won: !caught });
            }}
          />
        }>
        <Title sub="Zeigt auf drei gleichzeitig. Tippt an, wer die meisten Stimmen hat.">Wer ist der Imposter?</Title>
        <Fit>
          {(width, height) => {
            const size = Math.min((width - 12) / 3 - 14, height / Math.ceil(players.length / 3) - 60, 104);
            return (
              <View style={styles.lineup}>
                {players.map((p) => <Suspect key={p} player={p} size={size} selected={s.suspect === p} dim={s.suspect !== undefined && s.suspect !== p} onPress={() => set({ ...s, suspect: p })} />)}
              </View>
            );
          }}
        </Fit>
      </Stage>
    );
  }
  const guessing = s.phase === 'guess';
  return (
    <Stage
      key="reveal"
      game={game}
      paint={paintOf(s.imposter)}
      tray={
        guessing ? (
          <>
            <Label detail="Die anderen entscheiden, ob es stimmt.">Hat der Imposter das Wort erraten?</Label>
            <ButtonRow>
              <Button style={{ flex: 1 }} kind="secondary" label="Nein" onPress={() => set({ ...s, phase: 'end', won: false })} />
              <Button style={{ flex: 1 }} label="Ja, erraten" onPress={() => set({ ...s, phase: 'end', won: true })} />
            </ButtonRow>
          </>
        ) : (
          <>
            <Enter>
              <Text style={[type.subhead, { color: colors.secondary, paddingHorizontal: 4 }]}>Das geheime Wort</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={[type.title, { color: colors.text, paddingHorizontal: 4 }]}>{s.word.item}</Text>
            </Enter>
            <Again theme={theme} setTheme={setTheme} onPress={() => set(deal())} />
          </>
        )
      }>
      <Title sub={guessing ? 'Letzte Chance: Sag laut, welches Wort es war.' : `Imposter war ${name(s.imposter)}.`}>
        {guessing ? `Erwischt! ${name(s.imposter)} ist der Imposter` : s.won ? 'Der Imposter gewinnt' : 'Die Gruppe gewinnt'}
      </Title>
      <Fit>{(_, height) => <Figure player={s.imposter} height={Math.min(height, 460)} />}</Fit>
    </Stage>
  );
}

/** Verdeckte Karte, offen nur solange der Finger liegt. Beide Fassungen sehen von Weitem gleich aus, damit niemand den Imposter am Bild erkennt. */
function Secret({ width, height, topic, word, onSeen }: { width: number; height: number; topic: string; word?: string; onSeen: () => void }) {
  const [open, setOpen] = useState(false);
  const main = word ?? 'Du bist der Imposter';
  const note = word ? 'Eine Person kennt dieses Wort nicht.' : 'Lass dir nichts anmerken.';
  const show = () => {
    haptic.open();
    sound.play('card');
    setOpen(true);
    onSeen();
  };
  useHideOnLeave(() => setOpen(false));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={open ? `Thema ${topic}. ${main}. ${note}` : 'Verdeckte Karte'}
      accessibilityHint={open ? 'Doppeltippen verdeckt sie' : 'Doppeltippen deckt sie auf'}
      onAccessibilityTap={() => (open ? setOpen(false) : show())}
      onPressIn={show}
      onPressOut={() => setOpen(false)}
      pressRetentionOffset={400}>
      <Flip
        open={open}
        width={width}
        height={height}
        back={<CardBack width={width} height={height} style={styles.card} />}
        front={
          <View style={[styles.card, styles.face]}>
            <Text style={[type.headline, { color: BLACK }]}>Thema: {topic}</Text>
            <Text adjustsFontSizeToFit numberOfLines={4} style={[fitWord(main, width - 48, 46), { color: BLACK }]}>{main}</Text>
            <Text style={[type.body, { color: BLACK }]}>{note}</Text>
          </View>
        }
      />
    </Pressable>
  );
}

/** Die Runde am Tisch. Wer beginnt, sitzt oben, danach geht es im Uhrzeigersinn. */
function Table({ size, players, first, topic }: { size: number; players: number[]; first: number; topic: string }) {
  const { on } = usePaint();
  const from = players.indexOf(first);
  const order = [...players.slice(from), ...players.slice(0, from)];
  const reach = size / 2 - 42;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.table, { width: reach * 2, height: reach * 2, borderRadius: reach, borderColor: on }]} />
      <View style={{ width: reach * 1.2 }}>
        <Text style={[type.subhead, { color: on, textAlign: 'center' }]}>Thema</Text>
        <Text adjustsFontSizeToFit numberOfLines={2} style={[type.title2, { color: on, textAlign: 'center' }]}>{topic}</Text>
      </View>
      {order.map((p, i) => {
        const a = (i / order.length) * 2 * Math.PI;
        const d = i ? 60 : 84;
        return (
          <Enter key={p} delay={i * 50} style={{ position: 'absolute', left: size / 2 + Math.sin(a) * reach - d / 2, top: size / 2 - Math.cos(a) * reach - d / 2 }}>
            <Avatar player={p} size={d} ring />
          </Enter>
        );
      })}
    </View>
  );
}

function Suspect({ player, size, selected, dim, onPress }: { player: number; size: number; selected: boolean; dim: boolean; onPress: () => void }) {
  const { state } = useGame();
  const { on } = usePaint();
  const name = playerName(state, player);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [{ alignItems: 'center', gap: 4 }, dim && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.96 }] }]}>
      <View style={{ borderWidth: 4, borderColor: selected ? on : 'transparent', borderRadius: size, padding: 3 }}>
        <Avatar player={player} size={size} ring={!selected} />
      </View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[type.headline, { color: on }]}>{name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 28, borderCurve: 'continuous' },
  face: { flex: 1, backgroundColor: WHITE, padding: 24, justifyContent: 'space-between' },
  lineup: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 6, rowGap: 18 },
  table: { position: 'absolute', borderWidth: 3, opacity: 0.35 },
});
