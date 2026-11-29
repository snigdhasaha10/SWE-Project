import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { LoadingView } from '@/components/LoadingView';
import { Logo } from '@/components/Logo';
import { OrderCard } from '@/components/OrderCard';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { StatCard } from '@/components/StatCard';
import { STATUS_STYLE } from '@/components/StatusBadge';
import { useEmployee } from '@/context/SessionContext';
import { getOrderStats, listAllOrders, OrderFilter } from '@/db/orders';
import { useLiveData } from '@/hooks/useLiveData';
import { firstName, formatDate, formatPrice, greeting } from '@/lib/format';
import { colors, fonts, radius, spacing } from '@/theme';

/** Restaurant management dashboard. Refreshes itself whenever orders change. */
export default function EmployeeDashboardScreen() {
  const db = useSQLiteContext();
  const employee = useEmployee();

  const { data, loading, refreshing, onRefresh } = useLiveData(
    async () => {
      const [stats, active] = await Promise.all([getOrderStats(db), listAllOrders(db, 'Active')]);
      return { stats, active };
    },
    ['orders'],
  );

  const openOrders = (filter: OrderFilter) => router.navigate({ pathname: '/employee/orders', params: { status: filter } });

  return (
    <Screen
      safeBottom={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <View style={styles.topBar}>
        <Logo size="sm" align="left" />
        <View style={styles.liveTag}>
          <View style={styles.liveDot} />
          <AppText style={styles.liveText}>LIVE</AppText>
        </View>
      </View>

      <AppText variant="small" style={styles.greeting}>
        {greeting()}, {firstName(employee.fullName)}
      </AppText>
      <AppText variant="title">Restaurant dashboard</AppText>
      <AppText variant="small">
        {employee.role} · {formatDate(Date.now())}
      </AppText>

      {loading || !data ? (
        <LoadingView />
      ) : (
        <>
          <View style={styles.today}>
            <View style={styles.flex}>
              <AppText style={styles.todayLabel}>TODAY'S ORDERS</AppText>
              <AppText style={styles.todayValue}>{data.stats.todayCount}</AppText>
            </View>
            <View style={styles.todayDivider} />
            <View style={styles.flex}>
              <AppText style={styles.todayLabel}>TODAY'S SALES</AppText>
              <AppText style={styles.todayValue}>{formatPrice(data.stats.todayRevenue)}</AppText>
            </View>
          </View>

          <SectionHeader title="Order overview" subtitle="Tap a number to see those orders" />
          <View style={styles.grid}>
            <StatCard label="Total orders" value={data.stats.total} icon="receipt-outline" tint={colors.text} tintBg={colors.backgroundAlt} onPress={() => openOrders('All')} />
            <StatCard label="Pending" value={data.stats.pending} icon={STATUS_STYLE.Pending.icon} tint={STATUS_STYLE.Pending.fg} tintBg={STATUS_STYLE.Pending.bg} onPress={() => openOrders('Pending')} />
            <StatCard label="Confirmed" value={data.stats.confirmed} icon={STATUS_STYLE.Confirmed.icon} tint={STATUS_STYLE.Confirmed.fg} tintBg={STATUS_STYLE.Confirmed.bg} onPress={() => openOrders('Confirmed')} />
            <StatCard label="Preparing" value={data.stats.preparing} icon={STATUS_STYLE.Preparing.icon} tint={STATUS_STYLE.Preparing.fg} tintBg={STATUS_STYLE.Preparing.bg} onPress={() => openOrders('Preparing')} />
            <StatCard label="Ready" value={data.stats.ready} icon={STATUS_STYLE['Ready for Pickup'].icon} tint={STATUS_STYLE['Ready for Pickup'].fg} tintBg={STATUS_STYLE['Ready for Pickup'].bg} onPress={() => openOrders('Ready for Pickup')} />
            <StatCard label="Completed" value={data.stats.completed} icon={STATUS_STYLE.Completed.icon} tint={STATUS_STYLE.Completed.fg} tintBg={STATUS_STYLE.Completed.bg} onPress={() => openOrders('Completed')} />
          </View>
          {data.stats.cancelled > 0 ? (
            <View style={styles.cancelledRow}>
              <Icon name="close-circle-outline" size={14} color={colors.textMuted} />
              <AppText variant="small">
                {data.stats.cancelled} cancelled order{data.stats.cancelled === 1 ? '' : 's'}
              </AppText>
            </View>
          ) : null}

          <SectionHeader
            title="Needs attention"
            subtitle="Orders that are not finished yet"
            actionLabel={data.active.length > 0 ? 'All orders' : undefined}
            onAction={() => openOrders('Active')}
          />
          {data.active.length === 0 ? (
            <EmptyState icon="cafe-outline" title="All caught up" message="New customer orders will appear here automatically." />
          ) : (
            data.active.slice(0, 5).map((o) => <OrderCard key={o.id} order={o} showCustomer onPress={() => router.push(`/employee/order/${o.id}`)} />)
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.md },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  liveText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, color: colors.success },
  greeting: { marginTop: spacing.xl, fontSize: 14 },
  today: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.text,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginTop: spacing.xl,
  },
  todayDivider: { width: 1, alignSelf: 'stretch', backgroundColor: '#4A443B', marginHorizontal: spacing.lg },
  todayLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: '#B9AFA3' },
  todayValue: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, color: colors.white, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cancelledRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.md },
});
