import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AddToCartSheet } from '@/components/AddToCartSheet';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { FeaturedPizzaCard } from '@/components/FeaturedPizzaCard';
import { Icon, IconName } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { LoadingView } from '@/components/LoadingView';
import { Logo } from '@/components/Logo';
import { PizzaCard } from '@/components/PizzaCard';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { HERO_PIZZA } from '@/constants/pizzaArt';
import { PIZZA_SIZES } from '@/constants/sizes';
import { useCart } from '@/context/CartContext';
import { useCustomer } from '@/context/SessionContext';
import { listMenuPizzas } from '@/db/pizzas';
import { useLiveData } from '@/hooks/useLiveData';
import { firstName, greeting } from '@/lib/format';
import { colors, fonts, radius, shadowSmall, spacing } from '@/theme';
import type { Pizza } from '@/types';

export default function CustomerHomeScreen() {
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { itemCount } = useCart();
  const [sheetPizza, setSheetPizza] = useState<Pizza | null>(null);

  const { data: pizzas, loading, refreshing, onRefresh } = useLiveData(() => listMenuPizzas(db), ['menu', 'reviews', 'orders']);

  const featured = useMemo(() => (pizzas ?? []).filter((p) => p.isFeatured), [pizzas]);
  // Popular = most ordered, then best rated.
  const popular = useMemo(
    () =>
      [...(pizzas ?? [])]
        .sort(
          (a, b) =>
            b.orderedCount - a.orderedCount ||
            (b.averageRating ?? 0) - (a.averageRating ?? 0) ||
            b.reviewCount - a.reviewCount ||
            a.sortOrder - b.sortOrder,
        )
        .slice(0, 4),
    [pizzas],
  );
  const anyOrders = (pizzas ?? []).some((p) => p.orderedCount > 0);

  const openPizza = (p: Pizza) => router.push(`/customer/pizza/${p.id}`);

  return (
    <Screen safeBottom={false} padded={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}>
      <View style={styles.padded}>
        <View style={styles.topBar}>
          <Logo size="sm" align="left" />
          <IconButton icon="bag-handle-outline" badge={itemCount} accessibilityLabel="Open cart" onPress={() => router.navigate('/customer/cart')} />
        </View>

        <AppText variant="small" style={styles.greeting}>
          {greeting()},
        </AppText>
        <AppText variant="title">Welcome, {firstName(customer.fullName)}</AppText>

        {/* Hero banner */}
        <View style={styles.hero}>
          <View style={styles.heroText}>
            <AppText style={styles.heroTagline}>BIG SLICES.{'\n'}BIGGER TASTE.</AppText>
            <AppText style={styles.heroSub}>Pizzas up to 24 inches, baked fresh for sharing.</AppText>
            <Pressable
              onPress={() => router.navigate('/customer/menu')}
              style={({ pressed }) => [styles.heroButton, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <AppText style={styles.heroButtonText}>Order now</AppText>
              <Icon name="arrow-forward" size={16} color={colors.text} />
            </Pressable>
          </View>
          <Image source={HERO_PIZZA} style={styles.heroImage} contentFit="contain" />
        </View>

        {/* Quick links */}
        <View style={styles.quickRow}>
          <QuickLink icon="pizza-outline" label="Menu" onPress={() => router.navigate('/customer/menu')} />
          <QuickLink icon="receipt-outline" label="My Orders" onPress={() => router.navigate('/customer/orders')} />
          <QuickLink icon="star-outline" label="Reviews" onPress={() => router.push('/customer/my-reviews')} />
          <QuickLink icon="person-outline" label="Profile" onPress={() => router.navigate('/customer/profile')} />
        </View>
      </View>

      {loading ? (
        <LoadingView label="Heating up the oven…" />
      ) : !pizzas || pizzas.length === 0 ? (
        <EmptyState icon="pizza-outline" title="Menu coming soon" message="No pizzas are available right now. Please check back later." />
      ) : (
        <>
          {featured.length > 0 ? (
            <>
              <View style={styles.padded}>
                <SectionHeader title="Featured pizzas" subtitle="Chef's picks this week" actionLabel="See menu" onAction={() => router.navigate('/customer/menu')} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
                {featured.map((p) => (
                  <FeaturedPizzaCard key={p.id} pizza={p} onPress={() => openPizza(p)} onAdd={() => setSheetPizza(p)} />
                ))}
              </ScrollView>
            </>
          ) : null}

          <View style={styles.padded}>
            <SectionHeader title="Our sizes" subtitle="Every pizza comes in four sizes" />
            <View style={styles.sizesRow}>
              {PIZZA_SIZES.map((s) => (
                <View key={s.code} style={styles.sizeTile}>
                  <View style={[styles.sizeCircle, { width: s.diameter * 1.5, height: s.diameter * 1.5 }]} />
                  <AppText style={styles.sizeInches}>{s.diameter}"</AppText>
                  <AppText variant="small" numberOfLines={1}>
                    {s.label}
                  </AppText>
                </View>
              ))}
            </View>

            <SectionHeader
              title={anyOrders ? 'Popular right now' : 'Customer favourites'}
              subtitle={anyOrders ? 'Most ordered by our customers' : 'Great places to start'}
            />
            {popular.map((p) => (
              <PizzaCard key={p.id} pizza={p} onPress={() => openPizza(p)} onAdd={() => setSheetPizza(p)} />
            ))}
          </View>
        </>
      )}

      <AddToCartSheet pizza={sheetPizza} onClose={() => setSheetPizza(null)} />
    </Screen>
  );
}

function QuickLink({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quick, pressed && { opacity: 0.8 }]} accessibilityRole="button">
      <View style={styles.quickIcon}>
        <Icon name={icon} size={22} color={colors.accent} />
      </View>
      <AppText style={styles.quickLabel} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacing.xl },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.md },
  greeting: { marginTop: spacing.xl, fontSize: 14 },
  hero: {
    marginTop: spacing.xl,
    backgroundColor: colors.text,
    borderRadius: radius.xl,
    flexDirection: 'row',
    overflow: 'hidden',
    minHeight: 170,
  },
  heroText: { flex: 1, padding: spacing.xl, gap: spacing.sm, zIndex: 1 },
  heroTagline: { fontFamily: fonts.displayHeavy, fontSize: 22, lineHeight: 27, color: colors.white },
  heroSub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D8CFC3' },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    height: 36,
    marginTop: spacing.xs,
  },
  heroButtonText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  heroImage: { width: 190, height: 190, marginRight: -60, marginTop: -6, alignSelf: 'center' },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    ...shadowSmall,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  carousel: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.sm, paddingTop: 2 },
  sizesRow: { flexDirection: 'row', gap: spacing.sm },
  sizeTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    gap: 2,
    minHeight: 104,
  },
  sizeCircle: { borderRadius: 999, backgroundColor: '#EBCFB4', borderWidth: 2, borderColor: colors.accent, marginBottom: 6 },
  sizeInches: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
});
