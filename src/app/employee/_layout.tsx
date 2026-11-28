import { Stack } from 'expo-router';

import { useSession } from '@/context/SessionContext';
import { colors } from '@/theme';

/**
 * Everything under /employee is only for logged-in employees.
 * Customers (and logged-out users) can never open these screens.
 */
export default function EmployeeLayout() {
  const { session } = useSession();
  // Second safety check (the root layout already blocks other roles).
  if (session?.role !== 'employee') return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="order/[id]" />
      <Stack.Screen name="pizza-editor" options={{ animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
