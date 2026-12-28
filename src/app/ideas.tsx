import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ideaId, IDEAS, themeFor, type IdeaTopic, type ThemeId } from '../game/themes';
import { useGame } from '../store';
import { Card, Footnote, Row, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { ThemeStrip } from '../ui/ThemePicker';
import { useTheme } from '../ui/theme';

/** Vorschläge zum gemeinsamen Aussuchen: das verfluchte Objekt oder die Siegerehrung. */
export default function IdeasScreen() {
  const { state, setIdea } = useGame();
  const theme = useTheme();
  const params = useLocalSearchParams<{ topic: string }>();
  const topic: IdeaTopic = params.topic === 'final' ? 'final' : 'object';
  const fixed = themeFor(state.themes, topic);
  const [own, setOwn] = useState<ThemeId>(() => (state.ideas[topic]?.split('/')[0] as ThemeId | undefined) ?? 'mix');
  const shown = fixed ?? own;
  return (
    <Sheet title={topic === 'object' ? 'Verfluchtes Objekt' : 'Siegerehrung'}>
      {!fixed && <ThemeStrip value={own} onChange={setOwn} />}
      <View style={{ height: 14 }} />
      <Card>
        {IDEAS[topic][shown].map((idea, i) => {
          const id = ideaId(shown, i);
          const selected = state.ideas[topic] === id;
          return (
            <Row
              key={id}
              title={idea.title}
              subtitle={idea.text}
              selected={selected}
              trailing={selected && <Symbol name="checkmark" size={18} color={theme.accent} />}
              onPress={() => {
                haptic.select();
                setIdea(topic, selected ? undefined : id);
              }}
            />
          );
        })}
      </Card>
      <Footnote>
        {topic === 'object' ? 'Sucht gemeinsam eines aus. Es begleitet euch die ganze Reise. Ihr könnt natürlich auch ein eigenes nehmen.' : 'Sucht gemeinsam aus, wie ihr den Sieg feiert.'}
        {fixed ? ' Andere Themen findet ihr in den Einstellungen.' : ''}
      </Footnote>
    </Sheet>
  );
}
