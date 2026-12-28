import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapView } from '../race/MapView';
import type { MapHandle } from '../race/mapTypes';
import type { Marker } from '../race/page/messages';
import * as race from '../race/race';
import { searchPlaces } from '../race/search';
import { raceActions, setupOf, useRace } from '../race/store';
import { Button, dismiss, Row, Segments, TextButton } from '../ui/components';
import { haptic } from '../ui/haptics';
import { RaceArt } from '../ui/RaceArt';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

/** Welcher Ort gerade gesetzt wird: Start, Ziel oder eine Station des gewählten Teams. */
type Spot = 'start' | 'finish' | number;

/** Eigene Route: Orte auf der Karte antippen oder suchen. */
export default function RaceCourseScreen() {
  const { race: id = '1/race' } = useLocalSearchParams<{ race?: string }>();
  const setup = setupOf(useRace(), id);
  const course = race.courseOf(setup);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const map = useRef<MapHandle>(null);
  const [team, setTeam] = useState<0 | 1>(0);
  const stops = course.stops[team];
  const [spot, setSpot] = useState<Spot>(() => nextOpen(course, 0) ?? 0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Awaited<ReturnType<typeof searchPlaces>> | null>(null);
  const [searching, setSearching] = useState(false);
  const [problem, setProblem] = useState('');

  const at = (s: Spot) => (typeof s === 'number' ? stops[s] : course[s]);
  const place = at(spot);
  const missing = race.missingPlaces(course);
  const save = (next: race.Course) => raceActions.setSetup(id, { ...setup, course: next });
  const put = (s: Spot, value: race.Place | null): race.Course =>
    typeof s === 'number'
      ? { ...course, stops: course.stops.map((list, t) => (t === team ? list.map((p, i) => (i === s ? value : p)) : list)) as race.Course['stops'] }
      : { ...course, [s]: value };

  const choose = (value: race.Place) => {
    const fresh = !place;
    const next = put(spot, value);
    save(next);
    haptic.success();
    // Beim ersten Setzen geht es gleich mit dem nächsten offenen Ort weiter.
    const open = fresh ? nextOpen(next, team) : null;
    if (open !== null) setSpot(open);
  };

  const select = (s: Spot) => {
    haptic.select();
    setSpot(s);
    const p = at(s);
    if (p) map.current?.send({ type: 'show-place', coord: [p.lon, p.lat] });
  };

  const search = async () => {
    if (!query.trim() || searching) return;
    setSearching(true);
    setProblem('');
    try {
      const list = await searchPlaces(query);
      setResults(list);
      if (!list.length) setProblem('Nichts gefunden. Versucht es mit einem anderen Namen oder tippt auf die Karte.');
    } catch {
      setProblem('Die Suche klappt gerade nicht. Tippt den Ort stattdessen auf der Karte an.');
    }
    setSearching(false);
  };
  const clearSearch = () => {
    setQuery('');
    setResults(null);
    setProblem('');
  };

  const markers = useMemo<Marker[]>(() => {
    const pin = (p: race.Place | null, label: string, tone: Marker['tone'], active: boolean): Marker[] =>
      p ? [{ lon: p.lon, lat: p.lat, label, tone, ...(active ? { active } : {}) }] : [];
    return [
      ...pin(course.start, '', 'start', spot === 'start'),
      ...stops.flatMap((p, i) => pin(p, `${i + 1}`, 'done', spot === i)),
      ...pin(course.finish, '', 'finish', spot === 'finish'),
    ];
  }, [course, stops, spot]);
  const route = useMemo(() => [], []);

  const title = spot === 'start' ? 'Start für beide Teams' : spot === 'finish' ? 'Ziel für beide Teams' : `${race.teamName(setup, team)}, Station ${spot + 1}`;

  const chip = (s: Spot, content: React.ReactNode, label: string) => {
    const active = s === spot;
    return (
      <Pressable
        key={s}
        accessibilityRole="button"
        accessibilityLabel={`${label}${at(s) ? ', gesetzt' : ', offen'}`}
        accessibilityState={{ selected: active }}
        onPress={() => select(s)}
        style={({ pressed }) => [styles.chip, { backgroundColor: theme.fill, borderColor: active ? theme.thread : 'transparent' }, pressed && { opacity: 0.6 }]}>
        {content}
        {at(s) && (
          <View style={[styles.check, { backgroundColor: theme.thread, borderColor: theme.card }]}>
            <Symbol name="checkmark" size={9} color={theme.card} />
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.card }}>
      <View style={{ flex: 1 }}>
        <MapView
          ref={map}
          markers={markers}
          route={route}
          me={null}
          onReady={(m) => {
            m.send({ type: 'fit' });
            m.send({ type: 'pick' });
          }}
          onMessage={(m) => m.type === 'picked' && choose({ name: m.name, lon: m.coord[0], lat: m.coord[1] })}
        />
        <View style={[styles.top, { top: insets.top + 8 }]}>
          <View style={[styles.search, { backgroundColor: theme.card }]}>
            <Symbol name="magnifyingglass" size={18} color={theme.secondary} />
            <TextInput
              accessibilityLabel="Ort suchen"
              autoCorrect={false}
              onChangeText={setQuery}
              onSubmitEditing={() => void search()}
              placeholder="Ort suchen"
              placeholderTextColor={theme.secondary}
              returnKeyType="search"
              style={[type.body, styles.searchInput, { color: theme.text }]}
              value={query}
            />
            {searching ? (
              <ActivityIndicator />
            ) : (
              (query !== '' || results) && (
                <Pressable accessibilityRole="button" accessibilityLabel="Suche leeren" hitSlop={12} onPress={clearSearch}>
                  <Symbol name="xmark.circle.fill" size={20} color={theme.secondary} />
                </Pressable>
              )
            )}
          </View>
          {(problem !== '' || (results && results.length > 0)) && (
            <ScrollView keyboardShouldPersistTaps="handled" style={[styles.results, { backgroundColor: theme.card }]}>
              {problem !== '' && <Text style={[type.subhead, { color: theme.secondary, padding: 14 }]}>{problem}</Text>}
              {problem === '' &&
                results?.map((r, i) => (
                  <Row
                    key={i}
                    title={r.name}
                    subtitle={r.detail}
                    onPress={() => {
                      choose({ name: r.name, lat: r.lat, lon: r.lon });
                      map.current?.send({ type: 'show-place', coord: [r.lon, r.lat] });
                      clearSearch();
                    }}
                  />
                ))}
            </ScrollView>
          )}
        </View>
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + 12 }]}>
        <Segments options={race.TEAM_LABELS} value={team} onChange={(i) => {
            setTeam(i as 0 | 1);
            if (typeof spot === 'number') setSpot(nextOpen(course, i as 0 | 1) ?? 0);
          }} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chip('start', <RaceArt kind="start" size={34} />, 'Start')}
          {stops.map((_, i) => chip(i, <Text style={[type.title2, { color: theme.text }]}>{i + 1}</Text>, `Station ${i + 1}`))}
          {stops.length < race.MAX_STOPS && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Station hinzufügen"
              onPress={() => {
                save(race.withStopCount(course, stops.length + 1));
                setSpot(stops.length);
                haptic.select();
              }}
              style={({ pressed }) => [styles.chip, { borderColor: theme.separator, borderStyle: 'dashed' }, pressed && { opacity: 0.6 }]}>
              <Symbol name="plus" size={20} color={theme.thread} />
            </Pressable>
          )}
          {chip('finish', <RaceArt kind="finish" size={34} />, 'Ziel')}
        </ScrollView>
        <View style={styles.titleLine}>
          <Text style={[type.headline, { color: theme.text, flex: 1 }]}>{title}</Text>
          {typeof spot === 'number' && stops.length > 1 && (
            <TextButton
              label="Entfernen"
              onPress={() => {
                save(race.withoutStop(course, spot));
                setSpot(Math.min(spot, stops.length - 2));
              }}
            />
          )}
        </View>
        {place ? (
          <TextInput
            accessibilityLabel="Name des Orts"
            autoCorrect={false}
            maxLength={60}
            onChangeText={(name) => save(put(spot, { ...place, name }))}
            placeholder="Name des Orts"
            placeholderTextColor={theme.secondary}
            returnKeyType="done"
            style={[type.body, styles.input, { color: theme.text, backgroundColor: theme.background }]}
            value={place.name}
          />
        ) : (
          <View style={[styles.input, { justifyContent: 'center', backgroundColor: theme.background }]}>
            <Text style={[type.body, { color: theme.secondary }]}>Tippt auf die Karte oder sucht oben.</Text>
          </View>
        )}
        <Button label={missing ? `Später weitermachen (${missing} offen)` : 'Route fertig'} kind={missing ? 'secondary' : 'primary'} onPress={dismiss} />
      </View>
    </KeyboardAvoidingView>
  );
}

/** Nächster noch nicht gesetzter Ort, erst die gemeinsamen, dann die des Teams. */
function nextOpen(course: race.Course, team: 0 | 1): Spot | null {
  if (!course.start) return 'start';
  const stop = course.stops[team].findIndex((p) => !p);
  if (stop >= 0) return stop;
  return course.finish ? null : 'finish';
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 14, right: 14, gap: 8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, boxShadow: '0 2px 10px rgba(0, 0, 0, 0.25)' },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 12 },
  results: { maxHeight: 260, borderRadius: 20, borderCurve: 'continuous', boxShadow: '0 2px 10px rgba(0, 0, 0, 0.25)' },
  panel: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  chips: { gap: 10, paddingVertical: 4, paddingHorizontal: 2 },
  chip: { width: 54, height: 54, borderRadius: 27, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  input: { minHeight: 48, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 },
});
