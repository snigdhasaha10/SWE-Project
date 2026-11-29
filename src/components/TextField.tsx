import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string;
  icon?: IconName;
  /** Shows an eye button to reveal the password. */
  isPassword?: boolean;
}

export function TextField({
  label,
  error,
  hint,
  icon,
  isPassword = false,
  style,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const borderColor = error ? colors.danger : focused ? colors.accent : colors.border;

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <View style={[styles.inputRow, { borderColor }, multiline && styles.multilineRow]}>
        {icon ? <Icon name={icon} size={18} color={focused ? colors.accent : colors.textMuted} /> : null}
        <TextInput
          {...rest}
          placeholderTextColor="#B3AA9F"
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          secureTextEntry={isPassword && hidden}
          autoCapitalize={isPassword ? 'none' : rest.autoCapitalize}
          autoCorrect={isPassword ? false : rest.autoCorrect}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.multilineInput, style]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.messageRow}>
          <Icon name="alert-circle" size={14} color={colors.danger} />
          <AppText variant="small" color={colors.danger} style={styles.flex}>
            {error}
          </AppText>
        </View>
      ) : hint ? (
        <AppText variant="small" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: { marginBottom: spacing.sm },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderWidth: 1.2,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
  },
  multilineRow: { alignItems: 'flex-start', paddingVertical: spacing.sm },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    paddingVertical: spacing.md,
  },
  multilineInput: { minHeight: 96 },
  messageRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  hint: { marginTop: 6 },
  flex: { flex: 1 },
});
