import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { DAYS } from '../../game/content';
import { currentDay, isOpen, missionFor, playerName, pointsLabel } from '../../game/game';
import { useGame } from '../../store';
import { Button, Picker, Screen } from '../../ui/components';
import { confirm } from '../../ui/confirm';
import { haptic } from '../../ui/haptics';
import { PAPER, type, useTheme } from '../../ui/theme';
import { Ticket } from '../../ui/Ticket';

/** So lange bleibt eine offene Mission sichtbar. */
const HIDE_AFTER_MS = 45_000;

export default function MissionScreen() {
  const { state, swap } = useGame();
  const theme = useTheme();
  const [now, setNow] = useState(() => new Date());
  const today = currentDay(now);
  const [day, setDay] = useState(today);
  const [player, setPlayer] = useState(-1);
  const [open, setOpen] = useState(false);

  const hide = useCallback(() => {
    setOpen(false);
    setPlayer(-1);
  }, []);

  // Um Mitternacht springt die Auswahl auf den neuen Tag.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    setDay(today);
    hide();
  }, [today, hide]);

  // Beim Verlassen der App sofort verdecken, damit die Mission nicht im App-Umschalter steht.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') setNow(new Date());
      else hide();
    });
    return () => sub.remove();
  }, [hide]);
  // Ebenso beim Wechsel auf einen anderen Tab.
  useFocusEffect(useCallback(() => hide, [hide]));

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(hide, HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [open, hide]);

  const text = { color: PAPER.text };

  function renderTicket() {
    if (player < 0) {
      return (
        <>
          <Text style={[type.mission, text]}>Wer steigt ein?</Text>
          <Text style={[type.body, text, styles.gap]}>Tippe oben auf deinen Namen.</Text>
        </>
      );
    }
    if (!isOpen(day, now)) {
      return (
        <>
          <Text style={[type.mission, text]}>Noch gesperrt</Text>
          <Text style={[type.body, text, styles.gap]}>Diese Mission öffnet am {DAYS[day].label} um Mitternacht.</Text>
        </>
      );
    }
    if (!open) {
      return (
        <>
          <Text style={[type.mission, text]}>Nur für {playerName(state, player)}</Text>
          <Text style={[type.body, text, styles.gap]}>Schaut dir gerade niemand über die Schulter?</Text>
          <Button
            label="Mission öffnen"
            color={theme.onSun}
            style={styles.gap}
            onPress={() => {
              haptic.open();
              setOpen(true);
            }}
          />
        </>
      );
    }
    const mission = missionFor(state, player, day);
    return (
      <>
        <Text style={[type.strong, { color: PAPER.red }]}>
          {pointsLabel(mission.points)}
          {mission.swapped ? ', getauscht' : ''}
        </Text>
        <Text style={[type.mission, text, { marginTop: 6 }]}>{mission.text}</Text>
        <View style={[styles.actions, styles.gap]}>
          <Button label="Verstecken" color={theme.onSun} onPress={hide} />
          {state.swaps[player] === undefined && (
            <Button
              label="Tauschen"
              color={theme.onSun}
              kind="outline"
              onPress={() =>
                confirm(
                  'Mission tauschen?',
                  'Das geht nur einmal pro Reise. Die Ersatzmission zählt 1 Punkt.',
                  'Tauschen',
                  () => swap(player, day),
                )
              }
            />
          )}
        </View>
      </>
    );
  }

  return (
    <Screen title="Mission Mailand" sun>
      <Text style={[type.body, { color: theme.onSun, marginBottom: 14 }]}>
        Wähle Tag und Namen, nimm das Handy zu dir und öffne deinen Fahrschein allein.
      </Text>
      <Picker
        label="Tag"
        columns={3}
        color={theme.onSun}
        options={DAYS.map((d) => d.label)}
        value={day}
        onChange={(i) => {
          haptic.select();
          hide();
          setDay(i);
        }}
      />
      <View style={{ height: 12 }} />
      <Picker
        label="Name"
        columns={2}
        color={theme.onSun}
        options={state.names.map((_, i) => playerName(state, i))}
        value={player}
        onChange={(i) => {
          haptic.select();
          setOpen(false);
          setPlayer(i);
        }}
      />
      <Ticket behind={theme.sun}>{renderTicket()}</Ticket>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { marginTop: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
