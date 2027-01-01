import { router } from 'expo-router';
import { View } from 'react-native';

import { playerName, pointsLabel, totalScore, type Appearance } from '../../../game/game';
import { useGame } from '../../../store';
import { Avatar } from '../../../ui/Avatar';
import { Card, Footnote, Page, Row, SectionTitle, Segments } from '../../../ui/components';
import { confirm } from '../../../ui/confirm';
import { PlayerGrid } from '../../../ui/PlayerGrid';
import { ThemeSettings } from '../../../ui/ThemeSettings';
import { useTheme } from '../../../ui/theme';

const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: 'auto', label: 'Automatisch' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
];

/** Spieler, Ansicht und Zurücksetzen. */
export default function SettingsScreen() {
  const { state, reset, setAppearance } = useGame();
  const theme = useTheme();
  return (
    <Page title="Einstellungen">
      <SectionTitle>Spieler</SectionTitle>
      <PlayerGrid
        pencil
        tiles={state.names.map((_, player) => ({ player, points: pointsLabel(totalScore(state.log, player)) }))}
        onPress={(player) => router.push({ pathname: '/settings/[id]', params: { id: player } })}
      />
      <Footnote>Tippt auf einen Avatar, um Name und Farbe zu ändern oder den Fortschritt zu sehen. Die Farben öffnen sich mit einem Tipp auf das Profilbild.</Footnote>

      <ThemeSettings />

      <SectionTitle>Ansicht</SectionTitle>
      <Segments
        options={APPEARANCES.map((a) => a.label)}
        value={APPEARANCES.findIndex((a) => a.value === state.appearance)}
        onChange={(i) => setAppearance(APPEARANCES[i].value)}
      />
      <Footnote>„Automatisch“ richtet sich nach der Einstellung eures iPhones.</Footnote>

      {state.pinResets.length > 0 && (
        <>
          <SectionTitle>Gelöschte PINs</SectionTitle>
          <Card inset={64}>
            {state.pinResets.map(({ player, at }) => (
              <Row
                key={`${player}-${at}`}
                title={playerName(state, player)}
                subtitle={new Date(at).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' })}
                leading={<Avatar player={player} size={36} />}
              />
            ))}
          </Card>
        </>
      )}

      <View style={{ height: 32 }} />
      <Card>
        <Row
          title="Spiel zurücksetzen"
          color={theme.thread}
          onPress={() =>
            confirm(
              'Spiel zurücksetzen?',
              'Alle Punkte, Tausche und erledigten Schritte sind dann weg. Namen, Farben, PINs, Themen und roter Faden bleiben. Die Missionen werden neu ausgelost.',
              'Zurücksetzen',
              reset,
            )
          }
        />
      </Card>
    </Page>
  );
}
