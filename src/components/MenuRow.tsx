import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

interface MenuRowProps {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}

/** A settings-style list row with an icon and a chevron. */
export function MenuRow({ icon, label, detail, onPress, danger = false, last = false }: MenuRowProps) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && styles.border, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
    >
      <View style={[styles.iconBox, danger && { backgroundColor: colors.dangerSoft }]}>
        <Icon name={icon} size={18} color={danger ? colors.danger : colors.accentDark} />
      </View>
      <AppText style={[styles.label, { color }]}>{label}</AppText>
      {detail ? <AppText variant="small">{detail}</AppText> : null}
      {!danger ? <Icon name="chevron-forward" size={18} color={colors.textMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  border: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1, fontFamily: fonts.semibold, fontSize: 15 },
});
