import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { colors, fonts, radius, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  count?: number;
}

export function Chip({ label, selected = false, onPress, icon, count }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {icon ? <Icon name={icon} size={14} color={selected ? colors.white : colors.textMuted} /> : null}
      <AppText style={[styles.text, selected && styles.selectedText]}>{label}</AppText>
      {count != null ? (
        <AppText style={[styles.count, selected && styles.selectedCount]}>{count}</AppText>
      ) : null}
    </Pressable>
  );
}

interface ChipRowProps<T extends string | number> {
  options: { value: T; label: string; count?: number; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
}

/** Horizontally scrolling row of filter chips. */
export function ChipRow<T extends string | number>({ options, value, onChange }: ChipRowProps<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((o) => (
        <Chip
          key={String(o.value)}
          label={o.label}
          icon={o.icon}
          count={o.count}
          selected={o.value === value}
          onPress={() => onChange(o.value)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: spacing.xl, paddingVertical: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.text, borderColor: colors.text },
  text: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  selectedText: { color: colors.white },
  count: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.textMuted,
    backgroundColor: colors.backgroundAlt,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  selectedCount: { color: colors.text, backgroundColor: colors.white },
});
