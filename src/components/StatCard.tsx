import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, radius, shadowSmall, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: IconName;
  tint: string;
  tintBg: string;
  onPress?: () => void;
}

export function StatCard({ label, value, icon, tint, tintBg, onPress }: StatCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={[styles.iconBox, { backgroundColor: tintBg }]}>
        <Icon name={icon} size={18} color={tint} />
      </View>
      <AppText style={styles.value}>{value}</AppText>
      <AppText variant="small" numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
    ...shadowSmall,
  },
  iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  value: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: colors.text },
});
