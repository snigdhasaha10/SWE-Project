import { StyleSheet, View } from 'react-native';

import { formatPrice } from '../lib/format';
import { colors, fonts, spacing } from '../theme';
import { AppText } from './AppText';

interface PriceRowProps {
  label: string;
  amount: number;
  total?: boolean;
  note?: string;
}

export function PriceRow({ label, amount, total = false, note }: PriceRowProps) {
  return (
    <View style={[styles.row, total && styles.totalRow]}>
      <View style={styles.flex}>
        <AppText style={total ? styles.totalLabel : styles.label}>{label}</AppText>
        {note ? <AppText variant="small">{note}</AppText> : null}
      </View>
      <AppText style={total ? styles.totalValue : styles.value}>{amount === 0 && !total ? 'Free' : formatPrice(amount)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  totalRow: {
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderStyle: 'dashed',
  },
  flex: { flex: 1 },
  label: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  value: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  totalLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  totalValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
});
