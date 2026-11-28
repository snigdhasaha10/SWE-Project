import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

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
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/Toast';
import { useCustomer } from '@/context/SessionContext';
import { cancelOrderByCustomer, getOrderDetail } from '@/db/orders';
import { getReviewedPizzaIds } from '@/db/reviews';
import { useLiveData } from '@/hooks/useLiveData';
import { confirmAction, showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { formatDateString, formatPrice, formatTimeString } from '@/lib/format';
import { colors, fonts, spacing } from '@/theme';

/** Customer's view of one order: progress, items, totals and history. */
export default function CustomerOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { showToast } = useToast();
  const [cancelling, setCancelling] = useState(false);

  const { data, loading, refreshing, onRefresh } = useLiveData(
    async () => {
      const order = await getOrderDetail(db, orderId, customer.id);
      const reviewed = await getReviewedPizzaIds(db, customer.id);
      return order ? { order, reviewed } : null;
    },
    ['orders', 'reviews'],
    [orderId],
  );

  if (loading) return <LoadingView />;
  if (!data) {
    return (
      <Screen header={<ScreenHeader title="Order" back />}>
        <EmptyState icon="receipt-outline" title="Order not found" message="This order does not exist or belongs to another account." />
      </Screen>
    );
  }

  const { order, reviewed } = data;
  const canReview = order.status !== 'Cancelled';

  const confirmCancel = () => {
    confirmAction(
      'Cancel this order?',
      'You can cancel while the order is still Pending.',
      'Cancel order',
      async () => {
        setCancelling(true);
        try {
          await cancelOrderByCustomer(db, order.id, customer.id);
          showToast('Order cancelled', 'info');
        } catch (e) {
          showMessage('Could not cancel', getErrorMessage(e));
        } finally {
          setCancelling(false);
        }
      },
      { cancelText: 'Keep order' },
    );
  };

  return (
    <Screen
      header={<ScreenHeader title="Order details" subtitle={order.orderCode} back />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <Card style={styles.card}>
        <View style={styles.statusRow}>
          <AppText variant="subheading">Current status</AppText>
          <StatusBadge status={order.status} />
        </View>
        <OrderProgress status={order.status} />
      </Card>

      <Card style={styles.card}>
        <InfoRow label="Order ID" value={order.orderCode} />
        <InfoRow label="Order date" value={formatDateString(order.orderDate)} />
        <InfoRow label="Order time" value={formatTimeString(order.orderTime, true)} />
        <InfoRow label="Payment" value={order.paymentMethod} />
        {order.note ? <InfoRow label="Delivery note" value={order.note} /> : null}
      </Card>

      <Card style={styles.card}>
        <AppText variant="subheading" style={styles.cardTitle}>
          Items
        </AppText>
        {order.items.map((item) => {
          const alreadyReviewed = item.pizzaId != null && reviewed.has(item.pizzaId);
          return (
            <View key={item.id} style={styles.item}>
              <View style={styles.itemTop}>
                <AppText style={styles.itemName}>{item.pizzaName}</AppText>
                <AppText style={styles.itemTotal}>{formatPrice(item.lineTotal)}</AppText>
              </View>
              <AppText variant="small">
                {item.sizeLabel} ({item.diameterInches}") · {item.quantity} × {formatPrice(item.unitPrice)}
              </AppText>
              {canReview && item.pizzaId != null ? (
                alreadyReviewed ? (
                  <View style={styles.reviewed}>
                    <Icon name="checkmark-circle" size={14} color={colors.success} />
                    <AppText variant="small" color={colors.success}>
                      You reviewed this pizza
                    </AppText>
                  </View>
                ) : (
                  <Button
                    title="Rate & review"
                    icon="star-outline"
                    size="sm"
                    variant="outline"
                    style={styles.reviewButton}
                    onPress={() => router.push(`/customer/review/${item.pizzaId}`)}
                  />
                )
              ) : null}
            </View>
          );
        })}
        <View style={styles.totals}>
          <PriceRow label="Subtotal" amount={order.subtotal} />
          <PriceRow label="Delivery fee" amount={order.deliveryFee} />
          <PriceRow label="Total" amount={order.total} total />
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="subheading" style={styles.cardTitle}>
          Status history
        </AppText>
        <StatusHistory history={order.history} />
      </Card>

      {order.status === 'Pending' ? (
        <Button title="Cancel order" icon="close-circle-outline" variant="danger" fullWidth loading={cancelling} onPress={confirmCancel} />
      ) : null}
    </Screen>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <AppText variant="small" style={styles.infoLabel}>
        {label}
      </AppText>
      <AppText style={styles.infoValue}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg },
  cardTitle: { marginBottom: spacing.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  infoRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: 5 },
  infoLabel: { width: 100 },
  infoValue: { flex: 1, textAlign: 'right', fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  item: { paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 2 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  itemName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  itemTotal: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  reviewed: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  reviewButton: { alignSelf: 'flex-start', marginTop: spacing.sm },
  totals: { marginTop: spacing.sm },
});
