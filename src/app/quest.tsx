import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { questsFor, SIDEQUESTS } from '../game/sidequests';
import { themeFor, type ThemeId } from '../game/themes';
import { useGame } from '../store';
import { Button, Segments, Sheet } from '../ui/components';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { ThemeStrip } from '../ui/ThemePicker';
import { GUTTER, type, useDark, useTheme } from '../ui/theme';

const GAP = 12;
/** So weit schaut die nächste Karte ins Bild, damit man das Wischen erkennt. */
const PEEK = 18;

/** Babyblau auf hellem, kräftiges Blau auf dunklem Hintergrund. */
const CARDS = { light: { color: '#A9D6F5', on: '#000000' }, dark: { color: '#1467D8', on: '#FFFFFF' } };

/** Eine Sidequest: ihre Fragen als große Karteikarten zum Durchwischen und Herzeigen. */
export default function QuestScreen() {
  const { state, toggleQuest, setLanguage } = useGame();
  const theme = useTheme();
  const CARD = CARDS[useDark() ? 'dark' : 'light'];
  const window = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = SIDEQUESTS.find((g) => g.id === id) ?? SIDEQUESTS[0];
  const fixed = themeFor(state.themes, group.id);
  const [own, setOwn] = useState<ThemeId>('mix');
  const topic = fixed ?? own;
  const quests = questsFor(group.id, topic);
  const firstOpen = (list: typeof quests) => Math.max(0, list.findIndex((q) => !state.side.includes(q.id)));
  // Beginnt bei der ersten offenen Frage.
  const [first, setFirst] = useState(() => firstOpen(quests));
  const [index, setIndex] = useState(first);
  const deck = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const placed = useRef(false);

  const width = window.width - 2 * (GUTTER + PEEK);
  const step = width + GAP;
  const height = Math.max(300, Math.min(480, window.height * 0.5));
  const quest = quests[index];
  const done = state.side.includes(quest.id);
  const { language } = state;

  return (
    <Sheet
      title={group.title}
      footer={
        <Button
          label={done ? 'Wieder offen' : 'Erledigt'}
          kind={done ? 'secondary' : 'primary'}
          onPress={() => {
            toggleQuest(quest.id);
            if (done) return;
            haptic.success();
            if (index < quests.length - 1) deck.current?.scrollTo({ x: (index + 1) * step, y: 0, animated: true });
          }}
        />
      }>
      <Segments options={['Italienisch', 'Englisch']} value={language === 'it' ? 0 : 1} onChange={(i) => setLanguage(i ? 'en' : 'it')} />
      {!fixed && (
        <View style={{ marginTop: 12 }}>
          <ThemeStrip
            value={own}
            onChange={(id) => {
              const start = firstOpen(questsFor(group.id, id));
              placed.current = false;
              setOwn(id);
              setFirst(start);
              setIndex(start);
            }}
          />
        </View>
      )}
      {/* key: Jedes Thema bekommt einen frischen Stapel, der bei seiner ersten offenen Frage beginnt. */}
      <ScrollView
        key={topic}
        ref={deck}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        disableIntervalMomentum
        snapToInterval={step}
        onContentSizeChange={() => {
          if (placed.current) return;
          placed.current = true;
          deck.current?.scrollTo({ x: first * step, y: 0, animated: false });
        }}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const at = Math.max(0, Math.min(quests.length - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
          if (at === index) return;
          haptic.select();
          setIndex(at);
        }}
        style={styles.deck}
        contentContainerStyle={{ paddingHorizontal: GUTTER + PEEK, gap: GAP }}>
        {quests.map((q, i) => (
          <View key={q.id} accessible style={[styles.card, { width, minHeight: height, backgroundColor: CARD.color }]}>
            <View style={styles.top}>
              <Text style={[type.subhead, { color: CARD.on, fontWeight: '600' }]}>
                {i + 1} von {quests.length}
              </Text>
              {state.side.includes(q.id) && <Symbol name="checkmark.circle.fill" size={26} color={CARD.on} />}
            </View>
            <Text accessibilityLanguage={language} maxFontSizeMultiplier={1.3} style={[type.largeTitle, styles.question, { color: CARD.on }]}>
              {q[language]}
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={[type.headline, { color: CARD.on }]}>
              {q.text}
            </Text>
          </View>
        ))}
      </ScrollView>
      <Text style={[type.body, styles.how, { color: theme.secondary }]}>{group.how}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  deck: { marginHorizontal: -GUTTER, marginTop: 18, flexGrow: 0 },
  card: { padding: 24, gap: 14, borderRadius: 28, borderCurve: 'continuous' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 },
  question: { flex: 1, paddingTop: 12 },
  how: { paddingHorizontal: 4, marginTop: 18, textAlign: 'center' },
});
