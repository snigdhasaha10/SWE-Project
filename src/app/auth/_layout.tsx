import { Stack } from 'expo-router';

import { useSession } from '@/context/SessionContext';
import { colors } from '@/theme';

/**
 * Login and registration screens (only reachable while logged out).
 * After a successful login the root layout moves the user to their dashboard.
 */
export default function AuthLayout() {
  const { session } = useSession();
  if (session) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="customer-login" />
      <Stack.Screen name="customer-register" />
      <Stack.Screen name="employee-login" />
      <Stack.Screen name="employee-register" />
    </Stack>
  );
}
