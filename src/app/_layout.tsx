import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Meldet die Standort-Aufgabe schon beim Start der App an, damit eine laufende Aufzeichnung weitergeht.
import '../race/store';
import { GameProvider, useGame } from '../store';
import { Intro } from '../ui/Intro';
import { useDark, useTheme } from '../ui/theme';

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
  const dark = useDark();
  const { appearance } = useGame().state;
  const [intro, setIntro] = useState(true);
  // Damit auch Tableiste, Dialoge und Tastatur der gewählten Ansicht folgen.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(appearance === 'auto' ? 'unspecified' : appearance);
  }, [appearance]);
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {/* statusBarStyle: Ganzseitige Blätter richten sich nicht nach <StatusBar>. */}
      <Stack screenOptions={{ headerShown: false, statusBarStyle: dark ? 'light' : 'dark', contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="challenge" options={{ presentation: 'modal' }} />
        <Stack.Screen name="mission" options={{ presentation: 'modal' }} />
        <Stack.Screen name="plan" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="word" options={{ presentation: 'modal' }} />
        <Stack.Screen name="tour" options={{ presentation: 'modal' }} />
        <Stack.Screen name="entry" options={{ presentation: 'modal' }} />
        <Stack.Screen name="quest" options={{ presentation: 'modal' }} />
        <Stack.Screen name="game" options={{ presentation: 'fullScreenModal', gestureEnabled: false, statusBarStyle: 'light' }} />
        <Stack.Screen name="ideas" options={{ presentation: 'modal' }} />
        <Stack.Screen name="day-points" options={{ presentation: 'modal' }} />
        <Stack.Screen name="race" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="race-setup" options={{ presentation: 'modal' }} />
        <Stack.Screen name="race-course" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack>
      {intro && <Intro onDone={() => setIntro(false)} />}
    </>
  );
}
