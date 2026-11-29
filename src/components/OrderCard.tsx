import { StyleSheet, View } from 'react-native';

import { formatDateString, formatPrice, formatTimeString } from '../lib/format';
import { colors, fonts, spacing } from '../theme';
import type { OrderSummary } from '../types';
import { AppText } from './AppText';
import { Card } from './Card';
import { Icon } from './Icon';
import { StatusBadge } from './StatusBadge';

interface OrderCardProps {
  order: OrderSummary;
  onPress: () => void;
  /** Employee view shows who placed the order. */
  showCustomer?: boolean;
}

export function OrderCard({ order, onPress, showCustomer = false }: OrderCardProps) {
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={`Order ${order.orderCode}, ${order.status}`}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="caption">ORDER ID</AppText>
          <AppText style={styles.code}>{order.orderCode}</AppText>
        </View>
        <StatusBadge status={order.status} />
      </View>

      <View style={styles.metaRow}>
        <Icon name="calendar-outline" size={14} color={colors.textMuted} />
        <AppText variant="small">{formatDateString(order.orderDate)}</AppText>
        <View style={styles.dot} />
        <Icon name="time-outline" size={14} color={colors.textMuted} />
        <AppText variant="small">{formatTimeString(order.orderTime)}</AppText>
      </View>

      {showCustomer ? (
        <View style={styles.customerRow}>
          <Icon name="person-circle-outline" size={18} color={colors.accent} />
          <AppText style={styles.customerName} numberOfLines={1}>
            {order.customerName}
          </AppText>
          <AppText variant="small">{order.customerPhone}</AppText>
        </View>
      ) : null}

      <View style={styles.items}>
        {order.items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <AppText style={styles.qty}>{item.quantity}×</AppText>
            <AppText style={styles.itemName} numberOfLines={1}>
              {item.pizzaName}
            </AppText>
            <AppText variant="small">
              {item.sizeLabel} · {item.diameterInches}"
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <AppText variant="small">
          {itemCount} pizza{itemCount === 1 ? '' : 's'} · {order.paymentMethod}
        </AppText>
        <AppText style={styles.total}>{formatPrice(order.total)}</AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md, gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  flex: { flex: 1 },
  code: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, letterSpacing: 0.5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textMuted, marginHorizontal: 4 },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  customerName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  items: { gap: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qty: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent, minWidth: 26 },
  itemName: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  total: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
});
