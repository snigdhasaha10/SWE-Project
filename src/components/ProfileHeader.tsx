import { StyleSheet, View } from 'react-native';

import { formatDate, initials } from '../lib/format';
import { colors, fonts, radius, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface ProfileHeaderProps {
  name: string;
  phone: string;
  role: string;
  memberSince: number;
  dark?: boolean;
}

export function ProfileHeader({ name, phone, role, memberSince, dark = false }: ProfileHeaderProps) {
  return (
    <View style={[styles.card, dark && styles.dark]}>
      <View style={[styles.avatar, dark && styles.avatarDark]}>
        <AppText style={[styles.avatarText, dark && { color: colors.text }]}>{initials(name)}</AppText>
      </View>
      <AppText variant="heading" style={dark ? { color: colors.white } : undefined}>
        {name}
      </AppText>
      <View style={styles.roleTag}>
        <AppText style={styles.roleText}>{role.toUpperCase()}</AppText>
      </View>
      <View style={styles.metaRow}>
        <Icon name="call-outline" size={14} color={dark ? '#D8CFC3' : colors.textMuted} />
        <AppText variant="small" style={dark ? { color: '#D8CFC3' } : undefined}>
          {phone}
        </AppText>
      </View>
      <AppText variant="small" style={dark ? { color: '#B9AFA3' } : undefined}>
        Member since {formatDate(memberSince)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  dark: { backgroundColor: colors.text, borderColor: colors.text },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarDark: { backgroundColor: colors.backgroundAlt },
  avatarText: { fontFamily: fonts.display, fontSize: 28, color: colors.white },
  roleTag: { backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  roleText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: colors.accentDark },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
});
