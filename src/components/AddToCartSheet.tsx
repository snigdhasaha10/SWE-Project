import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCart } from '../context/CartContext';
import { getErrorMessage } from '../lib/errors';
import { formatPrice } from '../lib/format';
import { colors, radius, spacing } from '../theme';
import type { Pizza, PizzaSize } from '../types';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { PizzaImage } from './PizzaImage';
import { QuantityStepper } from './QuantityStepper';
import { SizeSelector } from './SizeSelector';
import { useToast } from './Toast';
import { MAX_ITEM_QUANTITY } from '../config';

interface AddToCartSheetProps {
  pizza: Pizza | null;
  onClose: () => void;
}

/** Bottom sheet that lets the customer pick a size and quantity, then adds to the cart. */
export function AddToCartSheet({ pizza, onClose }: AddToCartSheetProps) {
  const insets = useSafeAreaInsets();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [size, setSize] = useState<PizzaSize | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset the form whenever a different pizza is opened. Default to Large.
  useEffect(() => {
    if (pizza) {
      setSize(pizza.sizes.find((s) => s.sizeCode === 'L') ?? pizza.sizes[0] ?? null);
      setQuantity(1);
      setError(null);
    }
  }, [pizza]);

  const handleAdd = async () => {
    if (!pizza || !size) {
      setError('Please choose a size.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await addItem(size.id, quantity);
      onClose();
      showToast(`${quantity} × ${pizza.name} (${size.label}) added to cart`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={!!pizza} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.backdropWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        {pizza ? (
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
              <View style={styles.header}>
                <PizzaImage imageKey={pizza.imageKey} imageUrl={pizza.imageUrl} style={styles.thumb} />
                <View style={styles.flex}>
                  <AppText variant="heading">{pizza.name}</AppText>
                  <AppText variant="small" numberOfLines={2}>
                    {pizza.description}
                  </AppText>
                </View>
                <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                  <Icon name="close" size={24} color={colors.textMuted} />
                </Pressable>
              </View>

              <AppText variant="label" style={styles.sectionLabel}>
                Choose a size
              </AppText>
              <SizeSelector sizes={pizza.sizes} selectedId={size?.id ?? null} onSelect={setSize} />

              <View style={styles.qtyRow}>
                <AppText variant="label">Quantity</AppText>
                <QuantityStepper value={quantity} onChange={setQuantity} max={MAX_ITEM_QUANTITY} />
              </View>

              {error ? (
                <View style={styles.errorBox}>
                  <Icon name="alert-circle" size={16} color={colors.danger} />
                  <AppText variant="small" color={colors.danger} style={styles.flex}>
                    {error}
                  </AppText>
                </View>
              ) : null}
            </ScrollView>

            <Button
              title={size ? `Add to cart · ${formatPrice(size.price * quantity)}` : 'Add to cart'}
              icon="bag-add-outline"
              onPress={handleAdd}
              loading={saving}
              size="lg"
              variant="secondary"
              fullWidth
            />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdropWrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    maxHeight: '88%',
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.md },
  content: { paddingBottom: spacing.lg },
  header: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', marginBottom: spacing.lg },
  thumb: { width: 72, height: 72, borderRadius: radius.md },
  flex: { flex: 1 },
  sectionLabel: { marginBottom: spacing.md },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xl },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: radius.sm,
    marginTop: spacing.lg,
  },
});
