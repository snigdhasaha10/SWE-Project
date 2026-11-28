import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { LoadingView } from '@/components/LoadingView';
import { PizzaImage } from '@/components/PizzaImage';
import { QuantityStepper } from '@/components/QuantityStepper';
import { RatingStars } from '@/components/RatingStars';
import { ReviewCard } from '@/components/ReviewCard';
import { Screen } from '@/components/Screen';
import { SizeSelector } from '@/components/SizeSelector';
import { useToast } from '@/components/Toast';
import { MAX_ITEM_QUANTITY } from '@/config';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/SessionContext';
import { getPizzaById } from '@/db/pizzas';
import { getReviewEligibility, listReviewsForPizza } from '@/db/reviews';
import { useLiveData } from '@/hooks/useLiveData';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { colors, fonts, radius, spacing } from '@/theme';
import type { PizzaSize } from '@/types';

export default function PizzaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pizzaId = Number(id);
  const db = useSQLiteContext();
  const customer = useCustomer();
  const insets = useSafeAreaInsets();
  const { addItem, itemCount } = useCart();
  const { showToast } = useToast();

  const { data, loading } = useLiveData(
    async () => {
      const pizza = await getPizzaById(db, pizzaId, true);
      if (!pizza) return null;
      const [reviews, eligibility] = await Promise.all([
        listReviewsForPizza(db, pizzaId, 10),
        getReviewEligibility(db, customer.id, pizzaId),
      ]);
      return { pizza, reviews, eligibility };
    },
    ['menu', 'reviews', 'orders'],
    [pizzaId],
  );

  const [size, setSize] = useState<PizzaSize | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Default size: Large (or the first available one). Keep the choice if it still exists.
  useEffect(() => {
    if (!data?.pizza) return;
    setSize((current) => {
      const stillThere = current && data.pizza.sizes.find((s) => s.id === current.id);
      return stillThere ?? data.pizza.sizes.find((s) => s.sizeCode === 'L') ?? data.pizza.sizes[0] ?? null;
    });
  }, [data?.pizza]);

  if (loading) return <LoadingView />;

  if (!data) {
    return (
      <Screen>
        <EmptyState
          icon="pizza-outline"
          title="Pizza not available"
          message="This pizza is no longer on the menu."
          actionLabel="Back to menu"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const { pizza, reviews, eligibility } = data;

  const handleAdd = async () => {
    if (!size) return;
    setAdding(true);
    try {
      await addItem(size.id, quantity);
      showToast(`${quantity} × ${pizza.name} (${size.label}) added to cart`);
      setQuantity(1);
    } catch (e) {
      showToast(getErrorMessage(e), 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <Screen
      safeTop={false}
      padded={false}
      footer={
        <View style={styles.footerRow}>
          <QuantityStepper value={quantity} onChange={setQuantity} max={MAX_ITEM_QUANTITY} />
          <Button
            title={size ? `Add · ${formatPrice(size.price * quantity)}` : 'Choose a size'}
            icon="bag-add-outline"
            variant="secondary"
            size="lg"
            onPress={handleAdd}
            loading={adding}
            disabled={!size}
            style={styles.flex}
          />
        </View>
      }
    >
      <View>
        <PizzaImage imageKey={pizza.imageKey} imageUrl={pizza.imageUrl} style={styles.hero} />
        <View style={[styles.heroBar, { top: insets.top + spacing.sm }]}>
          <Pressable onPress={() => router.back()} style={styles.roundButton} accessibilityRole="button" accessibilityLabel="Go back">
            <Icon name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <IconButton icon="bag-handle-outline" badge={itemCount} accessibilityLabel="Open cart" onPress={() => router.navigate('/customer/cart')} />
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.tagsRow}>
          <View style={styles.categoryTag}>
            <AppText style={styles.categoryText}>{pizza.category}</AppText>
          </View>
          {pizza.isVeg ? (
            <View style={[styles.tag, { borderColor: colors.success }]}>
              <Icon name="leaf" size={12} color={colors.success} />
              <AppText style={[styles.tagText, { color: colors.success }]}>Vegetarian</AppText>
            </View>
          ) : null}
          {pizza.isSpicy ? (
            <View style={[styles.tag, { borderColor: colors.danger }]}>
              <Icon name="flame" size={12} color={colors.danger} />
              <AppText style={[styles.tagText, { color: colors.danger }]}>Spicy</AppText>
            </View>
          ) : null}
        </View>

        <AppText variant="title">{pizza.name}</AppText>
        <View style={styles.ratingRow}>
          <RatingStars rating={pizza.averageRating ?? 0} size={16} />
          <AppText variant="label">{pizza.averageRating != null ? pizza.averageRating.toFixed(1) : 'New'}</AppText>
          <AppText variant="small">
            {pizza.reviewCount} review{pizza.reviewCount === 1 ? '' : 's'}
          </AppText>
        </View>
        <AppText variant="body" color={colors.textMuted} style={styles.description}>
          {pizza.description}
        </AppText>

        <AppText variant="heading" style={styles.sectionTitle}>
          Choose your size
        </AppText>
        <SizeSelector sizes={pizza.sizes} selectedId={size?.id ?? null} onSelect={setSize} />

        <View style={styles.reviewsHeader}>
          <AppText variant="heading">Reviews</AppText>
          {eligibility.hasPurchased && !eligibility.alreadyReviewed ? (
            <Button title="Write a review" icon="create-outline" size="sm" variant="outline" onPress={() => router.push(`/customer/review/${pizza.id}`)} />
          ) : null}
        </View>
        {eligibility.alreadyReviewed ? (
          <Note icon="checkmark-circle" text="You have reviewed this pizza. Thank you!" />
        ) : !eligibility.hasPurchased ? (
          <Note icon="information-circle-outline" text="Order this pizza to leave a review." />
        ) : null}

        {reviews.length === 0 ? (
          <AppText variant="small" style={styles.noReviews}>
            No reviews yet. Be the first to share what you think.
          </AppText>
        ) : (
          reviews.map((r) => <ReviewCard key={r.id} review={r} />)
        )}
      </View>
    </Screen>
  );
}

function Note({ icon, text }: { icon: 'checkmark-circle' | 'information-circle-outline'; text: string }) {
  return (
    <View style={styles.note}>
      <Icon name={icon} size={16} color={colors.accentDark} />
      <AppText variant="small" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { width: '100%', height: 320 },
  heroBar: { position: 'absolute', left: spacing.xl, right: spacing.xl, flexDirection: 'row', justifyContent: 'space-between' },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheet: {
    marginTop: -28,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  tagsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm, flexWrap: 'wrap' },
  categoryTag: { backgroundColor: colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  categoryText: { fontFamily: fonts.bold, fontSize: 11, color: colors.accentDark, letterSpacing: 0.5 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontFamily: fonts.bold, fontSize: 11 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  description: { marginTop: spacing.md },
  sectionTitle: { marginTop: spacing.xxl, marginBottom: spacing.md },
  reviewsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xxl, marginBottom: spacing.md },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  noReviews: { marginBottom: spacing.md },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
