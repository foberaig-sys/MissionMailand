import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { PIN_LENGTH, pinLockLeft, playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { confirm } from './confirm';
import { haptic } from './haptics';
import { type, useTheme } from './theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

/** Fragt die PIN ab oder legt sie beim ersten Mal fest (dann mit Wiederholung). */
export function PinSheet({ player, onCancel, onUnlock }: {
  player: number;
  onCancel: () => void;
  /** `newPin` nur beim Festlegen. */
  onUnlock: (newPin?: string) => void;
}) {
  const { state, checkPin, forgetPin } = useGame();
  const theme = useTheme();
  const [input, setInput] = useState('');
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  const hasPin = state.pins[player] !== undefined;
  const lockLeft = pinLockLeft(state, player, now);
  const locked = lockLeft > 0;

  useEffect(() => {
    if (!locked) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [locked]);

  const fail = (message: string) => {
    haptic.error();
    setError(message);
  };

  const submit = (pin: string) => {
    setInput('');
    if (hasPin) {
      if (checkPin(player, pin)) return onUnlock();
      setNow(Date.now());
      return fail('Falsche PIN.');
    }
    if (first === null) return setFirst(pin);
    if (first === pin) return onUnlock(pin);
    setFirst(null);
    fail('Die PINs waren verschieden. Fang noch einmal an.');
  };

  const press = (key: string) => {
    if (locked) return;
    if (key === '⌫') return setInput(input.slice(0, -1));
    haptic.select();
    setError('');
    const next = input + key;
    if (next.length === PIN_LENGTH) submit(next);
    else setInput(next);
  };

  const name = playerName(state, player);
  const title = hasPin ? 'PIN eingeben' : first === null ? 'PIN festlegen' : 'PIN wiederholen';
  const hint = hasPin
    ? `Nur ${name} darf weiter.`
    : first === null
      ? `${name}, denk dir 4 Ziffern aus. Nimm nicht den Code deines Handys.`
      : 'Gib dieselben 4 Ziffern noch einmal ein.';

  return (
    <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={onCancel}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
          <ScrollView contentContainerStyle={styles.content}>
            <Avatar player={player} size={72} />
            <Text accessibilityRole="header" style={[type.title, { color: theme.text }]}>
              {title}
            </Text>
            <Text style={[type.body, styles.center, { color: theme.text }]}>{hint}</Text>
            <View accessible accessibilityLabel={`${input.length} von ${PIN_LENGTH} Ziffern eingegeben`} style={styles.dots}>
              {Array.from({ length: PIN_LENGTH }, (_, i) => (
                <View
                  key={i}
                  style={[styles.dot, { borderColor: theme.text, backgroundColor: i < input.length ? theme.text : 'transparent' }]}
                />
              ))}
            </View>
            <Text accessibilityLiveRegion="polite" style={[type.footnote, styles.error, { color: theme.accent }]}>
              {locked ? `Zu viele Versuche. Warte ${Math.ceil(lockLeft / 1000)} Sekunden.` : error}
            </Text>
            <View style={[styles.keys, locked && { opacity: 0.35 }]}>
              {KEYS.map((key, i) =>
                key ? (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={key === '⌫' ? 'Letzte Ziffer löschen' : key}
                    disabled={locked}
                    onPress={() => press(key)}
                    style={({ pressed }) => [styles.key, { backgroundColor: pressed ? theme.accent : theme.card }]}>
                    {({ pressed }) => <Text style={[type.title, { color: pressed ? theme.onAccent : theme.text }]}>{key}</Text>}
                  </Pressable>
                ) : (
                  <View key={i} style={styles.key} />
                ),
              )}
            </View>
            <View style={styles.links}>
              <Pressable accessibilityRole="button" onPress={onCancel} style={styles.link}>
                <Text style={[type.headline, { color: theme.text }]}>Abbrechen</Text>
              </Pressable>
              {hasPin && (
                <Pressable
                  accessibilityRole="button"
                  style={styles.link}
                  onPress={() =>
                    confirm(
                      `PIN von ${name} löschen?`,
                      'Danach lässt sich eine neue festlegen. Im Tab „Einstellungen“ sehen alle, wann sie gelöscht wurde.',
                      'Löschen',
                      () => {
                        forgetPin(player);
                        setInput('');
                        setError('');
                      },
                    )
                  }>
                  <Text style={[type.headline, { color: theme.accent }]}>PIN vergessen?</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  center: { textAlign: 'center', maxWidth: 320 },
  dots: { flexDirection: 'row', gap: 18, marginTop: 12 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2 },
  error: { minHeight: 20, textAlign: 'center' },
  keys: { flexDirection: 'row', flexWrap: 'wrap', width: 276, gap: 18 },
  key: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center' },
  links: { flexDirection: 'row', gap: 28, marginTop: 8 },
  link: { minHeight: 44, justifyContent: 'center' },
});
