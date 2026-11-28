import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { PizzaImage } from '@/components/PizzaImage';
import { PriceRow } from '@/components/PriceRow';
import { QuantityStepper } from '@/components/QuantityStepper';
import { Screen } from '@/components/Screen';
import { useToast } from '@/components/Toast';
import { MAX_ITEM_QUANTITY } from '@/config';
import { useCart } from '@/context/CartContext';
import { getDeliveryFee } from '@/db/settings';
import { useLiveData } from '@/hooks/useLiveData';
import { confirmAction, showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { colors, fonts, radius, spacing } from '@/theme';
import type { CartLine } from '@/types';

export default function CartScreen() {
  const db = useSQLiteContext();
  const { lines, itemCount, subtotal, hasUnavailable, setQuantity, removeItem, refresh, loading } = useCart();
  const { showToast } = useToast();
  const fee = useLiveData(async () => {
    await refresh(); // prices may have changed since the item was added
    return getDeliveryFee(db);
  }, []);
  const deliveryFee = fee.data ?? 0;

  const change = async (line: CartLine, quantity: number) => {
    try {
      await setQuantity(line.id, quantity);
    } catch (e) {
      showMessage('Could not update', getErrorMessage(e));
    }
  };

  const remove = (line: CartLine) => {
    confirmAction(
      'Remove item?',
      `Remove ${line.pizzaName} (${line.sizeLabel}) from your cart?`,
      'Remove',
      async () => {
        try {
          await removeItem(line.id);
          showToast('Item removed', 'info');
        } catch (e) {
          showMessage('Could not remove', getErrorMessage(e));
        }
      },
      { cancelText: 'Keep' },
    );
  };

  if (lines.length === 0) {
    return (
      <Screen safeBottom={false}>
        <View style={styles.header}>
          <AppText variant="title">Your Cart</AppText>
        </View>
        <EmptyState
          icon="bag-handle-outline"
          title={loading ? 'Loading your cart…' : 'Your cart is empty'}
          message="Pick a pizza and a size from the menu and it will show up here."
          actionLabel="Browse the menu"
          onAction={() => router.navigate('/customer/menu')}
        />
      </Screen>
    );
  }

  return (
    <Screen
      safeBottom={false}
      refreshControl={<RefreshControl refreshing={fee.refreshing} onRefresh={fee.onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
      footer={
        <View style={styles.footerRow}>
          <View>
            <AppText variant="caption">TOTAL</AppText>
            <AppText style={styles.footerTotal}>{formatPrice(subtotal + deliveryFee)}</AppText>
          </View>
          <Button
            title="Checkout"
            iconRight="arrow-forward"
            variant="secondary"
            size="lg"
            disabled={hasUnavailable}
            onPress={() => router.push('/customer/checkout')}
            style={styles.checkoutButton}
          />
        </View>
      }
    >
      <View style={styles.header}>
        <AppText variant="title">Your Cart</AppText>
        <AppText variant="small">
          {itemCount} pizza{itemCount === 1 ? '' : 's'} ready to order
        </AppText>
      </View>

      {hasUnavailable ? (
        <View style={styles.warning}>
          <Icon name="alert-circle" size={18} color={colors.danger} />
          <AppText variant="small" color={colors.danger} style={styles.flex}>
            Some items are no longer available. Remove them to continue to checkout.
          </AppText>
        </View>
      ) : null}

      {lines.map((line) => (
        <View key={line.id} style={[styles.line, !line.isAvailable && styles.lineUnavailable]}>
          <PizzaImage imageKey={line.imageKey} imageUrl={line.imageUrl} style={styles.thumb} />
          <View style={styles.lineBody}>
            <View style={styles.lineTop}>
              <AppText style={styles.lineName} numberOfLines={1}>
                {line.pizzaName}
              </AppText>
              <Pressable onPress={() => remove(line)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${line.pizzaName}`}>
                <Icon name="trash-outline" size={19} color={colors.textMuted} />
              </Pressable>
            </View>
            <AppText variant="small">
              {line.sizeLabel} · {line.diameterInches}" · {formatPrice(line.unitPrice)} each
            </AppText>
            {!line.isAvailable ? (
              <AppText variant="small" color={colors.danger}>
                Currently unavailable
              </AppText>
            ) : null}
            <View style={styles.lineBottom}>
              <QuantityStepper
                small
                value={line.quantity}
                max={MAX_ITEM_QUANTITY}
                onChange={(q) => change(line, q)}
                disabled={!line.isAvailable}
              />
              <AppText style={styles.lineTotal}>{formatPrice(line.lineTotal)}</AppText>
            </View>
          </View>
        </View>
      ))}

      <Card style={styles.summary}>
        <AppText variant="subheading" style={styles.summaryTitle}>
          Order summary
        </AppText>
        <PriceRow label="Subtotal" amount={subtotal} />
        <PriceRow label="Delivery fee" amount={deliveryFee} />
        <PriceRow label="Total" amount={subtotal + deliveryFee} total />
      </Card>

      <Button title="Add more pizzas" icon="add" variant="outline" onPress={() => router.navigate('/customer/menu')} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.lg, marginBottom: spacing.lg },
  flex: { flex: 1 },
  warning: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  line: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  lineUnavailable: { opacity: 0.7, borderColor: '#E9C2B8' },
  thumb: { width: 84, height: 84, borderRadius: radius.md },
  lineBody: { flex: 1, gap: 2 },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lineName: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  lineBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  lineTotal: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  summary: { marginTop: spacing.sm, marginBottom: spacing.lg },
  summaryTitle: { marginBottom: spacing.sm },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.lg },
  footerTotal: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  checkoutButton: { flex: 1 },
});
