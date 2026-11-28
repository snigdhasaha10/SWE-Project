import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { AddToCartSheet } from '@/components/AddToCartSheet';
import { AppText } from '@/components/AppText';
import { ChipRow } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { LoadingView } from '@/components/LoadingView';
import { PizzaCard } from '@/components/PizzaCard';
import { Screen } from '@/components/Screen';
import { useCart } from '@/context/CartContext';
import { listMenuPizzas, PIZZA_CATEGORIES } from '@/db/pizzas';
import { useLiveData } from '@/hooks/useLiveData';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Pizza } from '@/types';

type Filter = 'All' | 'Veg' | (typeof PIZZA_CATEGORIES)[number];

export default function MenuScreen() {
  const db = useSQLiteContext();
  const { itemCount } = useCart();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [sheetPizza, setSheetPizza] = useState<Pizza | null>(null);

  const { data: pizzas, loading, refreshing, onRefresh } = useLiveData(() => listMenuPizzas(db), ['menu', 'reviews']);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (pizzas ?? []).filter((p) => {
      const matchesFilter = filter === 'All' || (filter === 'Veg' ? p.isVeg : p.category === filter);
      const matchesQuery = !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [pizzas, query, filter]);

  const options: { value: Filter; label: string }[] = [
    { value: 'All', label: 'All' },
    ...PIZZA_CATEGORIES.map((c) => ({ value: c as Filter, label: c })),
    { value: 'Veg', label: 'Vegetarian' },
  ];

  return (
    <Screen
      safeBottom={false}
      padded={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="title">Our Menu</AppText>
          <AppText variant="small">
            {pizzas ? `${pizzas.length} pizzas · 4 sizes each · 10" to 24"` : 'Loading…'}
          </AppText>
        </View>
        <IconButton icon="bag-handle-outline" badge={itemCount} accessibilityLabel="Open cart" onPress={() => router.navigate('/customer/cart')} />
      </View>

      <View style={styles.searchBox}>
        <Icon name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search pizzas or toppings"
          placeholderTextColor="#B3AA9F"
          style={styles.searchInput}
          returnKeyType="search"
          accessibilityLabel="Search menu"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ChipRow options={options} value={filter} onChange={setFilter} />

      <View style={styles.list}>
        {loading ? (
          <LoadingView label="Loading menu…" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="No pizzas found"
            message="Try another search word or category."
            actionLabel="Show all pizzas"
            onAction={() => {
              setQuery('');
              setFilter('All');
            }}
          />
        ) : (
          visible.map((p) => (
            <PizzaCard key={p.id} pizza={p} onPress={() => router.push(`/customer/pizza/${p.id}`)} onAdd={() => setSheetPizza(p)} />
          ))
        )}
      </View>

      <AddToCartSheet pizza={sheetPizza} onClose={() => setSheetPizza(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  flex: { flex: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    height: 48,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text, paddingVertical: 0 },
  list: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
});
