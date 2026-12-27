import { Stack } from 'expo-router';

import { TabStack } from '../../../ui/components';

// Direkt aufgerufene Spielerseiten bekommen so trotzdem einen Weg zurück zur Übersicht.
export const unstable_settings = { initialRouteName: 'index' };

export default function Layout() {
  return (
    <TabStack title="Spieler">
      <Stack.Screen name="[id]" options={{ title: '', headerBackTitle: 'Spieler' }} />
    </TabStack>
  );
}
