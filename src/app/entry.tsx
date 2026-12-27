import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CATEGORIES, DAYS, EVENTS } from '../game/content';
import { effectOf, getEvent, playerName, signed } from '../game/game';
import { nextStep } from '../game/plan';
import { useGame } from '../store';
import { Button, Card, dismiss, PlayerPicker, Row, SectionTitle, Segments, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

/** Punkte von Hand eintragen: Tag, wer, wofür. */
export default function EntryScreen() {
  const { state, addEntry } = useGame();
  const theme = useTheme();
  const [day, setDay] = useState(() => {
    const guide = nextStep(state, new Date());
    return guide.status === 'step' ? guide.step.day : guide.status === 'wait' ? guide.day - 1 : DAYS.length - 1;
  });
  const [player, setPlayer] = useState(-1);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const event = selected ? getEvent(selected) : null;
  const effect = selected && player >= 0 ? effectOf(state.log, player, selected) : null;

  let hint = 'Wähle eine Person und wofür es Punkte gibt.';
  if (event && effect !== null) {
    const category = CATEGORIES.find((c) => c.id === event.category);
    hint =
      effect === event.points
        ? `${playerName(state, player)} bekommt ${signed(effect)}.`
        : `${category?.name}: Maximum für ${playerName(state, player)} erreicht. Gezählt: ${signed(effect)} statt ${signed(event.points)}.`;
  }

  const save = () => {
    if (!selected || player < 0 || saving) return;
    setSaving(true);
    addEntry(player, selected, day);
    haptic.success();
    dismiss();
  };

  return (
    <Sheet
      title="Punkte eintragen"
      close="Abbrechen"
      footer={
        <>
          <Text accessibilityLiveRegion="polite" style={[type.footnote, styles.hint, { color: theme.secondary }]}>
            {hint}
          </Text>
          <Button label="Eintragen" disabled={effect === null || saving} onPress={save} />
        </>
      }>
      <Segments options={DAYS.map((d) => d.label)} value={day} onChange={setDay} />
      <SectionTitle>Wer?</SectionTitle>
      <Card>
        <PlayerPicker selected={player < 0 ? [] : [player]} onToggle={setPlayer} />
      </Card>
      {CATEGORIES.map((category) => (
        <View key={category.id}>
          <SectionTitle>{category.title}</SectionTitle>
          <Card>
            {EVENTS.filter((e) => e.category === category.id).map((e) => (
              <Row
                key={e.id}
                title={`${e.label} (${signed(e.points)})`}
                selected={e.id === selected}
                trailing={e.id === selected && <Symbol name="checkmark" size={17} color={theme.thread} />}
                onPress={() => {
                  haptic.select();
                  setSelected(e.id);
                }}
              />
            ))}
          </Card>
        </View>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({ hint: { textAlign: 'center' } });
