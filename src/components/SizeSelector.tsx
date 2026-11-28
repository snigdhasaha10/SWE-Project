import { Pressable, StyleSheet, View } from 'react-native';

import { formatPrice } from '../lib/format';
import { colors, fonts, radius, spacing } from '../theme';
import type { PizzaSize } from '../types';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface SizeSelectorProps {
  sizes: PizzaSize[];
  selectedId: number | null;
  onSelect: (size: PizzaSize) => void;
}

/** 2 x 2 grid of size options showing diameter and price. */
export function SizeSelector({ sizes, selectedId, onSelect }: SizeSelectorProps) {
  return (
    <View style={styles.grid}>
      {sizes.map((size) => {
        const selected = size.id === selectedId;
        return (
          <Pressable
            key={size.id}
            onPress={() => onSelect(size)}
            style={({ pressed }) => [styles.option, selected && styles.selected, pressed && { opacity: 0.85 }]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${size.label}, ${size.diameterInches} inch, ${formatPrice(size.price)}`}
          >
            <View style={styles.topRow}>
              <View style={[styles.circle, { width: 10 + size.diameterInches, height: 10 + size.diameterInches }, selected && styles.circleSelected]} />
              {selected ? <Icon name="checkmark-circle" size={18} color={colors.accent} /> : null}
            </View>
            <AppText style={styles.label}>{size.label}</AppText>
            <AppText variant="small">{size.diameterInches}" diameter</AppText>
            <AppText style={[styles.price, selected && { color: colors.accent }]}>{formatPrice(size.price)}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  option: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  selected: { borderColor: colors.accent, backgroundColor: '#FDF7F0' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', height: 36, marginBottom: 4 },
  circle: { borderRadius: 999, backgroundColor: colors.accentSoft, borderWidth: 1.5, borderColor: '#E3CBB4' },
  circleSelected: { backgroundColor: '#EBCFB4', borderColor: colors.accent },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  price: { fontFamily: fonts.bold, fontSize: 15, color: colors.text, marginTop: 4 },
});
