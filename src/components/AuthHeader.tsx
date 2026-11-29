import { StyleSheet, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

interface AuthHeaderProps {
  badge: string;
  badgeIcon: IconName;
  title: string;
  subtitle: string;
  dark?: boolean;
}

/** Title block at the top of the login / register forms. */
export function AuthHeader({ badge, badgeIcon, title, subtitle, dark = false }: AuthHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.badge, dark && styles.badgeDark]}>
        <Icon name={badgeIcon} size={14} color={dark ? colors.white : colors.accentDark} />
        <AppText style={[styles.badgeText, dark && { color: colors.white }]}>{badge}</AppText>
      </View>
      <AppText variant="display" style={styles.title}>
        {title}
      </AppText>
      <AppText variant="body" color={colors.textMuted}>
        {subtitle}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: spacing.lg, marginBottom: spacing.xxl, gap: spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: spacing.sm,
  },
  badgeDark: { backgroundColor: colors.text },
  badgeText: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.accentDark },
  title: { fontSize: 32, lineHeight: 38 },
});
