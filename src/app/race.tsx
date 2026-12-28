import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isOpen } from '../game/game';
import { MapView } from '../race/MapView';
import type { MapHandle } from '../race/mapTypes';
import type { Marker, VideoData } from '../race/page/messages';
import * as race from '../race/race';
import { ROUTES, START_OFFSET_MS } from '../race/routes';
import { raceActions, useRace, useSimulation } from '../race/store';
import { hasVideo, saveVideo, shareVideo } from '../race/videoFile';
import { useGame } from '../store';
import { Avatar, AVATAR_COLORS } from '../ui/Avatar';
import { faceFor } from '../ui/avatars';
import { useNow } from '../ui/clock';
import { Button, Card, dismiss, Footnote, Row, SectionTitle, Segments, Sheet, TextButton } from '../ui/components';
import { confirm } from '../ui/confirm';
import { haptic } from '../ui/haptics';
import { Symbol } from '../ui/Symbol';
import { type, useTheme } from '../ui/theme';

/** Uhrzeit für laufende Anzeigen. Gerechnet wird immer mit gespeicherten Zeitpunkten. */
function useTick(active: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

export default function RaceScreen() {
  const { state } = useGame();
  const { loaded, run } = useRace();
  // Ein Lauf aus dem Testmodus verschwindet mit dem Beginn des echten Spiels.
  const outdated = run?.phase === 'test' && state.phase === 'real';
  useEffect(() => {
    if (outdated) raceActions.clearRun();
  }, [outdated]);
  if (!loaded || outdated) return null;
  return run ? <Game run={run} /> : <Lobby />;
}

/** Vor dem Start: Team dieses Handys, Standort und Startknopf. */
function Lobby() {
  const { state } = useGame();
  const { setup } = useRace();
  const theme = useTheme();
  const now = useNow();
  const [team, setTeam] = useState<0 | 1>(0);
  const [location, setLocation] = useState<'unknown' | 'granted' | 'denied' | 'skipped'>('unknown');
  const complete = race.teamsComplete(setup);
  const day = state.plan.findIndex((kinds) => kinds.includes('race'));
  const playable = day >= 0 && isOpen(state, day, now);

  useEffect(() => {
    // Wer schon einmal zugestimmt hat, wird nicht noch einmal gefragt.
    Location.getForegroundPermissionsAsync().then(
      (p) => p.granted && setLocation('granted'),
      () => undefined,
    );
  }, []);

  const ask = async () => {
    const permission = await Location.requestForegroundPermissionsAsync().catch(() => null);
    setLocation(permission?.granted ? 'granted' : 'denied');
  };

  const start = (simulated: boolean) => {
    haptic.open();
    void raceActions.start({ phase: state.phase, team, gps: simulated || location === 'granted', simulated });
  };

  return (
    <Sheet
      title="The Race"
      close="Schließen"
      fullScreen
      footer={
        complete && playable && location !== 'unknown' && location !== 'denied' ? (
          <>
            <Text style={[type.subhead, { color: theme.secondary, textAlign: 'center' }]}>
              Start: {ROUTES[team].start.name}. Drückt beide gleichzeitig.
              {START_OFFSET_MS[team] !== 0 && ` Eure Uhr beginnt bei ${race.formatTime(START_OFFSET_MS[team])}.`}
            </Text>
            <Button label="Start" style={styles.big} onPress={() => start(false)} />
          </>
        ) : undefined
      }>
      <SectionTitle>1. Wer spielt mit wem?</SectionTitle>
      <Card>
        <Row
          title={complete ? `${race.teamName(setup, 0)} gegen ${race.teamName(setup, 1)}` : 'Teams festlegen'}
          subtitle={complete ? 'Namen und Personen ändern' : 'Jedes Team braucht genau 3 Personen'}
          leading={<Symbol name={complete ? 'checkmark.circle.fill' : 'pencil.circle.fill'} size={26} color={theme.thread} />}
          chevron
          onPress={() => router.push('/race-setup')}
        />
      </Card>

      {complete && (
        <>
          <SectionTitle>2. Welches Team hat dieses Handy?</SectionTitle>
          <Segments options={race.TEAM_LABELS} value={team} onChange={(i) => setTeam(i as 0 | 1)} />
          {setup.teams[team].name.trim() !== '' && (
            <Text style={[type.headline, { color: theme.text, textAlign: 'center', marginTop: 12 }]}>{race.teamName(setup, team)}</Text>
          )}
          <View style={styles.people}>
            {setup.teams[team].players.map((p) => (
              <View key={p} style={styles.person}>
                <Avatar player={p} size={56} />
                <Text numberOfLines={1} style={[type.footnote, { color: theme.text }]}>
                  {race.personName(setup, state.names, p)}
                </Text>
              </View>
            ))}
          </View>

          <SectionTitle>3. Standort</SectionTitle>
          <Card>
            <View style={styles.block}>
              {location === 'granted' ? (
                <Text style={[type.body, { color: theme.text }]}>Bereit. Der Weg wird auch bei gesperrtem Handy aufgezeichnet.</Text>
              ) : location === 'skipped' ? (
                <Text style={[type.body, { color: theme.text }]}>Ihr spielt ohne Standort. Uhr und Ziele funktionieren, der Weg fehlt später im Video.</Text>
              ) : location === 'denied' ? (
                <Text style={[type.body, { color: theme.text }]}>
                  Der Standort ist nicht erlaubt. Ihr könnt ihn in den Einstellungen einschalten oder ohne ihn spielen.
                </Text>
              ) : (
                <Text style={[type.body, { color: theme.text }]}>
                  Die App zeichnet damit euren Weg und prüft, ob ihr am Ziel seid. Alles bleibt auf diesem Handy. Wählt gleich „Beim Verwenden der
                  App erlauben“ und lasst „Genauer Standort“ an.
                </Text>
              )}
              {location === 'unknown' && <Button label="Standort erlauben" onPress={ask} />}
              {(location === 'denied' || location === 'skipped') && Platform.OS !== 'web' && (
                <Button label="Einstellungen öffnen" kind="secondary" onPress={() => void Linking.openSettings()} />
              )}
              {location === 'denied' && <Button label="Noch einmal prüfen" kind="secondary" onPress={ask} />}
              {(location === 'unknown' || location === 'denied') && (
                <Button label="Ohne Standort spielen" kind="secondary" onPress={() => setLocation('skipped')} />
              )}
            </View>
          </Card>
          {!playable && <Footnote>{day < 0 ? 'The Race steht gerade nicht im roten Faden.' : 'Starten könnt ihr am Spieltag.'} Ausprobieren geht schon jetzt.</Footnote>}

          <SectionTitle>Ausprobieren</SectionTitle>
          <Button label="Mit simuliertem Weg testen" kind="secondary" onPress={() => start(true)} />
          <Footnote>Fährt erfundene Orte in je 20 Sekunden ab, damit eure echten Ziele geheim bleiben. Die Pausen dauern dabei nur 10 Sekunden.</Footnote>
        </>
      )}
    </Sheet>
  );
}

const openRoute = (target: race.Place) =>
  // Öffnet die Google-Maps-App, falls installiert, sonst den Browser.
  void Linking.openURL(
    `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lon}&travelmode=transit`,
  ).catch(() => undefined);

/** Rückfrage mit freundlicher statt roter Bestätigung. */
function ask(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Zurück', style: 'cancel' },
    { text: action, onPress: onConfirm },
  ]);
}

function Game({ run }: { run: race.Run }) {
  const { state } = useGame();
  const { setup, track, last, trackingFailed, saveFailed } = useRace();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const map = useRef<MapHandle>(null);
  const [following, setFollowing] = useState(false);
  const now = useTick(!race.finished(run) || race.stageOf(run, Date.now()).kind !== 'result');
  const stage = race.stageOf(run, now);
  const { start, targets: stops } = race.routeOf(run);
  const name = (player: number) => race.personName(setup, state.names, player);
  useSimulation();

  // Bildschirm wach halten, solange die Uhr läuft.
  const running = !race.finished(run);
  useEffect(() => {
    if (!running) return;
    void activateKeepAwakeAsync('race').catch(() => undefined);
    return () => void deactivateKeepAwake('race').catch(() => undefined);
  }, [running]);

  // Spätere Ziele bleiben verborgen, bis sie an der Reihe sind.
  const known = stage.kind === 'travel' ? stage.index + 1 : run.arrivals.length;
  const arrived = run.arrivals.length;
  const markers = useMemo<Marker[]>(
    () => [
      { lon: start.lon, lat: start.lat, label: 'Start', tone: 'start' },
      // Die Orte liegen nah beieinander: Erreichte zeigen nur ihre Nummer, damit sich nichts überdeckt.
      ...stops.slice(0, known).map((s, i): Marker =>
        i < arrived
          ? { lon: s.lon, lat: s.lat, label: i < race.STOP_COUNT ? `${i + 1}` : 'Ziel', tone: 'done' }
          : { lon: s.lon, lat: s.lat, label: s.name, tone: 'target' },
      ),
    ],
    [start, stops, known, arrived],
  );
  const route = useMemo(() => race.segments(track, run.simulated), [track, run.simulated]);
  const me = useMemo(() => (last && running ? { coord: [last[2], last[1]] as race.Coord, accuracy: last[3] } : null), [last, running]);

  // Neues Ziel oder Ergebnis: passenden Ausschnitt zeigen.
  const result = stage.kind === 'result';
  useEffect(() => {
    const timer = setTimeout(() => map.current?.send({ type: 'fit' }), 150);
    return () => clearTimeout(timer);
  }, [known, result]);

  const video = useVideo(run, setup, track, name, map);

  const target = stage.kind === 'travel' ? stops[stage.index] : null;
  const distance = target && race.distanceTo(target, last, now);
  const vague = run.gps && last !== null && last[3] > race.MAX_ACCURACY_M;

  const arrive = () => {
    if (stage.kind !== 'travel') return;
    const { index } = stage;
    const go = (forced: boolean) => {
      raceActions.arrive(index, distance, forced);
      haptic.success();
    };
    if (distance !== null && distance > race.ARRIVAL_RADIUS_M) {
      ask('Seid ihr wirklich da?', `Laut GPS sind es noch ${race.formatDistance(distance)}. Das wird im Ergebnis vermerkt.`, 'Trotzdem angekommen', () => go(true));
    } else go(false);
  };

  const quit = () =>
    confirm('Spiel abbrechen?', 'Zeit und Weg dieses Laufs werden gelöscht. Die Teams bleiben.', 'Abbrechen und löschen', raceActions.clearRun);

  const round = (label: string, icon: React.ComponentProps<typeof Symbol>['name'], onPress: () => void, active = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { backgroundColor: active ? theme.sun : theme.card }, pressed && { opacity: 0.6 }]}>
      <Symbol name={icon} size={20} color={active ? theme.onSun : theme.text} />
    </Pressable>
  );

  const time = race.formatTime(race.totalTime(run, now));
  const busy = video.progress !== null;
  return (
    <View style={{ flex: 1, backgroundColor: theme.card }}>
      <View style={{ flex: 1 }}>
        <MapView
          ref={map}
          markers={markers}
          route={route}
          me={me}
          onReady={(m) => m.send({ type: 'fit' })}
          onMessage={(m) => (m.type === 'moved' ? setFollowing(false) : video.onMessage(m))}
        />
        {!busy && (
          <>
            <View style={[styles.left, { top: insets.top + 8 }]}>{round('Schließen', 'xmark', dismiss)}</View>
            <View style={[styles.right, { top: insets.top + 8 }]}>
              {round('Alles zeigen', 'arrow.up.left.and.arrow.down.right', () => {
                setFollowing(false);
                map.current?.send({ type: 'fit' });
              })}
              {me &&
                round('Auf Standort zentrieren', 'location.fill', () => {
                  setFollowing(true);
                  map.current?.send({ type: 'follow' });
                }, following)}
            </View>
          </>
        )}
        {stage.kind === 'countdown' && (
          <View style={[styles.cover, { backgroundColor: theme.sun }]}>
            <Text accessibilityLiveRegion="polite" allowFontScaling={false} style={[styles.countdown, { color: theme.onSun }]}>
              {Math.ceil(stage.left / 1000)}
            </Text>
          </View>
        )}
        {stage.kind === 'guide' && (
          <View style={[styles.cover, { backgroundColor: '#000000B0' }]}>
            <View accessibilityViewIsModal style={[styles.window, { backgroundColor: theme.card }]}>
              <Avatar player={run.guides[stage.index]} size={88} />
              <Text style={[type.title2, { color: theme.text, textAlign: 'center' }]}>
                {name(run.guides[stage.index])} muss jetzt eine falsche Stadtführung aufnehmen!
              </Text>
              <Text style={[type.body, { color: theme.secondary, textAlign: 'center' }]}>Mindestens 1 Minute, mit der normalen Kamera.</Text>
              {stage.recorded ? (
                <Text style={[type.headline, { color: theme.text, textAlign: 'center' }]}>
                  {stage.index === race.STOP_COUNT - 1 ? 'Der Zielort' : 'Die nächste Station'} erscheint in {race.formatTime(stage.pauseLeft + 999)}
                </Text>
              ) : (
                <Button
                  label="Fertig"
                  style={[styles.big, { alignSelf: 'stretch' }]}
                  onPress={() => {
                    raceActions.finishRecording(stage.index);
                    haptic.select();
                  }}
                />
              )}
            </View>
          </View>
        )}
      </View>

      {busy ? (
        <View style={[styles.panel, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={[type.headline, { color: theme.text, textAlign: 'center' }]}>Video wird erstellt: {Math.round(video.progress! * 100)} %</Text>
          <View style={[styles.bar, { backgroundColor: theme.fill }]}>
            <View style={[styles.bar, { width: `${video.progress! * 100}%`, backgroundColor: theme.thread }]} />
          </View>
          <Text style={[type.footnote, { color: theme.secondary, textAlign: 'center' }]}>Lasst die App so lange offen.</Text>
        </View>
      ) : stage.kind === 'result' ? (
        <Result run={run} name={name} video={video} />
      ) : (
        <View style={[styles.panel, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.clock}>
            <Text allowFontScaling={false} style={[styles.time, { color: theme.text }]}>
              {time}
            </Text>
            <Text style={[type.subhead, { color: theme.secondary, flex: 1, textAlign: 'right' }]}>
              {stage.kind === 'guide'
                ? stage.pauseLeft > 0
                  ? `Pause noch ${race.formatTime(stage.pauseLeft + 999)}`
                  : 'Die Uhr läuft wieder!'
                : stage.kind === 'travel'
                  ? stage.index < race.STOP_COUNT
                    ? `Station ${stage.index + 1} von ${race.STOP_COUNT}`
                    : 'Zielort für beide Teams'
                  : 'Gleich geht es los'}
            </Text>
          </View>
          {target && (
            <>
              <View>
                <Text style={[type.title2, { color: theme.text }]}>{target.name}</Text>
                <Text style={[type.body, { color: theme.secondary }]}>
                  {distance !== null ? `Noch ${race.formatDistance(distance)} Luftlinie` : run.gps ? 'Entfernung unbekannt, gerade kein GPS' : 'Ohne Standort'}
                </Text>
              </View>
              <Button label="Angekommen" style={styles.big} onPress={arrive} />
              <Button label="Route öffnen" kind="secondary" onPress={() => openRoute(target)} />
            </>
          )}
          {vague && <Footnote>Der Standort ist sehr ungenau. In der U-Bahn ist das normal. Sonst prüft in den Einstellungen „Genauer Standort“.</Footnote>}
          {trackingFailed && <Footnote alert>Der Weg wird nicht aufgezeichnet, weil der Standort fehlt. Das Spiel läuft normal weiter.</Footnote>}
          {saveFailed && <Footnote alert>Speichern fehlgeschlagen. Beendet die App nicht und prüft den freien Speicher.</Footnote>}
          <View style={{ alignItems: 'center' }}>
            <TextButton label="Spiel abbrechen" onPress={quit} />
          </View>
        </View>
      )}
    </View>
  );
}

/** „, Startwert −2:00“, falls die Uhr dieses Teams nicht bei null begann. */
const offsetNote = (run: race.Run) => (race.startOffset(run) ? `, Startwert ${race.formatTime(race.startOffset(run))}` : '');

type Video = ReturnType<typeof useVideo>;

/** Lässt die Kartenseite das Video rechnen und legt es auf dem Handy ab. */
function useVideo(run: race.Run, setup: race.RaceSetup, track: race.TrackPoint[], name: (p: number) => string, map: React.RefObject<MapHandle | null>) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(() => {
    try {
      return hasVideo();
    } catch {
      return false;
    }
  });
  const chunks = useRef<string[]>([]);
  const busy = progress !== null;

  useEffect(() => {
    if (!busy) return;
    void activateKeepAwakeAsync('video').catch(() => undefined);
    return () => void deactivateKeepAwake('video').catch(() => undefined);
  }, [busy]);

  const share = () => shareVideo().catch(() => setError('Das Teilen-Menü ließ sich nicht öffnen.'));

  const create = () => {
    const end = run.arrivals[race.LEG_COUNT - 1].at;
    const legs = race.legTimes(run, end);
    const { start, targets } = race.routeOf(run);
    const paths = race.legSegments(run, track);
    const { players } = setup.teams[run.team];
    const data: VideoData = {
      faces: players.map((p) => ({ initial: name(p).slice(0, 1).toUpperCase(), color: AVATAR_COLORS[p], image: faceFor(name(p)) })),
      team: race.teamName(setup, run.team),
      total: race.formatTime(race.totalTime(run, end)),
      totalNote: `Gesamtzeit ohne Aufnahmen${offsetNote(run)}`,
      start: { name: start.name, coord: [start.lon, start.lat] },
      stops: targets.map((stop, i) => ({
        name: stop.name,
        time: race.formatTime(legs[i]),
        guide: i < race.STOP_COUNT ? { name: name(run.guides[i]), face: players.indexOf(run.guides[i]) } : undefined,
        coord: [stop.lon, stop.lat],
        segments: paths[i],
      })),
      ...(Platform.OS === 'web' && (globalThis as any).TEST_VIDEO_CODEC ? { codec: (globalThis as any).TEST_VIDEO_CODEC } : {}),
    };
    chunks.current = [];
    setError('');
    setProgress(0);
    map.current?.send({ type: 'video', data });
  };

  const onMessage = async (message: { type: string; value?: number; data?: string; message?: string }) => {
    if (message.type === 'progress') setProgress((p) => (p === null ? p : message.value!));
    else if (message.type === 'chunk') chunks.current.push(message.data!);
    else if (message.type === 'done') {
      try {
        await saveVideo(chunks.current);
        chunks.current = [];
        setReady(true);
        haptic.success();
      } catch {
        setError('Das Video ließ sich nicht speichern. Ist genug Speicher frei?');
      }
      setProgress(null);
    } else if (message.type === 'error' && busy) {
      setError(message.message!);
      setProgress(null);
    }
  };

  return { progress, error, ready, create, share, onMessage };
}

function Result({ run, name, video }: { run: race.Run; name: (p: number) => string; video: Video }) {
  const { setup } = useRace();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const end = run.arrivals[race.LEG_COUNT - 1].at;
  const legs = race.legTimes(run, end);
  const stops = race.routeOf(run).targets;

  const note = ({ forced, distance }: race.Arrival) =>
    forced ? `, laut GPS ${race.formatDistance(distance!)} entfernt` : distance === null ? ', ohne GPS bestätigt' : '';

  return (
    <ScrollView style={styles.result} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: insets.bottom + 24 }}>
      <Text style={[type.headline, { color: theme.secondary, textAlign: 'center' }]}>{race.teamName(setup, run.team)}</Text>
      <Text accessibilityLabel={`Gesamtzeit ${race.formatTime(race.totalTime(run, end))}`} allowFontScaling={false} style={[styles.total, { color: theme.text }]}>
        {race.formatTime(race.totalTime(run, end))}
      </Text>
      <Text style={[type.footnote, { color: theme.secondary, textAlign: 'center', marginBottom: 8 }]}>Ohne Aufnahmepausen{offsetNote(run)}</Text>
      <Text style={[type.headline, { color: theme.text, textAlign: 'center' }]}>
        Vergleicht eure Zeiten. Jede Person im schnelleren Team bekommt +1 Punkt.
      </Text>
      <View style={{ gap: 10, marginTop: 18 }}>
        {video.ready ? (
          <>
            <Button label="Video sichern oder teilen" onPress={() => void video.share()} />
            <Button label="Video neu erstellen" kind="secondary" onPress={video.create} />
          </>
        ) : (
          <Button label="Video erstellen" onPress={video.create} />
        )}
      </View>
      {video.error !== '' && <Footnote alert>{video.error}</Footnote>}
      <Card inset={64} style={{ marginTop: 18, backgroundColor: theme.background }}>
        {stops.map((stop, i) => (
          <Row
            key={i}
            title={stop.name}
            subtitle={`${i < race.STOP_COUNT ? `Führung: ${name(run.guides[i])}` : 'Zielort'}${note(run.arrivals[i])}`}
            leading={
              i < race.STOP_COUNT ? (
                <Avatar player={run.guides[i]} size={36} />
              ) : (
                <View style={styles.flag}>
                  <Symbol name="flag.checkered" size={24} color={theme.thread} />
                </View>
              )
            }
            trailing={<Text style={[type.number, { color: theme.text }]}>{race.formatTime(legs[i])}</Text>}
          />
        ))}
      </Card>
      <View style={{ alignItems: 'center', marginTop: 10 }}>
        <TextButton
          label="Spieldaten löschen"
          onPress={() =>
            confirm(
              'Habt ihr das Video schon gesichert?',
              'Zeiten, Weg und Video werden von diesem Handy gelöscht. Danach lässt sich kein Video mehr erstellen.',
              'Alles löschen',
              raceActions.clearRun,
            )
          }
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  big: { minHeight: 60, borderRadius: 30 },
  people: { flexDirection: 'row', marginTop: 14 },
  person: { flex: 1, alignItems: 'center', gap: 4 },
  block: { padding: 16, gap: 10 },
  left: { position: 'absolute', left: 14 },
  right: { position: 'absolute', right: 14, gap: 10 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0, 0, 0, 0.25)' },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 20 },
  countdown: { fontSize: 200, fontWeight: '800' },
  window: { alignSelf: 'stretch', alignItems: 'center', gap: 14, padding: 22, borderRadius: 28, borderCurve: 'continuous' },
  panel: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  clock: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  time: { fontSize: 48, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  total: { fontSize: 76, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -2, textAlign: 'center' },
  result: { maxHeight: '58%', flexGrow: 0 },
  flag: { width: 36, alignItems: 'center' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
});
