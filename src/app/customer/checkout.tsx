import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { PriceRow } from '@/components/PriceRow';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/SessionContext';
import { placeOrder } from '@/db/orders';
import { getDeliveryFee } from '@/db/settings';
import { useLiveData } from '@/hooks/useLiveData';
import { showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { colors, fonts, radius, spacing } from '@/theme';

export default function CheckoutScreen() {
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { lines, subtotal, hasUnavailable, refresh } = useCart();
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false);

  const fee = useLiveData(async () => {
    await refresh(); // make sure we show today's prices
    return getDeliveryFee(db);
  }, ['menu']);
  const deliveryFee = fee.data ?? 0;
  const total = subtotal + deliveryFee;

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const { orderId } = await placeOrder(db, customer.id, note);
      setPlaced(true);
      router.replace(`/customer/order-placed/${orderId}`);
    } catch (e) {
      showMessage('Order not placed', getErrorMessage(e));
      refresh().catch(() => {});
    } finally {
      setPlacing(false);
    }
  };

  if (lines.length === 0 && !placing && !placed) {
    return (
      <Screen header={<ScreenHeader title="Checkout" back />}>
        <EmptyState
          icon="bag-handle-outline"
          title="Nothing to check out"
          message="Your cart is empty. Add a pizza first."
          actionLabel="Browse the menu"
          onAction={() => router.navigate('/customer/menu')}
        />
      </Screen>
    );
  }

  return (
    <Screen
      keyboard
      header={<ScreenHeader title="Checkout" subtitle="Review your order" back />}
      footer={
        <Button
          title={`Place Order · ${formatPrice(total)}`}
          icon="checkmark-circle-outline"
          variant="secondary"
          size="lg"
          fullWidth
          loading={placing}
          disabled={hasUnavailable || fee.loading}
          onPress={handlePlaceOrder}
        />
      }
    >
      {/* Customer */}
      <Card style={styles.card}>
        <SectionTitle icon="person-outline" title="Customer details" />
        <InfoRow label="Name" value={customer.fullName} />
        <InfoRow label="Phone" value={customer.phone} />
      </Card>

      {/* Items */}
      <Card style={styles.card}>
        <SectionTitle icon="pizza-outline" title={`Your pizzas (${lines.reduce((s, l) => s + l.quantity, 0)})`} />
        {lines.map((line) => (
          <View key={line.id} style={styles.itemRow}>
            <View style={styles.qtyBadge}>
              <AppText style={styles.qtyText}>{line.quantity}×</AppText>
            </View>
            <View style={styles.flex}>
              <AppText style={styles.itemName}>{line.pizzaName}</AppText>
              <AppText variant="small">
                {line.sizeLabel} ({line.diameterInches}") · {formatPrice(line.unitPrice)} each
              </AppText>
              {!line.isAvailable ? (
                <AppText variant="small" color={colors.danger}>
                  No longer available, remove it from your cart
                </AppText>
              ) : null}
            </View>
            <AppText style={styles.itemTotal}>{formatPrice(line.lineTotal)}</AppText>
          </View>
        ))}
      </Card>

      {/* Payment */}
      <Card style={styles.card}>
        <SectionTitle icon="wallet-outline" title="Payment method" />
        <View style={styles.paymentOption}>
          <View style={styles.paymentIcon}>
            <Icon name="cash-outline" size={22} color={colors.accentDark} />
          </View>
          <View style={styles.flex}>
            <AppText style={styles.itemName}>Cash on Delivery</AppText>
            <AppText variant="small">Pay in cash when your pizza arrives</AppText>
          </View>
          <Icon name="radio-button-on" size={22} color={colors.accent} />
        </View>
      </Card>

      {/* Note */}
      <TextField
        label="Delivery address or note (optional)"
        icon="location-outline"
        placeholder="House, road, area, or any special request"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={300}
      />

      {/* Totals */}
      <Card style={styles.card}>
        <PriceRow label="Subtotal" amount={subtotal} />
        <PriceRow label="Delivery fee" amount={deliveryFee} />
        <PriceRow label="Total amount" amount={total} total note="Cash on Delivery" />
      </Card>

      <AppText variant="small" align="center">
        Order date and time are taken from this phone's clock when you press Place Order.
      </AppText>
    </Screen>
  );
}

function SectionTitle({ icon, title }: { icon: 'person-outline' | 'pizza-outline' | 'wallet-outline'; title: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Icon name={icon} size={18} color={colors.accent} />
      <AppText variant="subheading">{title}</AppText>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <AppText variant="small">{label}</AppText>
      <AppText style={styles.infoValue}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg },
  flex: { flex: 1 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  infoValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  qtyBadge: { backgroundColor: colors.accentSoft, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  qtyText: { fontFamily: fonts.bold, fontSize: 13, color: colors.accentDark },
  itemName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  itemTotal: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1.2,
    borderColor: colors.accent,
    backgroundColor: '#FDF7F0',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  paymentIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
});
