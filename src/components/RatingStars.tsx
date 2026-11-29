import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface RatingStarsProps {
  rating: number;
  size?: number;
  /** When given, the stars become tappable (used on the review form). */
  onChange?: (value: number) => void;
}

export function RatingStars({ rating, size = 14, onChange }: RatingStarsProps) {
  return (
    <View style={[styles.row, onChange && styles.inputRow]}>
      {[1, 2, 3, 4, 5].map((n) => {
        const name = rating >= n ? 'star' : rating >= n - 0.5 ? 'star-half' : 'star-outline';
        const star = <Icon name={name} size={size} color={rating >= n - 0.5 ? colors.star : '#CFC6B8'} />;
        if (!onChange) return <View key={n}>{star}</View>;
        return (
          <Pressable
            key={n}
            onPress={() => onChange(n)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
            accessibilityState={{ selected: rating === n }}
          >
            {star}
          </Pressable>
        );
      })}
    </View>
  );
}

interface RatingBadgeProps {
  average: number | null;
  count: number;
}

/** "★ 4.5 (12)" or "★ New" */
export function RatingBadge({ average, count }: RatingBadgeProps) {
  return (
    <View style={styles.badge}>
      <Icon name="star" size={13} color={colors.star} />
      <AppText variant="label" style={styles.badgeText}>
        {average == null ? 'New' : average.toFixed(1)}
      </AppText>
      {count > 0 ? <AppText variant="small">({count})</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  inputRow: { gap: spacing.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeText: { fontSize: 13 },
});
