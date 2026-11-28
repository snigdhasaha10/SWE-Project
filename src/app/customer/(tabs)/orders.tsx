import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { LoadingView } from '@/components/LoadingView';
import { OrderCard } from '@/components/OrderCard';
import { Screen } from '@/components/Screen';
import { useCustomer } from '@/context/SessionContext';
import { ACTIVE_STATUSES, listOrdersForCustomer } from '@/db/orders';
import { useLiveData } from '@/hooks/useLiveData';
import { colors, spacing } from '@/theme';

/** Order history: every order this customer has placed, newest first. */
export default function MyOrdersScreen() {
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { data: orders, loading, refreshing, onRefresh } = useLiveData(() => listOrdersForCustomer(db, customer.id), ['orders']);

  const active = (orders ?? []).filter((o) => ACTIVE_STATUSES.includes(o.status));
  const past = (orders ?? []).filter((o) => !ACTIVE_STATUSES.includes(o.status));

  return (
    <Screen
      safeBottom={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <View style={styles.header}>
        <AppText variant="title">My Orders</AppText>
        <AppText variant="small">Pull down to refresh the latest status</AppText>
      </View>

      {loading ? (
        <LoadingView />
      ) : !orders || orders.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title="No orders yet"
          message="When you place an order it will appear here so you can follow its status."
          actionLabel="Order a pizza"
          onAction={() => router.navigate('/customer/menu')}
        />
      ) : (
        <>
          {active.length > 0 ? (
            <>
              <AppText variant="caption" style={styles.group}>
                IN PROGRESS ({active.length})
              </AppText>
              {active.map((o) => (
                <OrderCard key={o.id} order={o} onPress={() => router.push(`/customer/order/${o.id}`)} />
              ))}
            </>
          ) : null}
          {past.length > 0 ? (
            <>
              <AppText variant="caption" style={styles.group}>
                PAST ORDERS ({past.length})
              </AppText>
              {past.map((o) => (
                <OrderCard key={o.id} order={o} onPress={() => router.push(`/customer/order/${o.id}`)} />
              ))}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.lg, marginBottom: spacing.md },
  group: { marginTop: spacing.md, marginBottom: spacing.sm, letterSpacing: 1.2 },
});
