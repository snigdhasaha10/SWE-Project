import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ChipRow } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { LoadingView } from '@/components/LoadingView';
import { RatingStars } from '@/components/RatingStars';
import { ReviewCard } from '@/components/ReviewCard';
import { Screen } from '@/components/Screen';
import { getRatingSummaries, listAllReviews } from '@/db/reviews';
import { useLiveData } from '@/hooks/useLiveData';
import { colors, fonts, radius, spacing } from '@/theme';

/** All customer reviews, with a filter per pizza and rating summaries. */
export default function EmployeeReviewsScreen() {
  const db = useSQLiteContext();
  const [pizzaFilter, setPizzaFilter] = useState<number>(0); // 0 = all pizzas

  const { data, loading, refreshing, onRefresh } = useLiveData(
    async () => {
      const [reviews, summaries] = await Promise.all([listAllReviews(db, pizzaFilter || null), getRatingSummaries(db)]);
      return { reviews, summaries };
    },
    ['reviews', 'menu'],
    [pizzaFilter],
  );

  const totalReviews = data?.summaries.reduce((s, x) => s + x.reviewCount, 0) ?? 0;
  const options = [
    { value: 0, label: 'All pizzas', count: totalReviews },
    ...(data?.summaries ?? []).map((s) => ({ value: s.pizzaId, label: s.pizzaName.replace(/ Pizza$/, ''), count: s.reviewCount })),
  ];

  // Average and 5-to-1 star breakdown for the current filter.
  const breakdown = useMemo(() => {
    const reviews = data?.reviews ?? [];
    const counts = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
    return { counts, avg, total: reviews.length };
  }, [data?.reviews]);

  const selectedName = pizzaFilter ? data?.summaries.find((s) => s.pizzaId === pizzaFilter)?.pizzaName : 'All pizzas';

  return (
    <Screen
      safeBottom={false}
      padded={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      <View style={styles.header}>
        <AppText variant="title">Customer Reviews</AppText>
        <AppText variant="small">Feedback from customers who ordered each pizza</AppText>
      </View>

      <ChipRow options={options} value={pizzaFilter} onChange={setPizzaFilter} />

      <View style={styles.body}>
        {loading || !data ? (
          <LoadingView />
        ) : (
          <>
            <View style={styles.summary}>
              <View style={styles.avgBox}>
                <AppText style={styles.avgValue}>{breakdown.avg != null ? breakdown.avg.toFixed(1) : '–'}</AppText>
                <RatingStars rating={breakdown.avg ?? 0} size={14} />
                <AppText variant="small">
                  {breakdown.total} review{breakdown.total === 1 ? '' : 's'}
                </AppText>
              </View>
              <View style={styles.bars}>
                <AppText style={styles.summaryTitle} numberOfLines={1}>
                  {selectedName}
                </AppText>
                {breakdown.counts.map(({ star, count }) => (
                  <View key={star} style={styles.barRow}>
                    <AppText style={styles.barLabel}>{star}★</AppText>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: breakdown.total ? `${(count / breakdown.total) * 100}%` : '0%' }]} />
                    </View>
                    <AppText style={styles.barCount}>{count}</AppText>
                  </View>
                ))}
              </View>
            </View>

            {pizzaFilter === 0 && data.summaries.some((s) => s.reviewCount > 0) ? (
              <View style={styles.table}>
                <AppText variant="caption" style={styles.tableTitle}>
                  AVERAGE RATING BY PIZZA
                </AppText>
                {data.summaries.map((s) => (
                  <View key={s.pizzaId} style={styles.tableRow}>
                    <AppText style={styles.tableName} numberOfLines={1}>
                      {s.pizzaName}
                    </AppText>
                    <RatingStars rating={s.averageRating ?? 0} size={12} />
                    <AppText style={styles.tableAvg}>{s.averageRating != null ? s.averageRating.toFixed(1) : '–'}</AppText>
                    <AppText variant="small" style={styles.tableCount}>
                      ({s.reviewCount})
                    </AppText>
                  </View>
                ))}
              </View>
            ) : null}

            {data.reviews.length === 0 ? (
              <EmptyState icon="chatbubbles-outline" title="No reviews yet" message="Customers can review a pizza after ordering it. New reviews show up here." />
            ) : (
              data.reviews.map((r) => <ReviewCard key={r.id} review={r} showPizza />)
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, marginBottom: spacing.md },
  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  summary: {
    flexDirection: 'row',
    gap: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  avgBox: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingRight: spacing.lg, borderRightWidth: 1, borderRightColor: colors.border },
  avgValue: { fontFamily: fonts.bold, fontSize: 38, lineHeight: 46, color: colors.text },
  bars: { flex: 1, gap: 4 },
  summaryTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 4 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted, width: 22 },
  barTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.backgroundAlt, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: colors.star },
  barCount: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted, width: 18, textAlign: 'right' },
  table: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  tableTitle: { marginBottom: spacing.sm, letterSpacing: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 5 },
  tableName: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  tableAvg: { fontFamily: fonts.bold, fontSize: 13, color: colors.text, width: 28, textAlign: 'right' },
  tableCount: { width: 30 },
});
