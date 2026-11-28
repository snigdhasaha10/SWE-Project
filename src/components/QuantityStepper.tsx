import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  small?: boolean;
  disabled?: boolean;
}

export function QuantityStepper({ value, onChange, min = 1, max = 20, small = false, disabled = false }: QuantityStepperProps) {
  const size = small ? 30 : 38;
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => canDecrease && onChange(value - 1)}
        disabled={!canDecrease}
        style={[styles.button, { width: size, height: size, borderRadius: size / 2 }, !canDecrease && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        hitSlop={6}
      >
        <Icon name="remove" size={small ? 16 : 18} color={colors.text} />
      </Pressable>
      <AppText style={[styles.value, small && styles.valueSmall]} accessibilityLabel={`Quantity ${value}`}>
        {value}
      </AppText>
      <Pressable
        onPress={() => canIncrease && onChange(value + 1)}
        disabled={!canIncrease}
        style={[styles.button, styles.plus, { width: size, height: size, borderRadius: size / 2 }, !canIncrease && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        hitSlop={6}
      >
        <Icon name="add" size={small ? 16 : 18} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  plus: { backgroundColor: colors.text, borderColor: colors.text },
  disabled: { opacity: 0.35 },
  value: { fontFamily: fonts.bold, fontSize: 17, minWidth: 24, textAlign: 'center', color: colors.text },
  valueSmall: { fontSize: 15, minWidth: 20 },
});
