import { Tabs } from 'expo-router/js-tabs';

import { TabBarIcon } from '@/components/TabBarIcon';
import { useCart } from '@/context/CartContext';
import { useTabBarScreenOptions } from '@/hooks/useTabBarScreenOptions';

/** Customer bottom navigation (index.tsx is Home): Home, Menu, Cart, My Orders, Profile. */
export default function CustomerTabsLayout() {
  const { itemCount } = useCart();
  const screenOptions = useTabBarScreenOptions();

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ focused, color }) => <TabBarIcon name="home" focused={focused} color={color} /> }}
      />
      <Tabs.Screen
        name="menu"
        options={{ title: 'Menu', tabBarIcon: ({ focused, color }) => <TabBarIcon name="pizza" focused={focused} color={color} /> }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarIcon: ({ focused, color }) => <TabBarIcon name="bag-handle" focused={focused} color={color} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{ title: 'My Orders', tabBarIcon: ({ focused, color }) => <TabBarIcon name="receipt" focused={focused} color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ focused, color }) => <TabBarIcon name="person-circle" focused={focused} color={color} /> }}
      />
    </Tabs>
  );
}
