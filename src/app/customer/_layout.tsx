import { Stack } from 'expo-router';

import { useSession } from '@/context/SessionContext';
import { colors } from '@/theme';

/**
 * Everything under /customer is only for logged-in customers.
 * Employees and logged-out users are sent back to the welcome screen.
 */
export default function CustomerLayout() {
  const { session } = useSession();
  // Second safety check (the root layout already blocks other roles).
  if (session?.role !== 'customer') return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pizza/[id]" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="order-placed/[id]" options={{ gestureEnabled: false, animation: 'fade' }} />
      <Stack.Screen name="order/[id]" />
      <Stack.Screen name="review/[pizzaId]" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="my-reviews" />
    </Stack>
  );
}
