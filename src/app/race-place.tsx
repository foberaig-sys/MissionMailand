import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapView } from '../race/MapView';
import type { MapHandle } from '../race/mapTypes';
import type { Marker } from '../race/page/messages';
import { teamName, type Place, type RaceSetup } from '../race/race';
import { searchPlaces, type FoundPlace } from '../race/search';
import { raceActions, useRace } from '../race/store';
import { Button, Card, dismiss, Footnote, Row, TextButton } from '../ui/components';
import { type, useTheme } from '../ui/theme';

/** Ort für Start oder Ziel: über die Adresssuche oder durch Tippen auf die Karte. */
export default function RacePlaceScreen() {
  const { setup } = useRace();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { slot = 'start' } = useLocalSearchParams<{ slot: string }>();
  /** Start und Zielpunkt gelten für beide Teams. */
  const shared = slot === 'start' || slot === 'finish' ? slot : null;
  const [teamIndex, stopIndex] = shared ? [-1, -1] : slot.split('-').map(Number);
  const [place, setPlace] = useState<Place | null>(shared ? setup[shared] : (setup.teams[teamIndex]?.stops[stopIndex] ?? null));
  const [text, setText] = useState('');
  const [results, setResults] = useState<FoundPlace[] | null>(null);
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle');
  const map = useRef<MapHandle>(null);

  const markers = useMemo<Marker[]>(
    () => (place ? [{ lon: place.lon, lat: place.lat, label: place.name || 'Hier', tone: slot === 'start' ? 'start' : 'target' }] : []),
    [place, slot],
  );

  const search = async () => {
    const query = text.trim();
    if (!query || status === 'busy') return;
    Keyboard.dismiss();
    setStatus('busy');
    try {
      setResults(await searchPlaces(query));
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  const choose = ({ name, lat, lon }: Place) => {
    setPlace({ name, lat, lon });
    setResults(null);
    // Erst nach dem Neuzeichnen kennt die Karte die neue Markierung.
    setTimeout(() => map.current?.send({ type: 'fit' }), 100);
  };

  const save = () => {
    if (!place) return;
    const value = { ...place, name: place.name.trim() };
    const next: RaceSetup =
      shared
        ? { ...setup, [shared]: value }
        : {
            ...setup,
            teams: setup.teams.map((t, i) =>
              i === teamIndex ? { ...t, stops: t.stops.map((s, n) => (n === stopIndex ? value : s)) } : t,
            ) as RaceSetup['teams'],
          };
    raceActions.setSetup(next);
    dismiss();
  };

  const input = [type.body, styles.input, { color: theme.text, backgroundColor: theme.fill }];
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.card }}>
      <View style={styles.header}>
        <Text accessibilityRole="header" numberOfLines={1} style={[type.headline, { color: theme.text, flex: 1 }]}>
          {slot === 'start' ? 'Startpunkt' : slot === 'finish' ? 'Zielpunkt' : `${teamName(setup, teamIndex)}: Station ${stopIndex + 1}`}
        </Text>
        <TextButton label="Abbrechen" onPress={dismiss} />
      </View>
      <View style={styles.search}>
        <TextInput
          accessibilityLabel="Adresse oder Ort suchen"
          autoCorrect={false}
          onChangeText={setText}
          onSubmitEditing={search}
          placeholder="Adresse oder Ort"
          placeholderTextColor={theme.secondary}
          returnKeyType="search"
          style={[input, { flex: 1, minWidth: 0 }]}
          value={text}
        />
        <Button label="Suchen" onPress={search} disabled={!text.trim() || status === 'busy'} />
      </View>
      <View style={{ flex: 1 }}>
        <MapView
          ref={map}
          markers={markers}
          route={NO_ROUTE}
          me={null}
          onReady={(m) => m.send({ type: 'fit' })}
          onMessage={(m) => m.type === 'tap' && setPlace((p) => ({ name: p?.name ?? '', lat: m.lat, lon: m.lon }))}
        />
        {(results || status !== 'idle') && (
          <View style={[styles.results, { backgroundColor: theme.background }]}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 12 }}>
              {status === 'busy' && <ActivityIndicator style={{ margin: 20 }} />}
              {status === 'failed' && <Footnote alert>Die Suche braucht Internet und hat nicht geklappt. Tippt stattdessen auf die Karte.</Footnote>}
              {status === 'idle' && results?.length === 0 && <Footnote>Nichts gefunden. Versucht einen anderen Namen oder tippt auf die Karte.</Footnote>}
              {status === 'idle' && results && results.length > 0 && (
                <Card>
                  {results.map((r, i) => (
                    <Row key={i} title={r.name} subtitle={r.detail} onPress={() => choose(r)} />
                  ))}
                </Card>
              )}
              {status !== 'busy' && (
                <Pressable
                  accessibilityRole="button"
                  style={styles.close}
                  onPress={() => {
                    setResults(null);
                    setStatus('idle');
                  }}>
                  <Text style={[type.headline, { color: theme.thread }]}>Zur Karte</Text>
                </Pressable>
              )}
            </ScrollView>
          </View>
        )}
      </View>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {place ? (
          <TextInput
            accessibilityLabel="Name des Orts"
            autoCorrect={false}
            maxLength={60}
            onChangeText={(name) => setPlace({ ...place, name })}
            placeholder="Name des Orts"
            placeholderTextColor={theme.secondary}
            returnKeyType="done"
            style={input}
            value={place.name}
          />
        ) : (
          <Text style={[type.subhead, { color: theme.secondary, textAlign: 'center' }]}>Sucht eine Adresse oder tippt auf die Karte.</Text>
        )}
        <Button label="Übernehmen" disabled={!place?.name.trim()} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}

const NO_ROUTE: [] = [];

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  input: { minHeight: 50, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 },
  results: { ...StyleSheet.absoluteFill },
  close: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
});
