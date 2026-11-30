import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '../theme';

/** Shared look for the customer and employee tab bars (height includes the phone's bottom safe area). */
export function useTabBarScreenOptions() {
  const insets = useSafeAreaInsets();
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      elevation: 0,
      height: 62 + insets.bottom,
      paddingTop: 6,
      paddingBottom: insets.bottom + 6,
    },
    tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.white, fontFamily: fonts.bold, fontSize: 10 },
    sceneStyle: { backgroundColor: colors.background },
  } as const;
}
