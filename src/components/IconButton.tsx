import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, shadowSmall } from '../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  badge?: number;
  accessibilityLabel: string;
  dark?: boolean;
}

/** Round icon button, optionally with a small count badge (cart). */
export function IconButton({ icon, onPress, badge, accessibilityLabel, dark = false }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, dark && styles.dark, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${accessibilityLabel}, ${badge} items` : accessibilityLabel}
      hitSlop={6}
    >
      <Icon name={icon} size={21} color={dark ? colors.white : colors.text} />
      {badge && badge > 0 ? (
        <View style={styles.badge}>
          <AppText style={styles.badgeText}>{badge > 99 ? '99+' : badge}</AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadowSmall,
  },
  dark: { backgroundColor: colors.text, borderColor: colors.text },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: colors.white },
});
