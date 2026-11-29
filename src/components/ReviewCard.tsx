import { StyleSheet, View } from 'react-native';

import { formatDate, initials } from '../lib/format';
import { colors, fonts, radius, spacing } from '../theme';
import type { Review } from '../types';
import { AppText } from './AppText';
import { RatingStars } from './RatingStars';

interface ReviewCardProps {
  review: Review;
  /** Show which pizza the review is about (employee view, "My reviews"). */
  showPizza?: boolean;
  /** Hide the reviewer's name ("My reviews"). */
  hideCustomer?: boolean;
}

export function ReviewCard({ review, showPizza = false, hideCustomer = false }: ReviewCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {!hideCustomer ? (
          <View style={styles.avatar}>
            <AppText style={styles.avatarText}>{initials(review.customerName)}</AppText>
          </View>
        ) : null}
        <View style={styles.flex}>
          <AppText style={styles.name} numberOfLines={1}>
            {hideCustomer ? review.pizzaName : review.customerName}
          </AppText>
          <AppText variant="small">Submitted {formatDate(review.createdAt)}</AppText>
        </View>
        <RatingStars rating={review.rating} size={14} />
      </View>
      {showPizza && !hideCustomer ? (
        <View style={styles.pizzaTag}>
          <AppText style={styles.pizzaTagText}>{review.pizzaName}</AppText>
        </View>
      ) : null}
      <AppText style={styles.comment}>{review.comment}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 13, color: colors.accentDark },
  flex: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  pizzaTag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pizzaTagText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.accentDark },
  comment: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.text },
});
