import { Pressable, StyleSheet, View } from 'react-native';

import { startingPrice } from '../db/pizzas';
import { formatPrice } from '../lib/format';
import { colors, fonts, radius, shadow, spacing } from '../theme';
import type { Pizza } from '../types';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { PizzaImage } from './PizzaImage';
import { RatingBadge } from './RatingStars';

interface FeaturedPizzaCardProps {
  pizza: Pizza;
  onPress: () => void;
  onAdd: () => void;
  width?: number;
}

/** Tall card used in the horizontal "Featured" carousel on the home screen. */
export function FeaturedPizzaCard({ pizza, onPress, onAdd, width = 230 }: FeaturedPizzaCardProps) {
  const from = startingPrice(pizza);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && { opacity: 0.94 }]}
      accessibilityRole="button"
      accessibilityLabel={pizza.name}
    >
      <PizzaImage imageKey={pizza.imageKey} imageUrl={pizza.imageUrl} style={styles.image} />
      {pizza.isSpicy ? (
        <View style={styles.flag}>
          <Icon name="flame" size={12} color={colors.white} />
          <AppText style={styles.flagText}>Spicy</AppText>
        </View>
      ) : null}
      <View style={styles.body}>
        <AppText style={styles.name} numberOfLines={1}>
          {pizza.name}
        </AppText>
        <RatingBadge average={pizza.averageRating} count={pizza.reviewCount} />
        <View style={styles.bottomRow}>
          <AppText style={styles.price}>
            <AppText variant="small">from </AppText>
            {from != null ? formatPrice(from) : '–'}
          </AppText>
          <Pressable
            onPress={onAdd}
            style={({ pressed }) => [styles.add, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Add ${pizza.name} to cart`}
            hitSlop={6}
          >
            <Icon name="add" size={20} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow,
  },
  image: { width: '100%', height: 150 },
  flag: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.danger,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  flagText: { fontFamily: fonts.bold, fontSize: 11, color: colors.white },
  body: { padding: spacing.md, gap: 6 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  price: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  add: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
