import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, subtitle, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <AppText variant="heading">{title}</AppText>
        {subtitle ? <AppText variant="small">{subtitle}</AppText> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} style={styles.action} accessibilityRole="button">
          <AppText style={styles.actionText}>{actionLabel}</AppText>
          <Icon name="arrow-forward" size={14} color={colors.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginTop: spacing.xxl, marginBottom: spacing.md },
  flex: { flex: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 2 },
  actionText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.accent },
});
