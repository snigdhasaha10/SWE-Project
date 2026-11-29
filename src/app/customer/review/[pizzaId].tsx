import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { LoadingView } from '@/components/LoadingView';
import { PizzaImage } from '@/components/PizzaImage';
import { RatingStars } from '@/components/RatingStars';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useToast } from '@/components/Toast';
import { useCustomer } from '@/context/SessionContext';
import { getPizzaById } from '@/db/pizzas';
import { getReviewEligibility, submitReview } from '@/db/reviews';
import { useLiveData } from '@/hooks/useLiveData';
import { getErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { validateReviewComment } from '@/lib/validation';
import { colors, fonts, radius, spacing } from '@/theme';

const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export default function WriteReviewScreen() {
  const { pizzaId } = useLocalSearchParams<{ pizzaId: string }>();
  const id = Number(pizzaId);
  const db = useSQLiteContext();
  const customer = useCustomer();
  const { showToast } = useToast();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<{ rating?: string | null; comment?: string | null; form?: string | null }>({});
  const [saving, setSaving] = useState(false);

  // Employees may hide a pizza later; customers who bought it can still review it.
  const { data, loading } = useLiveData(
    async () => {
      const pizza = await getPizzaById(db, id, false);
      if (!pizza) return null;
      return { pizza, eligibility: await getReviewEligibility(db, customer.id, id) };
    },
    [],
    [id],
  );

  if (loading) return <LoadingView />;
  if (!data) {
    return (
      <Screen header={<ScreenHeader title="Write a review" back />}>
        <EmptyState icon="pizza-outline" title="Pizza not found" message="This pizza was removed from the menu." />
      </Screen>
    );
  }

  const { pizza, eligibility } = data;

  if (!eligibility.hasPurchased) {
    return (
      <Screen header={<ScreenHeader title="Write a review" back />}>
        <EmptyState
          icon="lock-closed-outline"
          title="Order it first"
          message={`Only customers who ordered ${pizza.name} can review it.`}
          actionLabel="View pizza"
          onAction={() => router.replace(`/customer/pizza/${pizza.id}`)}
        />
      </Screen>
    );
  }

  if (eligibility.alreadyReviewed) {
    return (
      <Screen header={<ScreenHeader title="Write a review" back />}>
        <EmptyState
          icon="checkmark-circle-outline"
          title="Already reviewed"
          message={`You have already reviewed ${pizza.name}. Each pizza can be reviewed once.`}
          actionLabel="See my reviews"
          onAction={() => router.replace('/customer/my-reviews')}
        />
      </Screen>
    );
  }

  const handleSubmit = async () => {
    const ratingError = rating < 1 ? 'Tap the stars to choose a rating.' : null;
    const commentError = validateReviewComment(comment);
    setErrors({ rating: ratingError, comment: commentError });
    if (ratingError || commentError) return;

    setSaving(true);
    try {
      await submitReview(db, customer.id, pizza.id, rating, comment);
      showToast('Thanks! Your review was posted.');
      router.back();
    } catch (e) {
      setErrors({ form: getErrorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      keyboard
      header={<ScreenHeader title="Write a review" back />}
      footer={<Button title="Submit review" icon="send" size="lg" fullWidth loading={saving} onPress={handleSubmit} />}
    >
      <Card style={styles.pizzaCard}>
        <PizzaImage imageKey={pizza.imageKey} imageUrl={pizza.imageUrl} style={styles.thumb} />
        <View style={styles.flex}>
          <AppText variant="caption">YOU ARE REVIEWING</AppText>
          <AppText variant="heading">{pizza.name}</AppText>
          <AppText variant="small">Review date: {formatDate(Date.now())}</AppText>
        </View>
      </Card>

      <AppText variant="heading" align="center" style={styles.question}>
        How was your pizza?
      </AppText>
      <View style={styles.starsWrap}>
        <RatingStars rating={rating} size={40} onChange={setRating} />
        <AppText style={styles.ratingWord}>{rating ? RATING_WORDS[rating] : 'Tap a star'}</AppText>
        {errors.rating ? (
          <AppText variant="small" color={colors.danger}>
            {errors.rating}
          </AppText>
        ) : null}
      </View>

      <TextField
        label="Your review"
        placeholder="What did you like? How was the crust, the toppings, the size?"
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={500}
        error={errors.comment}
        hint={`${comment.trim().length}/500 characters`}
      />

      {errors.form ? (
        <View style={styles.formError}>
          <AppText variant="small" color={colors.danger}>
            {errors.form}
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pizzaCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: spacing.sm },
  thumb: { width: 76, height: 76, borderRadius: radius.md },
  question: { marginTop: spacing.xxl },
  starsWrap: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.xxl },
  ratingWord: { fontFamily: fonts.semibold, fontSize: 15, color: colors.accentDark },
  formError: { backgroundColor: colors.dangerSoft, borderRadius: 12, padding: spacing.md },
});
