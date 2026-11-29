import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ChipRow } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { LoadingView } from '@/components/LoadingView';
import { OrderCard } from '@/components/OrderCard';
import { Screen } from '@/components/Screen';
import { getOrderStats, listAllOrders, OrderFilter } from '@/db/orders';
import { useLiveData } from '@/hooks/useLiveData';
import { colors, fonts, radius, spacing } from '@/theme';
import { ORDER_STATUSES } from '@/types';

const VALID_FILTERS: OrderFilter[] = ['All', 'Active', ...ORDER_STATUSES];

/** All customer orders with status filters and search. */
export default function EmployeeOrdersScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ status?: string }>();
  const initial = VALID_FILTERS.includes(params.status as OrderFilter) ? (params.status as OrderFilter) : 'All';
  const [filter, setFilter] = useState<OrderFilter>(initial);
  const [query, setQuery] = useState('');

  // When the dashboard opens this tab with a filter, apply it.
  useEffect(() => {
    if (params.status && VALID_FILTERS.includes(params.status as OrderFilter)) setFilter(params.status as OrderFilter);
  }, [params.status]);

  const { data, loading, refreshing, onRefresh } = useLiveData(
    async () => {
      const [orders, stats] = await Promise.all([listAllOrders(db, filter, query), getOrderStats(db)]);
      return { orders, stats };
    },
    ['orders'],
    [filter, query],
  );

  const s = data?.stats;
  const options: { value: OrderFilter; label: string; count?: number }[] = [
    { value: 'All', label: 'All', count: s?.total },
    { value: 'Active', label: 'Active', count: s ? s.pending + s.confirmed + s.preparing + s.ready : undefined },
    { value: 'Pending', label: 'Pending', count: s?.pending },
    { value: 'Confirmed', label: 'Confirmed', count: s?.confirmed },
    { value: 'Preparing', label: 'Preparing', count: s?.preparing },
    { value: 'Ready for Pickup', label: 'Ready', count: s?.ready },
    { value: 'Completed', label: 'Completed', count: s?.completed },
    { value: 'Cancelled', label: 'Cancelled', count: s?.cancelled },
  ];

  return (
    <Screen
      safeBottom={false}
      padded={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <View style={styles.header}>
        <AppText variant="title">Orders</AppText>
        <AppText variant="small">Tap an order to view details and update its status</AppText>
      </View>

      <View style={styles.searchBox}>
        <Icon name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search order ID, name or phone"
          placeholderTextColor="#B3AA9F"
          style={styles.searchInput}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel="Search orders"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ChipRow options={options} value={filter} onChange={setFilter} />

      <View style={styles.list}>
        {loading || !data ? (
          <LoadingView />
        ) : data.orders.length === 0 ? (
          <EmptyState
            icon="file-tray-outline"
            title="No orders here"
            message={query ? 'No orders match your search.' : 'Orders with this status will appear here.'}
          />
        ) : (
          data.orders.map((o) => <OrderCard key={o.id} order={o} showCustomer onPress={() => router.push(`/employee/order/${o.id}`)} />)
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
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
