import { useCallback, useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_600SemiBold,
} from '@expo-google-fonts/lexend';
import {
  SofiaSansSemiCondensed_600SemiBold,
  SofiaSansSemiCondensed_700Bold,
} from '@expo-google-fonts/sofia-sans-semi-condensed';
import {
  SourceCodePro_600SemiBold,
  SourceCodePro_700Bold,
} from '@expo-google-fonts/source-code-pro';

import { Colors, Fonts, FontSizes, Radii, TouchTargets } from '@/constants/theme';
import { SettingsProvider, useSettings } from '@/context/settings-context';
import { initDatabase } from '@/db/client';
import { getSettings } from '@/db/settingsRepo';
import { configureTimerNotifications } from '@/services/timerService';
import type { UserSettings } from '@/types/workout';

SplashScreen.preventAutoHideAsync().catch(() => {});
configureTimerNotifications();

const PulseBalanceDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.primary,
    background: Colors.dark.surface,
    card: Colors.dark.surfaceContainer,
    text: Colors.dark.onSurface,
    border: Colors.dark.outlineVariant,
    notification: Colors.dark.primary,
  },
};

const PulseBalanceLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.primary,
    background: Colors.light.surface,
    card: Colors.light.surfaceContainer,
    text: Colors.light.onSurface,
    border: Colors.light.outlineVariant,
    notification: Colors.light.primary,
  },
};

function RootNavigator() {
  const { settings } = useSettings();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const inOnboarding = segments[0] === 'onboarding';
    if (!settings.onboardingDone && !inOnboarding) {
      router.replace('/onboarding');
    }
  }, [settings.onboardingDone, segments, router]);

  const isLight = settings.theme === 'light';
  const surfaceBg = isLight ? Colors.light.surface : Colors.dark.surface;

  return (
    <ThemeProvider value={isLight ? PulseBalanceLightTheme : PulseBalanceDarkTheme}>
      <StatusBar style={isLight ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: surfaceBg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen
          name="settings"
          options={{ headerShown: false, animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="workout/summary"
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    SofiaSansSemiCondensed_600SemiBold,
    SofiaSansSemiCondensed_700Bold,
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_600SemiBold,
    SourceCodePro_600SemiBold,
    SourceCodePro_700Bold,
  });

  const [initialSettings, setInitialSettings] = useState<UserSettings | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [bootAttempt, setBootAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    initDatabase()
      .then(() => getSettings())
      .then((loaded) => {
        if (active) {
          setInitialSettings(loaded);
        }
      })
      .catch((err) => {
        if (active) {
          setDbError(err instanceof Error ? err.message : 'Failed to initialize local database.');
        }
      });
    return () => {
      active = false;
    };
  }, [bootAttempt]);

  const handleRetryDb = useCallback(() => {
    setDbError(null);
    setBootAttempt((n) => n + 1);
  }, []);

  const appReady =
    (fontsLoaded || Boolean(fontError)) && (initialSettings !== null || dbError !== null);

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  if (dbError || !initialSettings) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Database Startup Issue</Text>
          <Text style={styles.errorMessage}>
            {dbError ?? 'Unable to load your local preferences.'}
          </Text>
          <Pressable
            onPress={handleRetryDb}
            style={({ pressed }) => [styles.retryBtn, { opacity: pressed ? 0.85 : 1 }]}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SettingsProvider initialSettings={initialSettings}>
        <RootNavigator />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorTitle: {
    fontFamily: Fonts.display,
    fontSize: FontSizes.headlineMd,
    color: Colors.dark.onSurface,
  },
  errorMessage: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.bodyMd,
    color: Colors.dark.onSurfaceVariant,
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: TouchTargets.minTap,
    paddingHorizontal: 28,
    borderRadius: Radii.full,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  retryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.labelLg,
    color: Colors.dark.onPrimary,
  },
});
