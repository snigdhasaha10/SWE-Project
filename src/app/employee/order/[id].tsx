import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Linking, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { LoadingView } from '@/components/LoadingView';
import { OrderProgress, StatusHistory } from '@/components/OrderProgress';
import { PriceRow } from '@/components/PriceRow';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { STATUS_STYLE, StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/Toast';
import { useEmployee } from '@/context/SessionContext';
import { CANCELLABLE, getOrderDetail, NEXT_STATUS, updateOrderStatus } from '@/db/orders';
import { useLiveData } from '@/hooks/useLiveData';
import { confirmAction, showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { formatDateString, formatPrice, formatTimeString } from '@/lib/format';
import { colors, fonts, radius, spacing } from '@/theme';
import { ORDER_STATUSES, OrderStatus } from '@/types';

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  Confirmed: 'Confirm order',
  Preparing: 'Start preparing',
  'Ready for Pickup': 'Mark ready for pickup',
  Completed: 'Mark as completed',
};

/** Employee view of one order, with buttons to move it to the next status. */
export default function EmployeeOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const db = useSQLiteContext();
  const employee = useEmployee();
  const { showToast } = useToast();
  const [updating, setUpdating] = useState<OrderStatus | null>(null);

  const { data: order, loading, refreshing, onRefresh } = useLiveData(() => getOrderDetail(db, orderId), ['orders'], [orderId]);

  if (loading) return <LoadingView />;
  if (!order) {
    return (
      <Screen header={<ScreenHeader title="Order" back />}>
        <EmptyState icon="receipt-outline" title="Order not found" />
      </Screen>
    );
  }

  const next = NEXT_STATUS[order.status];
  const canCancel = CANCELLABLE.includes(order.status);

  const changeStatus = async (status: OrderStatus) => {
    setUpdating(status);
    try {
      await updateOrderStatus(db, order.id, status, employee);
      showToast(`Order ${order.orderCode} is now "${status}"`);
    } catch (e) {
      showMessage('Could not update status', getErrorMessage(e));
    } finally {
      setUpdating(null);
    }
  };

  const confirmCancel = () => {
    confirmAction(
      'Cancel this order?',
      `Order ${order.orderCode} for ${order.customerName} will be marked as Cancelled. This cannot be undone.`,
      'Cancel order',
      () => changeStatus('Cancelled'),
      { cancelText: 'Keep order' },
    );
  };

  const callCustomer = () => {
    Linking.openURL(`tel:${order.customerPhone}`).catch(() => showMessage('Cannot place a call', 'Calling is not available on this device.'));
  };

  return (
    <Screen
      header={<ScreenHeader title={order.orderCode} subtitle={`${formatDateString(order.orderDate)} · ${formatTimeString(order.orderTime)}`} back />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
      footer={
        next || canCancel ? (
          <View style={styles.footer}>
            {next ? (
              <Button
                title={ACTION_LABEL[next] ?? `Mark as ${next}`}
                icon={STATUS_STYLE[next].icon}
                variant="secondary"
                size="lg"
                fullWidth
                loading={updating === next}
                disabled={updating != null}
                onPress={() => changeStatus(next)}
              />
            ) : null}
            {canCancel ? (
              <Button
                title="Cancel order"
                icon="close-circle-outline"
                variant="danger"
                fullWidth
                loading={updating === 'Cancelled'}
                disabled={updating != null}
                onPress={confirmCancel}
              />
            ) : null}
          </View>
        ) : undefined
      }
    >
      {/* Status */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <AppText variant="subheading">Status</AppText>
          <StatusBadge status={order.status} />
        </View>
        <View style={styles.progress}>
          <OrderProgress status={order.status} />
        </View>
        <View style={styles.allStatuses}>
          {ORDER_STATUSES.map((s) => {
            const current = s === order.status;
            return (
              <View key={s} style={[styles.statusPill, current && { backgroundColor: STATUS_STYLE[s].bg, borderColor: STATUS_STYLE[s].fg }]}>
                <AppText style={[styles.statusPillText, current && { color: STATUS_STYLE[s].fg }]}>{s}</AppText>
              </View>
            );
          })}
        </View>
        {!next && !canCancel ? (
          <AppText variant="small" style={styles.finalNote}>
            This order is finished. Its status can no longer change.
          </AppText>
        ) : null}
      </Card>

      {/* Customer */}
      <Card style={styles.card}>
        <AppText variant="caption">CUSTOMER</AppText>
        <View style={styles.customerRow}>
          <View style={styles.flex}>
            <AppText variant="subheading">{order.customerName}</AppText>
            <AppText variant="small">{order.customerPhone}</AppText>
          </View>
          <Pressable onPress={callCustomer} style={styles.callButton} accessibilityRole="button" accessibilityLabel={`Call ${order.customerName}`}>
            <Icon name="call" size={18} color={colors.white} />
          </Pressable>
        </View>
        {order.note ? (
          <View style={styles.noteBox}>
            <Icon name="location-outline" size={16} color={colors.accentDark} />
            <AppText variant="small" style={styles.flex}>
              {order.note}
            </AppText>
          </View>
        ) : null}
      </Card>

      {/* Items */}
      <Card style={styles.card}>
        <AppText variant="caption">ORDER ITEMS</AppText>
        {order.items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={styles.qtyBox}>
              <AppText style={styles.qtyText}>{item.quantity}×</AppText>
            </View>
            <View style={styles.flex}>
              <AppText style={styles.itemName}>{item.pizzaName}</AppText>
              <AppText variant="small">
                {item.sizeLabel} ({item.diameterInches}") · {formatPrice(item.unitPrice)} each
              </AppText>
            </View>
            <AppText style={styles.itemTotal}>{formatPrice(item.lineTotal)}</AppText>
          </View>
        ))}
        <View style={styles.totals}>
          <PriceRow label="Subtotal" amount={order.subtotal} />
          <PriceRow label="Delivery fee" amount={order.deliveryFee} />
          <PriceRow label="Total to collect" amount={order.total} total note={order.paymentMethod} />
        </View>
      </Card>

      {/* Info */}
      <Card style={styles.card}>
        <AppText variant="caption">DETAILS</AppText>
        <Info label="Order ID" value={order.orderCode} />
        <Info label="Order date" value={formatDateString(order.orderDate)} />
        <Info label="Order time" value={formatTimeString(order.orderTime, true)} />
        <Info label="Handled by" value={order.handledByName ?? 'Not yet'} />
      </Card>

      {/* History */}
      <Card style={styles.card}>
        <AppText variant="caption" style={styles.historyTitle}>
          STATUS HISTORY
        </AppText>
        <StatusHistory history={order.history} />
      </Card>
    </Screen>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <AppText variant="small">{label}</AppText>
      <AppText style={styles.infoValue}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { marginBottom: spacing.lg, gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progress: { marginTop: spacing.md, marginBottom: spacing.sm },
  allStatuses: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  statusPill: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  statusPillText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
  finalNote: { marginTop: spacing.sm },
  customerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  callButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  noteBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  qtyBox: { backgroundColor: colors.accentSoft, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  qtyText: { fontFamily: fonts.bold, fontSize: 14, color: colors.accentDark },
  itemName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  itemTotal: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  totals: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  infoValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  historyTitle: { marginBottom: spacing.sm },
  footer: { gap: spacing.sm },
});
