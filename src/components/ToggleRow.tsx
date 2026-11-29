import { StyleSheet, Switch, View } from 'react-native';

import { colors, fonts, spacing } from '../theme';
import { AppText } from './AppText';

interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export function ToggleRow({ label, description, value, onChange, disabled = false }: ToggleRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <AppText style={styles.label}>{label}</AppText>
        {description ? <AppText variant="small">{description}</AppText> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: '#DDD4C7', true: '#D9AE8C' }}
        thumbColor={value ? colors.accent : '#FFFFFF'}
        ios_backgroundColor="#DDD4C7"
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  flex: { flex: 1 },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
