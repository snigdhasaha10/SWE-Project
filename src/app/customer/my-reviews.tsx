import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { RefreshControl } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { LoadingView } from '@/components/LoadingView';
import { ReviewCard } from '@/components/ReviewCard';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useCustomer } from '@/context/SessionContext';
import { listReviewsForCustomer } from '@/db/reviews';
import { useLiveData } from '@/hooks/useLiveData';
import { colors } from '@/theme';

export default function MyReviewsScreen() {
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { data: reviews, loading, refreshing, onRefresh } = useLiveData(() => listReviewsForCustomer(db, customer.id), ['reviews']);

  return (
    <Screen
      header={<ScreenHeader title="My reviews" subtitle={reviews ? `${reviews.length} submitted` : undefined} back />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
    >
      {loading ? (
        <LoadingView />
      ) : !reviews || reviews.length === 0 ? (
        <EmptyState
          icon="star-outline"
          title="No reviews yet"
          message="After you order a pizza, open the order and tap “Rate & review”."
          actionLabel="Go to my orders"
          onAction={() => router.navigate('/customer/orders')}
        />
      ) : (
        reviews.map((r) => <ReviewCard key={r.id} review={r} hideCustomer />)
      )}
    </Screen>
  );
}
