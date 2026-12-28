import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { DAYS } from '../game/content';
import { isOpen, missionFor, playerName, PLAYER_COUNT, pointsLabel } from '../game/game';
import { partSteps } from '../game/plan';
import { useGame } from '../store';
import { Avatar } from '../ui/Avatar';
import { useNow } from '../ui/clock';
import { Button, dismiss, Sheet } from '../ui/components';
import { confirm } from '../ui/confirm';
import { Figure } from '../ui/Figure';
import { haptic } from '../ui/haptics';
import { PinSheet } from '../ui/PinSheet';
import { type, useTheme } from '../ui/theme';

/** So lange bleibt eine offene Mission sichtbar. */
const HIDE_AFTER_MS = 45_000;

const index = (value: string | undefined, count: number) => Math.max(0, Math.min(count - 1, Number(value) || 0));

export default function MissionScreen() {
  const { state, swap, setPin, completeStep } = useGame();
  const theme = useTheme();
  const now = useNow();
  const params = useLocalSearchParams<{ day: string; player: string }>();
  const day = index(params.day, DAYS.length);
  const player = index(params.player, PLAYER_COUNT);
  const name = playerName(state, player);
  const [open, setOpen] = useState(false);
  const [askPin, setAskPin] = useState(false);

  const hide = useCallback(() => {
    setOpen(false);
    setAskPin(false);
  }, []);

  // Beim Verlassen der App sofort verdecken, damit die Mission nicht im App-Umschalter steht.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => status !== 'active' && hide());
    return () => sub.remove();
  }, [hide]);

  // Startet um Mitternacht das echte Spiel, bleibt nichts aus dem Test offen.
  useEffect(hide, [state.phase, hide]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(hide, HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [open, hide]);

  if (!isOpen(state, day, now)) {
    return (
      <Sheet title="Geheimmission">
        <View style={styles.center}>
          <Text style={[type.title2, { color: theme.text }]}>Noch gesperrt</Text>
          <Text style={[type.body, styles.text, { color: theme.secondary }]}>
            Diese Mission öffnet am {DAYS[day].label} um Mitternacht.
          </Text>
        </View>
      </Sheet>
    );
  }

  const mission = missionFor(state, player, day);
  return (
    <Sheet
      title={`Geheimmission · ${DAYS[day].label}`}
      footer={
        open ? (
          <>
            <Button label="Verstecken" onPress={dismiss} />
            {state.swaps[player] === undefined && (
              <Button
                label="Mission tauschen"
                kind="secondary"
                onPress={() =>
                  confirm('Mission tauschen?', 'Das geht nur einmal pro Reise. Die Ersatzmission zählt 1 Punkt.', 'Tauschen', () =>
                    swap(player, day),
                  )
                }
              />
            )}
          </>
        ) : (
          <Button label="Mission öffnen" onPress={() => setAskPin(true)} />
        )
      }>
      <View style={styles.center}>
        {open ? <Avatar player={player} size={96} /> : <Figure player={player} />}
        {open ? (
          <View style={[styles.mission, { backgroundColor: theme.card }]}>
            <Text style={[type.headline, { color: theme.thread }]}>
              {pointsLabel(mission.points)}
              {mission.swapped ? ', getauscht' : ''}
            </Text>
            <Text style={[type.title2, { color: theme.text }]}>{mission.text}</Text>
          </View>
        ) : (
          <>
            <Text style={[type.title2, { color: theme.text }]}>Nur für {name}</Text>
            <Text style={[type.body, styles.text, { color: theme.secondary }]}>
              {state.pins[player] === undefined
                ? 'Beim ersten Mal legst du eine PIN fest. Danach öffnen sich deine Missionen nur noch damit.'
                : 'Schaut dir gerade niemand über die Schulter?'}
            </Text>
          </>
        )}
      </View>
      {askPin && (
        <PinSheet
          player={player}
          onCancel={() => setAskPin(false)}
          onUnlock={(newPin) => {
            if (newPin) setPin(player, newPin);
            const step = partSteps(day, 'mission', 'draw')[player];
            if (!state.done[step.id] || state.done[step.id].skipped) completeStep(step, {});
            haptic.open();
            setAskPin(false);
            setOpen(true);
          }}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingTop: 12 },
  text: { textAlign: 'center', maxWidth: 320 },
  mission: { alignSelf: 'stretch', padding: 22, gap: 8, marginTop: 12, borderRadius: 22, borderCurve: 'continuous' },
});
