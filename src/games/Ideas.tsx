import type { SFSymbol } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { playerName } from '../game/game';
import { useGame } from '../store';
import { Button } from '../ui/components';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';
import { BLACK } from './art';
import { ideaDeck, ideaPoints, IDEAS, type Level, type Way } from './wordCards';
import { Drawing, Sketch, type Stroke } from './Sketch';
import { sound } from './sound';
import { ButtonRow, display, Enter, Fit, Label, Pass, Players, Stage, Title, useCountdown, useHideOnLeave, usePaint, usePlayerPaint, type PlayProps } from './ui';

const ROUND_MS = 60_000;
const WAYS: readonly { id: Way; label: string; icon: SFSymbol; title: (name: string) => string; rule: string }[] = [
  { id: 'mime', label: 'Pantomime', icon: 'figure.wave', title: (name) => `${name} spielt es vor`, rule: 'Ohne Worte und ohne Geräusche.' },
  { id: 'talk', label: 'Erklären', icon: 'bubble.left.fill', title: (name) => `${name} erklärt`, rule: 'Kein Teil des Begriffs darf fallen.' },
  { id: 'draw', label: 'Zeichnen', icon: 'pencil', title: (name) => `${name} zeichnet`, rule: 'Keine Buchstaben und keine Zahlen.' },
];
const PENS = [
  { name: 'Schwarz', color: BLACK },
  { name: 'Rot', color: '#D92D20' },
  { name: 'Blau', color: '#2563C9' },
  { name: 'Grün', color: '#2B7A4B' },
];
const draws = { normal: ideaDeck(IDEAS.normal), spicy: ideaDeck(IDEAS.spicy) };
const points = (n: number) => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`;

/** Kopfkino: einen Begriff vorspielen, erklären oder zeichnen. */
export function Ideas({ game, players, spicy }: PlayProps & { spicy: boolean }) {
  const { state } = useGame();
  const theme = useTheme();
  const paintOf = usePlayerPaint();
  const draw = draws[spicy ? 'spicy' : 'normal'];
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<'pass' | 'choose' | 'play' | 'done'>('pass');
  const [idea, setIdea] = useState(draw);
  const [level, setLevel] = useState<Level>();
  const [way, setWay] = useState<Way>('mime');
  const [until, setUntil] = useState<number>();
  const [guesser, setGuesser] = useState<number>();
  const [scores, setScores] = useState<Record<number, number>>({});
  const [strokes, setStrokes] = useState<readonly Stroke[]>([]);
  const [pen, setPen] = useState(BLACK);
  const page = useRef({ width: 1, height: 1 });
  const player = players[at % players.length];
  const others = players.filter((p) => p !== player);
  const name = playerName(state, player);
  const paint = paintOf(player);
  const twist = idea.twists[way];
  const { title, rule, icon } = WAYS.find((w) => w.id === way)!;
  useHideOnLeave(() => setPhase((now) => (now === 'choose' ? 'pass' : now)));

  const finish = (guessed: boolean) => {
    sound.play(guessed ? 'right' : 'wrong');
    (guessed ? haptic.success : haptic.error)();
    setUntil(undefined);
    setGuesser(guessed && others.length === 1 ? others[0] : undefined);
    setPhase('done');
  };
  const left = useCountdown(until, () => finish(false));
  const seconds = left ? Math.ceil(left / 1000) : ROUND_MS / 1000;
  const last = phase === 'play' && seconds <= 5;
  useEffect(() => {
    if (last) sound.play('beep');
  }, [last, seconds]);

  if (phase === 'pass') {
    return <Pass game={game} player={player} text="Nur du darfst gleich die Begriffe sehen." hud={at > 0 && <Players players={players} active={player} values={scores} />} onReady={() => setPhase('choose')} />;
  }

  if (phase === 'choose') {
    return (
      <Stage
        scroll
        game={game}
        paint={paint}
        tray={
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {WAYS.map((w) => {
                const on = w.id === way;
                const ink = on ? theme.onAccent : theme.text;
                return (
                  <Pressable
                    key={w.id}
                    accessibilityRole="button"
                    accessibilityLabel={w.label}
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      haptic.select();
                      setWay(w.id);
                    }}
                    style={({ pressed }) => [styles.way, { backgroundColor: on ? theme.accent : theme.fill }, pressed && { transform: [{ scale: 0.97 }] }]}>
                    <Symbol name={w.icon} size={24} color={ink} />
                    <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[type.subhead, { fontWeight: '600', color: ink }]}>{w.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Label detail={twist ? 'Diese Extra-Regel bringt 1 Punkt mehr.' : rule}>{twist ?? 'Keine Extra-Regel'}</Label>
            <ButtonRow>
              <Button
                style={{ flex: 1 }}
                kind="secondary"
                label="Neue Karte"
                onPress={() => {
                  sound.play('card');
                  setLevel(undefined);
                  setIdea(draw());
                }}
              />
              <Button
                style={{ flex: 1 }}
                label={level ? 'Zeit starten' : 'Begriff wählen'}
                disabled={!level}
                onPress={() => {
                  sound.play('win');
                  setStrokes([]);
                  setPen(BLACK);
                  setUntil(Date.now() + ROUND_MS);
                  setPhase('play');
                }}
              />
            </ButtonRow>
          </>
        }>
        <Title sub="Je schwerer, desto mehr Punkte.">Such dir einen Begriff aus</Title>
        <View style={{ gap: 8 }}>
          {idea.words.map((word, i) => {
            const own = (i + 1) as Level;
            const on = level === own;
            const ink = on ? theme.onAccent : theme.text;
            return (
              <Pressable
                key={word}
                accessibilityRole="button"
                accessibilityLabel={`${word}, ${points(own)}`}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  haptic.select();
                  setLevel(own);
                }}
                style={({ pressed }) => [styles.word, { backgroundColor: on ? theme.accent : theme.card }, pressed && { transform: [{ scale: 0.98 }] }]}>
                <Text maxFontSizeMultiplier={1.3} style={[type.title2, { flex: 1, color: ink }]}>{word}</Text>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                  {Array.from({ length: own }, (_, n) => <Symbol key={n} name={spicy ? 'flame.fill' : 'star.fill'} size={18} color={on ? ink : spicy ? theme.thread : theme.secondary} />)}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Stage>
    );
  }

  const word = idea.words[(level ?? 1) - 1];
  const worth = ideaPoints(level ?? 1, twist);

  if (phase === 'play') {
    return (
      <Stage
        bare
        game={game}
        paint={paint}
        tray={
          <>
            <Peek word={word} />
            <ButtonRow>
              <Button style={{ flex: 1 }} kind="secondary" label="Aufgeben" onPress={() => finish(false)} />
              <Button style={{ flex: 1 }} label="Erraten" onPress={() => finish(true)} />
            </ButtonRow>
          </>
        }>
        {way === 'draw' ? (
          <>
            <View style={styles.head}>
              <View style={{ flex: 1 }}>
                <Title size={28} lines={1} sub={twist ?? rule}>{title(name)}</Title>
              </View>
              <Clock seconds={seconds} size={48} />
            </View>
            <Fit>
              {(width, height) => {
                page.current = { width, height };
                return <Sketch width={width} height={height} color={pen} strokes={strokes} setStrokes={setStrokes} />;
              }}
            </Fit>
            <View style={styles.tools}>
              {PENS.map(({ name: label, color }) => (
                <Pressable
                  key={color}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: pen === color }}
                  onPress={() => {
                    haptic.select();
                    setPen(color);
                  }}
                  style={[styles.pen, { borderColor: pen === color ? paint.on : 'transparent' }]}>
                  <View style={[styles.ink, { backgroundColor: color }]} />
                </Pressable>
              ))}
              <View style={{ flex: 1 }} />
              <Tool icon="arrow.uturn.backward" label="Letzten Strich löschen" disabled={!strokes.length} onPress={() => setStrokes((all) => all.slice(0, -1))} />
              <Tool icon="trash" label="Alles löschen" disabled={!strokes.length} onPress={() => setStrokes([])} />
            </View>
          </>
        ) : (
          <>
            <Title size={40} sub={twist ? `${rule} Extra-Regel: ${twist}.` : rule}>{title(name)}</Title>
            <Fit>{(width, height) => <Clock seconds={seconds} size={Math.min(width * 0.6, height * 0.7, 240)} />}</Fit>
          </>
        )}
      </Stage>
    );
  }

  return (
    <Stage
      game={game}
      paint={paint}
      hud={<Players players={players} active={player} values={scores} />}
      tray={
        <>
          <Label detail={`${points(worth)} für ${name} und für die Person, die es erraten hat.`}>Wer hat es erraten?</Label>
          <Players players={others} selected={guesser === undefined ? [] : [guesser]} onPress={(p) => setGuesser(p === guesser ? undefined : p)} />
          <Button
            label={guesser === undefined ? 'Niemand hat es erraten' : `Weiter mit ${playerName(state, players[(at + 1) % players.length])}`}
            onPress={() => {
              if (guesser !== undefined) setScores((all) => ({ ...all, [player]: (all[player] ?? 0) + worth, [guesser]: (all[guesser] ?? 0) + worth }));
              setIdea(draw());
              setLevel(undefined);
              setAt(at + 1);
              setPhase('pass');
            }}
          />
        </>
      }>
      <Enter>
        <Text style={[type.headline, { color: paint.on }]}>Der Begriff war</Text>
        <Title size={40}>{word}</Title>
      </Enter>
      <Fit>
        {(width, height) =>
          way === 'draw' && strokes.length ? (
            <Drawing strokes={strokes} from={page.current} width={width} height={height} />
          ) : height > 140 ? (
            <Figure player={player} height={Math.min(height, 420)} />
          ) : (
            <Symbol name={icon} size={64} color={paint.on} />
          )
        }
      </Fit>
    </Stage>
  );
}

/** Der Begriff zum Nachsehen, nur solange der Finger liegt. Das Handy liegt ja oft offen auf dem Tisch. */
function Peek({ word }: { word: string }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  useHideOnLeave(() => setOpen(false));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={open ? word : 'Begriff verdeckt'}
      accessibilityHint={open ? 'Doppeltippen verdeckt ihn' : 'Doppeltippen zeigt ihn'}
      onAccessibilityTap={() => setOpen(!open)}
      onPressIn={() => {
        haptic.select();
        setOpen(true);
      }}
      onPressOut={() => setOpen(false)}
      pressRetentionOffset={200}
      style={[styles.peek, { backgroundColor: open ? theme.accent : theme.fill }]}>
      {!open && <Symbol name="eye.fill" size={18} color={theme.text} />}
      <Text numberOfLines={1} adjustsFontSizeToFit style={[type.headline, { flexShrink: 1, color: open ? theme.onAccent : theme.text }]}>{open ? word : 'Halten, um den Begriff zu sehen'}</Text>
    </Pressable>
  );
}

function Clock({ seconds, size }: { seconds: number; size: number }) {
  const { on } = usePaint();
  return (
    <Text accessibilityLabel={`${seconds} Sekunden`} allowFontScaling={false} style={[display(size), { color: on, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>
      {seconds}
    </Text>
  );
}

function Tool({ icon, label, disabled, onPress }: { icon: SFSymbol; label: string; disabled: boolean; onPress: () => void }) {
  const { on } = usePaint();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [styles.tool, (pressed || disabled) && { opacity: 0.45 }]}>
      <Symbol name={icon} size={19} color={on} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  way: { flex: 1, minHeight: 72, borderRadius: 20, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  word: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 18, paddingVertical: 12 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pen: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  ink: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#FFFFFF' },
  tool: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000024' },
  peek: { minHeight: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
});
