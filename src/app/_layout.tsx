// Must be the first import: lets bcryptjs use the phone's secure random generator.
import '@/lib/cryptoSetup';

import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { PlayfairDisplay_800ExtraBold } from '@expo-google-fonts/playfair-display/800ExtraBold';
import { useFonts } from 'expo-font';
import { ErrorBoundaryProps, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ToastProvider } from '@/components/Toast';
import { DATABASE_NAME } from '@/config';
import { CartProvider } from '@/context/CartContext';
import { SessionProvider, useSession } from '@/context/SessionContext';
import { initializeDatabase } from '@/db/schema';
import { colors, spacing } from '@/theme';

// Keep the splash screen visible until fonts, database and saved login are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    PlayfairDisplay_700Bold,
    PlayfairDisplay_800ExtraBold,
  });

  // If fonts fail to load we still start the app with system fonts.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initializeDatabase}>
        <SessionProvider>
          <CartProvider>
            <ToastProvider>
              <RootNavigator />
            </ToastProvider>
          </CartProvider>
        </SessionProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

/**
 * Role-based navigation. Stack.Protected only lets each group open for the right person:
 *  - logged out  -> welcome + login/register screens
 *  - customer    -> /customer/... screens only
 *  - employee    -> /employee/... screens only
 * When someone logs in or out, Expo Router removes the screens they may no longer
 * see and moves them to the first screen they are allowed to see.
 */
function RootNavigator() {
  const { isRestoring, session } = useSession();

  useEffect(() => {
    if (!isRestoring) SplashScreen.hideAsync().catch(() => {});
  }, [isRestoring]);

  if (isRestoring) return null;

  const role = session?.role ?? null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Protected guard={role === null}>
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="auth" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'customer'}>
        <Stack.Screen name="customer" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={role === 'employee'}>
        <Stack.Screen name="employee" options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Shown instead of a crash if something unexpected fails (for example the database cannot open). */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <View style={styles.errorContainer}>
      <View style={styles.errorIcon}>
        <Icon name="warning-outline" size={34} color={colors.danger} />
      </View>
      <AppText variant="title" align="center">
        Something went wrong
      </AppText>
      <AppText variant="small" align="center" style={styles.errorText}>
        {error?.message || 'The app hit an unexpected problem.'}
      </AppText>
      <Button title="Try again" icon="refresh" onPress={retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  errorIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: { maxWidth: 300, marginBottom: spacing.md },
});
