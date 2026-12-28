import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Meldet die Standort-Aufgabe schon beim Start der App an, damit eine laufende Aufzeichnung weitergeht.
import '../race/store';
import { GameProvider } from '../store';
import { useTheme } from '../ui/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GameProvider>
        <Root />
      </GameProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const theme = useTheme();
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="challenge" options={{ presentation: 'modal' }} />
        <Stack.Screen name="mission" options={{ presentation: 'modal' }} />
        <Stack.Screen name="entry" options={{ presentation: 'modal' }} />
        <Stack.Screen name="map" options={{ presentation: 'modal' }} />
        <Stack.Screen name="quest" options={{ presentation: 'modal' }} />
        <Stack.Screen name="day-points" options={{ presentation: 'modal' }} />
        <Stack.Screen name="race" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="race-setup" options={{ presentation: 'modal' }} />
        <Stack.Screen name="race-place" options={{ presentation: 'modal', gestureEnabled: false }} />
      </Stack>
    </>
  );
}
