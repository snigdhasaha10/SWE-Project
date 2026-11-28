import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { LoadingView } from '@/components/LoadingView';
import { Screen } from '@/components/Screen';
import { StatusBadge } from '@/components/StatusBadge';
import { useCustomer } from '@/context/SessionContext';
import { getOrderDetail } from '@/db/orders';
import { useLiveData } from '@/hooks/useLiveData';
import { firstName, formatDateString, formatPrice, formatTimeString } from '@/lib/format';
import { colors, fonts, spacing } from '@/theme';

/** Shown right after "Place Order". */
export default function OrderPlacedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { data: order, loading } = useLiveData(() => getOrderDetail(db, orderId, customer.id), ['orders'], [orderId]);

  if (loading) return <LoadingView />;
  if (!order) {
    return (
      <Screen>
        <EmptyState icon="receipt-outline" title="Order not found" actionLabel="Go home" onAction={() => router.dismissTo('/customer')} />
      </Screen>
    );
  }

  const pizzas = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <Screen
      backgroundColor={colors.backgroundAlt}
      footer={
        <View style={styles.footer}>
          <Button title="Track this order" icon="navigate-outline" size="lg" fullWidth onPress={() => router.replace(`/customer/order/${order.id}`)} />
          <Button title="Back to home" variant="outline" fullWidth onPress={() => router.dismissTo('/customer')} />
        </View>
      }
    >
      <View style={styles.top}>
        <View style={styles.checkOuter}>
          <View style={styles.checkInner}>
            <Icon name="checkmark" size={44} color={colors.white} />
          </View>
        </View>
        <AppText variant="title" align="center">
          Order placed!
        </AppText>
        <AppText variant="body" color={colors.textMuted} align="center" style={styles.thanks}>
          Thank you, {firstName(customer.fullName)}. The kitchen has received your order for {pizzas} pizza{pizzas === 1 ? '' : 's'}.
        </AppText>
      </View>

      <Card style={styles.card}>
        <AppText variant="caption" align="center">
          YOUR ORDER ID
        </AppText>
        <AppText style={styles.code} align="center" selectable>
          {order.orderCode}
        </AppText>
        <View style={styles.badgeRow}>
          <StatusBadge status={order.status} />
        </View>

        <View style={styles.divider} />

        <Row icon="calendar-outline" label="Date" value={formatDateString(order.orderDate)} />
        <Row icon="time-outline" label="Time placed" value={formatTimeString(order.orderTime, true)} />
        <Row icon="cash-outline" label="Payment" value={order.paymentMethod} />
        <Row icon="pricetag-outline" label="Total amount" value={formatPrice(order.total)} strong />

        <View style={styles.divider} />

        {order.items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <AppText style={styles.itemQty}>{item.quantity}×</AppText>
            <AppText style={styles.itemName} numberOfLines={1}>
              {item.pizzaName}
            </AppText>
            <AppText variant="small">{item.sizeLabel}</AppText>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

function Row({ icon, label, value, strong = false }: { icon: 'calendar-outline' | 'time-outline' | 'cash-outline' | 'pricetag-outline'; label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Icon name={icon} size={16} color={colors.textMuted} />
      <AppText variant="small" style={styles.flex}>
        {label}
      </AppText>
      <AppText style={strong ? styles.rowStrong : styles.rowValue}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', paddingTop: spacing.xxxl, gap: spacing.sm },
  checkOuter: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  checkInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thanks: { paddingHorizontal: spacing.lg },
  card: { marginTop: spacing.xxl, gap: 2 },
  code: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.text, letterSpacing: 1.5, marginTop: 4 },
  badgeRow: { alignItems: 'center', marginTop: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 5 },
  flex: { flex: 1 },
  rowValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  rowStrong: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 3 },
  itemQty: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent, minWidth: 26 },
  itemName: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  footer: { gap: spacing.sm },
});
