import { useSQLiteContext } from 'expo-sqlite';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback, useEffect, useState } from 'react';

import { TabBarIcon } from '@/components/TabBarIcon';
import { getOrderStats } from '@/db/orders';
import { useTabBarScreenOptions } from '@/hooks/useTabBarScreenOptions';
import { subscribeToDataChanges } from '@/lib/events';

/** Employee bottom navigation (index.tsx is the Dashboard): Dashboard, Orders, Menu Management, Reviews, Profile. */
export default function EmployeeTabsLayout() {
  const db = useSQLiteContext();
  const [pending, setPending] = useState(0);
  const screenOptions = useTabBarScreenOptions();

  // Badge on the Orders tab = number of Pending orders waiting for a response.
  const loadPending = useCallback(() => {
    getOrderStats(db)
      .then((s) => setPending(s.pending))
      .catch(() => {});
  }, [db]);

  useEffect(() => {
    loadPending();
    return subscribeToDataChanges((topic) => {
      if (topic === 'orders') loadPending();
    });
  }, [loadPending]);

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Dashboard', tabBarIcon: ({ focused, color }) => <TabBarIcon name="grid" focused={focused} color={color} /> }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          tabBarBadge: pending > 0 ? pending : undefined,
          tabBarIcon: ({ focused, color }) => <TabBarIcon name="receipt" focused={focused} color={color} />,
        }}
      />
      <Tabs.Screen
        name="menu"
        options={{ title: 'Menu', tabBarIcon: ({ focused, color }) => <TabBarIcon name="restaurant" focused={focused} color={color} /> }}
      />
      <Tabs.Screen
        name="reviews"
        options={{ title: 'Reviews', tabBarIcon: ({ focused, color }) => <TabBarIcon name="chatbubbles" focused={focused} color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ focused, color }) => <TabBarIcon name="person-circle" focused={focused} color={color} /> }}
      />
    </Tabs>
  );
}
