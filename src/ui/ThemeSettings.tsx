import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { themeInfo, TOPICS, type ThemeMode, type Topic } from '../game/themes';
import { useGame } from '../store';
import { Card, Footnote, Row, SectionTitle, Segments } from './components';
import { Symbol } from './Symbol';
import { useTheme } from './theme';
import { ThemeGrid, ThemeStrip } from './ThemePicker';

const MODES: { value: ThemeMode; label: string; text: string }[] = [
  { value: 'trip', label: 'Ganze Quest', text: 'Ein Thema gilt für alle Challenges und Sidequests.' },
  { value: 'challenge', label: 'Je Challenge', text: 'Tippt auf eine Challenge, um ihr Thema zu ändern.' },
  { value: 'player', label: 'Individuell', text: 'Wer dran ist, wählt jedes Mal selbst: vor der Mission, beim Tabuwort, bei der Stadtführung und bei jeder Sidequest.' },
];

/** Wer die Themen bestimmt und welche gelten. */
export function ThemeSettings() {
  const { state, setThemes } = useGame();
  const theme = useTheme();
  const { mode, trip, each } = state.themes;
  const [open, setOpen] = useState<Topic>();
  return (
    <>
      <SectionTitle>Themen</SectionTitle>
      <Segments options={MODES.map((m) => m.label)} value={MODES.findIndex((m) => m.value === mode)} onChange={(i) => setThemes({ mode: MODES[i].value })} />
      {mode === 'trip' && (
        <View style={{ marginTop: 12 }}>
          <ThemeGrid value={trip} onChange={(id) => setThemes({ trip: id })} />
        </View>
      )}
      {mode === 'challenge' && (
        <Card style={{ marginTop: 12 }}>
          {TOPICS.map(({ id, title }) => {
            const current = each[id] ?? 'mix';
            return (
              <View key={id}>
                <Row
                  title={title}
                  subtitle={themeInfo(current).title}
                  leading={<Symbol name={themeInfo(current).symbol} size={22} color={theme.accent} />}
                  trailing={<Symbol name={open === id ? 'chevron.up' : 'chevron.down'} size={13} color={theme.secondary} />}
                  onPress={() => setOpen(open === id ? undefined : id)}
                />
                {open === id && (
                  <View style={styles.strip}>
                    <ThemeStrip value={current} onChange={(next) => setThemes({ each: { ...each, [id]: next } })} />
                  </View>
                )}
              </View>
            );
          })}
        </Card>
      )}
      <Footnote>{MODES.find((m) => m.value === mode)!.text} Schon gezogene Missionen ändern sich nicht.</Footnote>
    </>
  );
}

const styles = StyleSheet.create({ strip: { paddingHorizontal: 16, paddingBottom: 14 } });
