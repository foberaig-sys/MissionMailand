import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { bestTour, type TourResult } from '../game/ballot';
import { DAYS, kindOf, type Slot } from '../game/content';
import { isOpen, playerName, PLAYER_COUNT } from '../game/game';
import { challengeTitle, partSteps } from '../game/plan';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { useNow } from '../ui/clock';
import { Button, dismiss, Footnote, Sheet } from '../ui/components';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { type, useTheme } from '../ui/theme';

const everyone = Array.from({ length: PLAYER_COUNT }, (_, i) => i);

/** Abstimmung nach The Race: Jeder wählt heimlich die beste falsche Stadtführung. Sie bringt 1 Punkt. */
export default function TourScreen() {
  const { state, completeStep } = useGame();
  const theme = useTheme();
  const now = useNow();
  const params = useLocalSearchParams<{ day: string; slot?: Slot }>();
  const day = Math.max(0, Math.min(DAYS.length - 1, Number(params.day) || 0));
  const slot: Slot = params.slot && kindOf(params.slot) === 'race' ? params.slot : 'race';
  const [votes, setVotes] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<number>();
  const [result, setResult] = useState<TourResult>();

  const text = (value: string) => <Text style={[type.body, styles.text, { color: theme.secondary }]}>{value}</Text>;
  const title = (value: string) => (
    <Text accessibilityRole="header" style={[type.title2, styles.text, { color: theme.text }]}>
      {value}
    </Text>
  );

  if (!state.plan[day].includes(slot) || !isOpen(state, day, now)) {
    return (
      <Sheet title="Beste Stadtführung">
        <View style={styles.center}>
          {title('Noch gesperrt')}
          {text(`Die Abstimmung öffnet am ${DAYS[day].label} um Mitternacht.`)}
        </View>
      </Sheet>
    );
  }

  if (result) {
    return (
      <Sheet title={`${challengeTitle(state.plan, day, slot)} · ${DAYS[day].label}`} close="Schließen" footer={<Button label="Fertig" onPress={dismiss} />}>
        <View style={styles.center}>
          <Figure player={result.winner} />
          <View accessible accessibilityLiveRegion="polite" style={{ gap: 6 }}>
            {title(`${playerName(state, result.winner)} bekommt +1 Punkt`)}
            {text(
              result.lot
                ? `Beste Stadtführung nach Los. Gleichstand mit je ${result.count} ${result.count === 1 ? 'Stimme' : 'Stimmen'}.`
                : `Beste Stadtführung mit ${result.count} von ${PLAYER_COUNT} Stimmen.`,
            )}
          </View>
        </View>
      </Sheet>
    );
  }

  const voter = votes.length;
  const name = playerName(state, voter);
  const submit = () => {
    if (choice === undefined) return;
    const all = [...votes, choice];
    setVotes(all);
    setChoice(undefined);
    setReady(false);
    haptic.success();
    if (all.length < PLAYER_COUNT) return;
    const best = bestTour(all, Math.random());
    completeStep(partSteps(day, slot, 'tour')[0], { players: [best.winner] });
    setResult(best);
  };

  return (
    <Sheet
      title={`Abstimmen · ${voter + 1} von ${PLAYER_COUNT}`}
      close="Abbrechen"
      footer={ready ? <Button label="Abstimmen" disabled={choice === undefined} onPress={submit} /> : <Button label={`Ich bin ${name}`} onPress={() => setReady(true)} />}>
      {/* Ein versehentliches Wischen soll keine Stimmen verwerfen. */}
      <Stack.Screen options={{ gestureEnabled: voter === 0 }} />
      {ready ? (
        <View style={{ gap: 16, paddingTop: 16 }}>
          {title('Wer hat die beste falsche Stadtführung gemacht?')}
          <View style={styles.cards}>
            {everyone.map((p) => {
              const own = p === voter;
              const selected = p === choice;
              return (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  accessibilityLabel={playerName(state, p)}
                  accessibilityState={{ selected, disabled: own }}
                  disabled={own}
                  onPress={() => {
                    haptic.select();
                    setChoice(p);
                  }}
                  style={({ pressed }) => [styles.card, { backgroundColor: selected ? theme.accent : theme.card }, own && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.97 }] }]}>
                  <Avatar player={p} size={76} />
                  <Text numberOfLines={1} adjustsFontSizeToFit style={[type.headline, { color: selected ? theme.onAccent : theme.text }]}>
                    {own ? 'Du' : playerName(state, p)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Footnote>Für dich selbst kannst du nicht stimmen. Wer wen gewählt hat, verrät die App nicht.</Footnote>
        </View>
      ) : (
        <View style={styles.center}>
          {/* key: Die Figur springt bei jeder Person neu ins Bild. */}
          <Figure key={voter} player={voter} />
          {title(`Gebt das Handy an ${name}`)}
          {text(voter === 0 ? 'Schaut euch zuerst alle Aufnahmen an. Dann wählt jeder heimlich die beste Stadtführung.' : 'Wähl heimlich die beste Stadtführung.')}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingTop: 12 },
  text: { textAlign: 'center', maxWidth: 320, alignSelf: 'center' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48.3%', alignItems: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 10, borderRadius: 22, borderCurve: 'continuous' },
});
