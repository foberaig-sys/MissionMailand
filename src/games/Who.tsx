import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { Button, TextButton } from '../ui/components';
import { confirm } from '../ui/confirm';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';
import { WHO } from './content';
import { deckOf, nextAsker } from './logic';
import { sound } from './sound';
import { Again, display, Enter, Fit, fitWord, Pass, Sheet, Stage, Title, useCountdown, useHideOnLeave, usePlayerPaint, type PlayProps } from './ui';

/** Zeit, das Handy umzudrehen, bevor der Name erscheint. */
const READY_MS = 4_000;
const draw = deckOf(WHO);

/** Wer bin ich?: Alle außer einem sehen den Namen. Wer fragt, bekommt nur Ja oder Nein. Mit `own` denkt ihr euch die Namen selbst aus. */
export function Who({ game, players, theme, setTheme, own }: PlayProps & { own: boolean }) {
  const { state } = useGame();
  const colors = useTheme();
  const paintOf = usePlayerPaint();
  const deal = (): Record<number, string> => (own ? {} : Object.fromEntries(players.map((p) => [p, draw(theme).item])));
  const [names, setNames] = useState(deal);
  /** Wer sich schon erraten hat, in dieser Reihenfolge. */
  const [found, setFound] = useState<number[]>([]);
  const [nos, setNos] = useState<Record<number, number>>({});
  const [round, setRound] = useState(0);
  const [asker, setAsker] = useState(players[0]);
  const [phase, setPhase] = useState<'pass' | 'write' | 'ready' | 'ask' | 'found' | 'end'>('pass');
  const [until, setUntil] = useState<number>();
  const [text, setText] = useState('');
  useHideOnLeave(() => {
    if (phase !== 'write' && phase !== 'ready' && phase !== 'ask') return;
    setUntil(undefined);
    setPhase('pass');
  });
  const seconds = Math.ceil(
    useCountdown(until, () => {
      setUntil(undefined);
      setPhase('ask');
      sound.play('win');
      haptic.open();
    }) / 1000,
  );
  const counting = phase === 'ready' && seconds > 0;
  useEffect(() => {
    if (counting) sound.play('beep');
  }, [counting, seconds]);

  // Jeder überlegt sich etwas für die nächste Person in der Reihe.
  const target = players.find((p) => names[p] === undefined);
  if (target !== undefined) {
    const writer = players[(players.indexOf(target) + players.length - 1) % players.length];
    const name = playerName(state, target);
    if (phase !== 'write') {
      return <Pass game={game} player={writer} text={`Denk dir aus, wer ${name} sein soll. ${name} schaut weg.`} onReady={() => setPhase('write')} />;
    }
    const submit = () => {
      if (!text.trim()) return;
      sound.play('card');
      setNames({ ...names, [target]: text.trim() });
      setText('');
      setPhase('pass');
    };
    return (
      <Stage scroll game={game} paint={paintOf(writer)} tray={<Button label="Fertig" disabled={!text.trim()} onPress={submit} />}>
        <Title size={40} sub="Eine Person oder Figur, die alle kennen.">{`Wer ist ${name}?`}</Title>
        <Sheet>
          <TextInput
            accessibilityLabel={`Wer ist ${name}?`}
            autoComplete="off"
            autoCorrect={false}
            autoFocus
            maxLength={40}
            onChangeText={setText}
            onSubmitEditing={submit}
            placeholder="Name"
            placeholderTextColor={colors.secondary}
            returnKeyType="done"
            style={[styles.input, { color: colors.text }]}
            value={text}
          />
          <View style={{ alignItems: 'flex-start' }}>
            <TextButton
              label="Vorschlag"
              onPress={() => {
                haptic.select();
                setText(draw(theme).item);
              }}
            />
          </View>
        </Sheet>
      </Stage>
    );
  }

  const paint = paintOf(asker);
  const me = playerName(state, asker);
  const next = nextAsker(players, asker, found);

  if (phase === 'pass' || phase === 'write') {
    return (
      <Pass
        game={game}
        player={asker}
        text="Nicht hinschauen! Dreh den Bildschirm gleich zu den anderen."
        onReady={() => {
          setPhase('ready');
          setUntil(Date.now() + READY_MS);
        }}
      />
    );
  }

  if (phase === 'ready') {
    return (
      <Stage bare game={game} paint={paint}>
        <Title size={44}>Bildschirm zu den anderen drehen</Title>
        <Fit>{() => <Text allowFontScaling={false} style={[display(180), { color: paint.on, fontVariant: ['tabular-nums'] }]}>{Math.max(1, seconds)}</Text>}</Fit>
      </Stage>
    );
  }

  const reveal = () => {
    sound.play('win');
    haptic.success();
    setPhase('end');
  };

  if (phase === 'ask') {
    const guessed = () => {
      sound.play('right');
      haptic.success();
      setFound([...found, asker]);
      setPhase('found');
    };
    return (
      <Stage
        bare
        game={game}
        paint={paint}
        tray={
          <>
            <Button label="Erraten" onPress={guessed} />
            <Button
              label="Nein, nächste Person"
              kind="secondary"
              onPress={() => {
                sound.play('pop');
                haptic.select();
                setNos({ ...nos, [asker]: (nos[asker] ?? 0) + 1 });
                setAsker(next);
                setPhase('pass');
              }}
            />
            <View style={{ alignItems: 'center' }}>
              <TextButton label="Runde auflösen" onPress={() => confirm('Runde auflösen?', 'Dann sehen alle, wer sie sind.', 'Auflösen', reveal)} />
            </View>
          </>
        }>
        <Title size={30} sub={`Bei Ja darf ${me} weiterfragen.`}>{`${me} fragt`}</Title>
        <Fit>
          {(width) => (
            <Enter>
              <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={5} style={[fitWord(names[asker], width, 84), { color: paint.on, textAlign: 'center', width }]}>
                {names[asker]}
              </Text>
            </Enter>
          )}
        </Fit>
      </Stage>
    );
  }

  const open = players.filter((p) => !found.includes(p));
  if (phase === 'found') {
    return (
      <Stage
        game={game}
        paint={paint}
        tray={
          open.length > 1 ? (
            <Button
              label={`Weiter mit ${playerName(state, next)}`}
              onPress={() => {
                setAsker(next);
                setPhase('pass');
              }}
            />
          ) : (
            <Button label="Zum Ergebnis" onPress={reveal} />
          )
        }>
        <Title size={34}>{`${me} hat es erraten`}</Title>
        <Fit>
          {(width) => (
            <Enter style={{ alignItems: 'center', gap: 20 }}>
              <Avatar player={asker} size={140} ring />
              <Text allowFontScaling={false} adjustsFontSizeToFit numberOfLines={3} style={[fitWord(names[asker], width, 60), { color: paint.on, textAlign: 'center', width }]}>
                {names[asker]}
              </Text>
            </Enter>
          )}
        </Fit>
      </Stage>
    );
  }

  return (
    <Stage
      scroll
      game={game}
      tray={
        <Again
          theme={theme}
          setTheme={setTheme}
          onPress={() => {
            setNames(deal());
            setFound([]);
            setNos({});
            // Jede Runde beginnt jemand anderes.
            setAsker(players[(round + 1) % players.length]);
            setRound(round + 1);
            setPhase('pass');
          }}
        />
      }>
      <Title size={44} sub={found.length ? 'War zuerst fertig.' : 'Diesmal hat es niemand erraten.'}>{found.length ? `${playerName(state, found[0])} gewinnt` : 'Aufgelöst'}</Title>
      <View style={{ gap: 8 }}>
        {[...found, ...open].map((p, i) => {
          const no = `${nos[p] ?? 0}-mal Nein`;
          return (
            <Enter key={p} delay={150 + i * 60} style={[styles.result, { backgroundColor: colors.card }]}>
              <Avatar player={p} size={44} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={[type.headline, { color: colors.text }]}>{names[p]}</Text>
                <Text style={[type.footnote, { color: colors.secondary }]}>{`${playerName(state, p)} · ${no}${found.includes(p) ? '' : ' · nicht erraten'}`}</Text>
              </View>
              {found.includes(p) && <Text style={[type.number, { color: colors.text }]}>{`${i + 1}.`}</Text>}
            </Enter>
          );
        })}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 14, paddingVertical: 8 },
});
