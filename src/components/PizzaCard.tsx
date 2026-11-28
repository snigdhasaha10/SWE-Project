import { Pressable, StyleSheet, View } from 'react-native';

import { startingPrice } from '../db/pizzas';
import { formatPrice } from '../lib/format';
import { colors, fonts, radius, shadow, spacing } from '../theme';
import type { Pizza } from '../types';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { PizzaImage } from './PizzaImage';
import { RatingBadge } from './RatingStars';

interface PizzaCardProps {
  pizza: Pizza;
  onPress: () => void;
  onAdd: () => void;
}

/** Menu list card: photo, name, short description, rating, sizes, price and Add button. */
export function PizzaCard({ pizza, onPress, onAdd }: PizzaCardProps) {
  const from = startingPrice(pizza);
  const diameters = pizza.sizes.map((s) => s.diameterInches);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${pizza.name}, from ${from != null ? formatPrice(from) : ''}`}
    >
      <PizzaImage imageKey={pizza.imageKey} imageUrl={pizza.imageUrl} style={styles.image} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <AppText style={styles.name} numberOfLines={1}>
            {pizza.name}
          </AppText>
          {pizza.isVeg ? <Tag label="Veg" color={colors.success} /> : null}
          {pizza.isSpicy ? <Tag label="Hot" color={colors.danger} /> : null}
        </View>
        <AppText variant="small" numberOfLines={2}>
          {pizza.description}
        </AppText>
        <View style={styles.metaRow}>
          <RatingBadge average={pizza.averageRating} count={pizza.reviewCount} />
          <AppText variant="small">
            · {pizza.sizes.length} size{pizza.sizes.length === 1 ? '' : 's'} ({Math.min(...diameters)}–{Math.max(...diameters)}")
          </AppText>
        </View>
        <View style={styles.bottomRow}>
          <View>
            <AppText variant="caption">FROM</AppText>
            <AppText style={styles.price}>{from != null ? formatPrice(from) : '–'}</AppText>
          </View>
          <Pressable
            onPress={onAdd}
            style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Add ${pizza.name} to cart`}
            hitSlop={6}
          >
            <Icon name="add" size={18} color={colors.white} />
            <AppText style={styles.addText}>Add to Cart</AppText>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <AppText style={[styles.tagText, { color }]}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    marginBottom: spacing.md,
    ...shadow,
  },
  pressed: { opacity: 0.94 },
  image: { width: 108, height: 128, borderRadius: radius.md },
  body: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 'auto' },
  price: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    height: 34,
  },
  addText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  tag: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  tagText: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.5 },
});
