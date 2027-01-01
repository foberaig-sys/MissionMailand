import { router, Stack } from 'expo-router';
import { Children, Fragment, useRef, useState, type ComponentRef, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PLAYER_COUNT, playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { haptic } from './haptics';
import { Symbol } from './Symbol';
import { GUTTER, type, useTheme } from './theme';

/** Stapel eines Tabs. Die erste Seite zeigt ihren Titel selbst, siehe `Page`. */
export function TabStack({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerTintColor: theme.accent,
        headerTitleStyle: { color: theme.text },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: theme.background },
        contentStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      {children}
    </Stack>
  );
}

/** Höhe der Tableiste am iPhone, ohne den Rand darunter. */
const TAB_BAR = 50;
const PAGE_TOP = 8;
const PAGE_BOTTOM = 32;

/** Scrollende Seite. Mit `title` steht oben ein großer Titel, der beim Scrollen stehen bleibt. */
export function Page({ title, first, children }: PropsWithChildren<{
  title?: string;
  /** Füllt den sichtbaren Bereich über der Tableiste; der übrige Inhalt beginnt erst darunter. */
  first?: (height: number) => ReactNode;
}>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const [visible, setVisible] = useState(0);
  // Im Web liegt die Tableiste oben, am iPhone unten über dem Inhalt.
  const bar = Platform.OS === 'web' ? 0 : Math.max(insets.bottom, TAB_BAR + Math.min(insets.bottom, 34));
  return (
    // Umgekehrte Reihenfolge: iOS sucht die Scrollfläche als erstes Element, etwa für „Tab antippen = nach oben“.
    <View style={{ flex: 1, flexDirection: 'column-reverse', backgroundColor: theme.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onLayout={(e) => setVisible(e.nativeEvent.layout.height)}
        onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 4)}>
        {first && visible > 0 && first(visible - bar - PAGE_TOP - PAGE_BOTTOM)}
        {children}
      </ScrollView>
      {title && (
        <View style={[styles.pageTitle, { paddingTop: insets.top + 8, borderBottomColor: scrolled ? theme.separator : 'transparent' }]}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[type.largeTitle, { color: theme.text }]}>
            {title}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Seite mit mehreren Bereichen nebeneinander, zum Wischen oder Antippen. Titel und Auswahl bleiben oben stehen. */
export function PagedPage({ title, pages, start = 0 }: { title: string; pages: { label: string; content: ReactNode }[]; /** Bereich beim ersten Öffnen. */ start?: number }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const placed = useRef(false);
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(start);
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.pageTitle, { paddingTop: insets.top + 8, borderBottomWidth: 0 }]}>
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[type.largeTitle, { color: theme.text }]}>
          {title}
        </Text>
      </View>
      <View style={{ paddingHorizontal: GUTTER, paddingBottom: 12 }}>
        {/* Die Auswahl springt beim Antippen erst um, wenn die Seite dort ankommt. */}
        <Segments options={pages.map((p) => p.label)} value={index} onChange={(i) => pager.current?.scrollTo({ x: i * width, y: 0, animated: true })} />
      </View>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        style={{ flex: 1 }}
        onContentSizeChange={() => {
          if (placed.current) return;
          placed.current = true;
          pager.current?.scrollTo({ x: start * width, y: 0, animated: false });
        }}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const at = Math.max(0, Math.min(pages.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)));
          if (at !== index) setIndex(at);
        }}>
        {pages.map((page, i) => (
          // Was gerade nicht zu sehen ist, soll auch VoiceOver nicht vorlesen.
          <View key={page.label} style={{ width }} accessibilityElementsHidden={i !== index} aria-hidden={i !== index}>
            <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page}>
              {page.content}
            </ScrollView>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/** Blatt von unten: Titel, „Fertig“ und fester Fuß für die Hauptaktion. */
export function Sheet({ title, close = 'Fertig', footer, fullScreen, first, scroller, children }: PropsWithChildren<{
  title: string;
  close?: string;
  footer?: ReactNode;
  /** Reicht bis unter die Statusleiste und braucht deshalb oben Abstand. */
  fullScreen?: boolean;
  /** Füllt den sichtbaren Bereich ganz aus; der übrige Inhalt beginnt erst darunter. `showMore` blättert dorthin, `height` ist die Höhe des Bereichs. */
  first?: (showMore: () => void, height: number) => ReactNode;
  /** Zugriff auf den rollenden Bereich, etwa zum Mitrollen beim Ziehen. */
  scroller?: Pick<ScrollViewProps, 'scrollEnabled' | 'onScroll' | 'onLayout'> & { ref: Ref<ComponentRef<typeof ScrollView>> };
}>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [visible, setVisible] = useState(0);
  const [firstHeight, setFirstHeight] = useState(0);
  const room = visible - 8 - Math.max(insets.bottom, 16);
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[styles.sheetHeader, fullScreen && { paddingTop: insets.top + 8 }]}>
        <Text accessibilityRole="header" numberOfLines={1} style={[type.headline, { color: theme.text, flex: 1 }]}>
          {title}
        </Text>
        <TextButton label={close} onPress={dismiss} />
      </View>
      <ScrollView
        {...scroller}
        ref={scroller?.ref ?? scroll}
        scrollEventThrottle={16}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        onLayout={(e) => {
          setVisible(e.nativeEvent.layout.height);
          scroller?.onLayout?.(e);
        }}
        contentContainerStyle={[styles.page, { paddingTop: 8, paddingBottom: insets.bottom + 24 }]}>
        {first && (
          <View style={{ minHeight: room }} onLayout={(e) => setFirstHeight(e.nativeEvent.layout.height)}>
            {first(() => scroll.current?.scrollTo({ x: 0, y: firstHeight, animated: true }), room)}
          </View>
        )}
        {children}
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { borderTopColor: theme.separator, backgroundColor: theme.card, paddingBottom: insets.bottom + 12 }]}>
          {footer}
        </View>
      )}
    </View>
  );
}

/** Schließt das Blatt; ohne Vorgänger (Direktaufruf) geht es zur ersten Seite. */
export const dismiss = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function SectionTitle({ children, detail }: PropsWithChildren<{ detail?: string }>) {
  const theme = useTheme();
  return (
    <View style={styles.sectionTitle}>
      <Text accessibilityRole="header" style={[type.title2, { color: theme.text, flexShrink: 1 }]}>
        {children}
      </Text>
      {detail && <Text style={[type.subhead, { color: theme.secondary }]}>{detail}</Text>}
    </View>
  );
}

export function Footnote({ children, alert }: PropsWithChildren<{ alert?: boolean }>) {
  const theme = useTheme();
  return (
    <Text accessibilityRole={alert ? 'alert' : undefined} style={[type.footnote, styles.footnote, { color: alert ? theme.accent : theme.secondary }]}>
      {children}
    </Text>
  );
}

/** Weiße Karte; trennt ihre Zeilen mit Haarlinien wie eine iOS-Liste. */
export function Card({ children, inset = 16, style }: PropsWithChildren<{ inset?: number; style?: StyleProp<ViewStyle> }>) {
  const theme = useTheme();
  const rows = Children.toArray(children);
  return (
    <View style={[styles.card, { backgroundColor: theme.card }, style]}>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={{ height: StyleSheet.hairlineWidth, marginLeft: inset, backgroundColor: theme.separator }} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  selected?: boolean;
  color?: string;
  onPress?: () => void;
};

export function Row({ title, subtitle, leading, trailing, chevron, selected, color, onPress }: RowProps) {
  const theme = useTheme();
  const content = (
    <>
      {leading}
      <View style={styles.rowText}>
        <Text style={[type.body, { color: color ?? theme.text }]}>{title}</Text>
        {subtitle && <Text style={[type.footnote, { color: theme.secondary }]}>{subtitle}</Text>}
      </View>
      {trailing}
      {chevron && <Symbol name="chevron.right" size={13} color={theme.secondary} />}
    </>
  );
  if (!onPress) {
    return (
      <View accessible style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, (pressed || selected) && { backgroundColor: theme.fill }]}>
      {content}
    </Pressable>
  );
}

export function Points({ value, muted }: { value: string; muted?: boolean }) {
  const theme = useTheme();
  return <Text style={[type.number, { color: muted ? theme.secondary : theme.text }]}>{value}</Text>;
}

export function Button({ label, onPress, kind = 'primary', disabled, style }: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? theme.accent : theme.fill },
        disabled && { opacity: 0.4 },
        pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
        style,
      ]}>
      <Text style={[type.headline, { color: primary ? theme.onAccent : theme.text, textAlign: 'center' }]}>{label}</Text>
    </Pressable>
  );
}

export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress} style={({ pressed }) => [styles.textButton, pressed && { opacity: 0.4 }]}>
      <Text style={[type.headline, { color: theme.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function Segments({ options, value, onChange }: { options: string[]; value: number; onChange: (index: number) => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.segments, { backgroundColor: theme.fill }]}>
      {options.map((option, i) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityState={{ selected: i === value }}
          onPress={() => {
            haptic.select();
            onChange(i);
          }}
          style={[styles.segment, i === value && { backgroundColor: theme.accent }]}>
          <Text numberOfLines={1} style={[type.subhead, { fontWeight: '600', color: i === value ? theme.onAccent : theme.text }]}>
            {option}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Avatare zum Antippen. `badges` ersetzt den Haken, etwa durch den Platz auf dem Podest. */
export function PlayerPicker({ selected, onToggle, exclude, only, badges }: {
  selected: number[];
  onToggle: (player: number) => void;
  exclude?: number;
  only?: number[];
  badges?: boolean;
}) {
  const { state } = useGame();
  const theme = useTheme();
  const players = Array.from({ length: PLAYER_COUNT }, (_, i) => i).filter((p) => p !== exclude && (!only || only.includes(p)));
  return (
    <View style={styles.picker}>
      {players.map((player) => {
        const position = selected.indexOf(player);
        const active = position >= 0;
        return (
          <Pressable
            key={player}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${playerName(state, player)}${active && badges ? `, ${position + 1}. Platz` : ''}`}
            onPress={() => {
              haptic.select();
              onToggle(player);
            }}
            style={({ pressed }) => [styles.pick, pressed && { opacity: 0.6 }]}>
            <View style={[styles.ring, { borderColor: active ? theme.accent : 'transparent' }]}>
              <Avatar player={player} size={56} />
              {active && (
                <View style={[styles.badge, { backgroundColor: theme.accent, borderColor: theme.card }]}>
                  {badges ? (
                    <Text allowFontScaling={false} style={[type.caption, { fontWeight: '700', color: theme.onAccent }]}>{position + 1}</Text>
                  ) : (
                    <Symbol name="checkmark" size={11} color={theme.onAccent} />
                  )}
                </View>
              )}
            </View>
            <Text numberOfLines={1} style={[type.footnote, { color: theme.text, fontWeight: active ? '600' : '400' }]}>
              {playerName(state, player)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Nummerierte Anleitung. */
export function HowTo({ steps }: { steps: readonly string[] }) {
  const theme = useTheme();
  return (
    <View style={styles.howTo}>
      {steps.map((text, i) => (
        <View key={text} style={styles.howToRow}>
          <Text style={[type.headline, styles.howToNumber, { color: theme.accent }]}>{i + 1}</Text>
          <Text style={[type.body, { color: theme.text, flex: 1 }]}>{text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: GUTTER, paddingTop: PAGE_TOP, paddingBottom: PAGE_BOTTOM },
  pageTitle: { paddingHorizontal: GUTTER + 4, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: GUTTER + 4, paddingTop: 14, paddingBottom: 4 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: GUTTER, paddingTop: 12, gap: 8 },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 28, marginBottom: 10, paddingHorizontal: 4 },
  footnote: { marginTop: 8, paddingHorizontal: 16 },
  card: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 9 },
  rowText: { flex: 1, gap: 1 },
  button: { minHeight: 50, borderRadius: 25, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  textButton: { minHeight: 44, justifyContent: 'center' },
  segments: { flexDirection: 'row', borderRadius: 22, padding: 3 },
  segment: { flex: 1, minHeight: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  picker: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 14, paddingHorizontal: 8, rowGap: 14 },
  pick: { width: '33.33%', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  ring: { borderWidth: 3, borderRadius: 34, padding: 3 },
  badge: { position: 'absolute', right: -3, bottom: -3, width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  howTo: { padding: 16, gap: 12 },
  howToRow: { flexDirection: 'row', gap: 10 },
  howToNumber: { width: 18, textAlign: 'center' },
});
